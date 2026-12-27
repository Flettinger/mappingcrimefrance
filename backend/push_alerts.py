import base64
import hashlib
import json
import logging
import math
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener

from fastapi import BackgroundTasks, FastAPI, HTTPException, Response
from pydantic import BaseModel, Field, TypeAdapter, field_validator
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

RADIUS_KM = 10
PUBLIC_REPORTS_URL = "https://www.mappingcrimefrance.fr/alertes-publiees.json"
VAPID_SUBJECT = "https://www.mappingcrimefrance.fr"
DELIVERY_LIFETIME = timedelta(days=1)
logger = logging.getLogger("uvicorn.error")


class PushBase(DeclarativeBase):
    pass


class PushState(PushBase):
    __tablename__ = "push_state"

    id: Mapped[int] = mapped_column(primary_key=True)
    public_key: Mapped[str] = mapped_column(String(90))
    private_key: Mapped[str] = mapped_column(Text)
    last_sync: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Device(PushBase):
    __tablename__ = "push_devices"

    endpoint: Mapped[str] = mapped_column(String(1024), primary_key=True)
    token_digest: Mapped[str] = mapped_column(String(64), unique=True)
    p256dh: Mapped[str] = mapped_column(String(87))
    auth: Mapped[str] = mapped_column(String(22))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)


class PublishedAlert(PushBase):
    __tablename__ = "push_published_alerts"

    incident_id: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)


class Delivery(PushBase):
    __tablename__ = "push_deliveries"

    incident_id: Mapped[int] = mapped_column(ForeignKey(PublishedAlert.incident_id), primary_key=True)
    endpoint: Mapped[str] = mapped_column(ForeignKey(Device.endpoint, ondelete="CASCADE"), primary_key=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    retry_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0)


def utc_now():
    return datetime.now(timezone.utc)


def public_key_pair():
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec

    key = ec.generate_private_key(ec.SECP256R1())
    public = key.public_key().public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
    )
    private = key.private_bytes(
        serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
    )
    return tuple(base64.urlsafe_b64encode(part).decode().rstrip("=") for part in (public, private))


def distance_km(lat1, lon1, lat2, lon2):
    start_lat, end_lat = math.radians(lat1), math.radians(lat2)
    delta_lon = math.radians(lon2 - lon1)
    half_chord = (
        math.sin((end_lat - start_lat) / 2) ** 2
        + math.cos(start_lat) * math.cos(end_lat) * math.sin(delta_lon / 2) ** 2
    )
    return 6371 * 2 * math.asin(math.sqrt(min(1, half_chord)))


def validate_push_endpoint(endpoint):
    try:
        url = urlsplit(endpoint)
        host = url.hostname or ""
        allowed_host = (
            host in {"fcm.googleapis.com", "updates.push.services.mozilla.com", "push.services.mozilla.com"}
            or host.endswith(".push.apple.com")
            or host.endswith(".notify.windows.com")
        )
        if (
            url.scheme == "https"
            and allowed_host
            and url.netloc == host
            and url.path.startswith("/")
            and not url.fragment
            and not any(ord(character) <= 32 or ord(character) >= 127 or character == "\\" for character in endpoint)
        ):
            return endpoint
    except ValueError:
        pass
    raise ValueError("Service de notifications non pris en charge")


class PublishedReport(BaseModel):
    id: int = Field(lt=0)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class DeviceAccess(BaseModel):
    token: str = Field(pattern=r"^[a-f0-9]{64}$")

    @property
    def digest(self):
        return hashlib.sha256(self.token.encode("ascii")).hexdigest()


class DeviceSettings(DeviceAccess):
    endpoint: str = Field(max_length=1024)
    p256dh: str = Field(pattern=r"^[A-Za-z0-9_-]{87}$")
    auth: str = Field(pattern=r"^[A-Za-z0-9_-]{22}$")
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    @field_validator("endpoint")
    @classmethod
    def supported_endpoint(cls, endpoint):
        return validate_push_endpoint(endpoint)

    @field_validator("p256dh")
    @classmethod
    def valid_public_key(cls, value):
        from cryptography.hazmat.primitives.asymmetric import ec

        ec.EllipticCurvePublicKey.from_encoded_point(
            ec.SECP256R1(), base64.urlsafe_b64decode(value + "=")
        )
        return value


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch_published_reports():
    with build_opener(NoRedirect()).open(PUBLIC_REPORTS_URL, timeout=10) as response:
        raw = response.read(1_000_001)
    if len(raw) > 1_000_000:
        raise ValueError("Flux d’alertes trop volumineux")
    reports = TypeAdapter(list[PublishedReport]).validate_json(raw)
    if not reports or len({report.id for report in reports}) != len(reports):
        raise ValueError("Flux d’alertes incomplet ou identifiants en double")
    return reports


def enqueue_alert(db, incident_id, latitude, longitude, *, baseline=False):
    if db.get(PublishedAlert, incident_id):
        return
    db.add(PublishedAlert(incident_id=incident_id))
    db.flush()
    if baseline:
        return

    now = utc_now()
    latitude_span = math.degrees(RADIUS_KM / 6371)
    candidates = db.scalars(select(Device).where(
        Device.latitude.between(latitude - latitude_span, latitude + latitude_span)
    ).order_by(Device.endpoint).with_for_update()).all()
    for device in candidates:
        if distance_km(latitude, longitude, device.latitude, device.longitude) <= RADIUS_KM:
            db.add(Delivery(
                incident_id=incident_id,
                endpoint=device.endpoint,
                expires_at=now + DELIVERY_LIFETIME,
                retry_at=now,
            ))


def cancel_alert(db, incident_id):
    db.execute(delete(Delivery).where(Delivery.incident_id == incident_id))


def send_notification(device, delivery, private_key):
    import requests
    from pywebpush import WebPushException, webpush

    class PushSession(requests.Session):
        def request(self, method, url, **kwargs):
            validate_push_endpoint(url)
            kwargs["allow_redirects"] = False
            return super().request(method, url, **kwargs)

    with PushSession() as session:
        try:
            result = webpush(
                subscription_info={
                    "endpoint": device.endpoint,
                    "keys": {"p256dh": device.p256dh, "auth": device.auth},
                },
                data=json.dumps({
                    "title": "Mapping Crime France",
                    "body": "Une nouvelle alerte a été publiée dans un rayon de 10 km autour de votre zone.",
                    "incidentId": delivery.incident_id,
                }),
                vapid_private_key=private_key,
                vapid_claims={"sub": VAPID_SUBJECT},
                ttl=int(DELIVERY_LIFETIME.total_seconds()),
                timeout=5,
                requests_session=session,
            )
            return result.status_code
        except WebPushException as error:
            return error.response.status_code if error.response is not None else 0
        except (requests.RequestException, ValueError):
            return 0


def drain_notifications(session_factory):
    deadline = time.monotonic() + 40
    while time.monotonic() < deadline:
        with session_factory.begin() as db:
            now = utc_now()
            device = db.scalars(select(Device).join(Delivery, Device.endpoint == Delivery.endpoint).where(
                Delivery.retry_at <= now
            ).order_by(Delivery.retry_at).limit(1).with_for_update(of=Device, skip_locked=True)).first()
            if device is None:
                return
            delivery = db.scalars(select(Delivery).where(
                Delivery.endpoint == device.endpoint, Delivery.retry_at <= now
            ).order_by(Delivery.retry_at).limit(1)).first()
            if delivery is None:
                continue
            if delivery.expires_at.replace(tzinfo=timezone.utc) <= now:
                db.delete(delivery)
                continue
            status = send_notification(device, delivery, db.get(PushState, 1).private_key)
            if status in {404, 410}:
                db.execute(delete(Delivery).where(Delivery.endpoint == device.endpoint))
                db.delete(device)
            elif 200 <= status < 300:
                db.delete(delivery)
            else:
                delivery.attempts += 1
                if delivery.attempts >= 5:
                    logger.warning("Notification non remise après cinq tentatives (statut %s)", status)
                    db.delete(delivery)
                else:
                    delivery.retry_at = now + timedelta(minutes=5 * delivery.attempts)


def register_push_routes(app: FastAPI, engine, session_factory):
    PushBase.metadata.create_all(engine)
    try:
        with session_factory.begin() as db:
            if db.get(PushState, 1) is None:
                public, private = public_key_pair()
                db.add(PushState(id=1, public_key=public, private_key=private))
    except IntegrityError:
        with session_factory() as db:
            if db.get(PushState, 1) is None:
                raise

    @app.get("/push/config")
    def push_config(response: Response):
        response.headers["Cache-Control"] = "no-store"
        with session_factory() as db:
            return {"publicKey": db.get(PushState, 1).public_key}

    @app.put("/push/subscription", status_code=204)
    def update_push_device(settings: DeviceSettings):
        try:
            with session_factory.begin() as db:
                access = select(Device).where(Device.token_digest == settings.digest).with_for_update()
                current = db.scalars(access).first()
                coordinates_changed = current is not None and (
                    current.latitude != settings.latitude or current.longitude != settings.longitude
                )
                if current is not None and current.endpoint == settings.endpoint:
                    if coordinates_changed:
                        db.execute(delete(Delivery).where(Delivery.endpoint == current.endpoint))
                    current.latitude = settings.latitude
                    current.longitude = settings.longitude
                    current.p256dh = settings.p256dh
                    current.auth = settings.auth
                    return
                if current is not None:
                    db.execute(delete(Delivery).where(Delivery.endpoint == current.endpoint))
                    db.delete(current)
                    db.flush()
                db.add(Device(
                    endpoint=settings.endpoint,
                    token_digest=settings.digest,
                    p256dh=settings.p256dh,
                    auth=settings.auth,
                    latitude=settings.latitude,
                    longitude=settings.longitude,
                ))
        except IntegrityError:
            raise HTTPException(409, "Cet appareil possède déjà un abonnement") from None

    @app.delete("/push/subscription", status_code=204)
    def delete_push_device(access: DeviceAccess):
        with session_factory.begin() as db:
            device = db.scalars(select(Device).where(Device.token_digest == access.digest).with_for_update()).first()
            if device is not None:
                db.execute(delete(Delivery).where(Delivery.endpoint == device.endpoint))
                db.delete(device)

    @app.post("/push/sync")
    def sync_published_reports(tasks: BackgroundTasks):
        # A public, idempotent trigger. Only the live site's own published feed is read.
        with session_factory.begin() as db:
            state = db.get(PushState, 1, with_for_update=True)
            now = utc_now()
            if state.last_sync and now - state.last_sync.replace(tzinfo=timezone.utc) < timedelta(minutes=5):
                return {"status": "up_to_date"}
            try:
                reports = fetch_published_reports()
            except (OSError, ValueError):
                raise HTTPException(503, "Flux des alertes publiées indisponible") from None
            baseline = state.last_sync is None
            for report in reports:
                enqueue_alert(db, report.id, report.latitude, report.longitude, baseline=baseline)
            state.last_sync = now

        tasks.add_task(drain_notifications, session_factory)
        return {"status": "initialized" if baseline else "synchronized"}
