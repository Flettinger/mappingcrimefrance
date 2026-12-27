import unittest
from unittest.mock import patch

from fastapi import BackgroundTasks, FastAPI
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from push_alerts import (
    Delivery, DeviceSettings, Device, PublishedReport, drain_notifications, enqueue_alert,
    register_push_routes, validate_push_endpoint,
)


class PushAlertsTest(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        self.sessions = sessionmaker(self.engine)
        app = FastAPI()
        with patch("push_alerts.public_key_pair", return_value=("public", "private")):
            register_push_routes(app, self.engine, self.sessions)
        self.routes = {(route.path, method): route.endpoint for route in app.routes for method in route.methods}
        self.addCleanup(self.engine.dispose)

    def subscribe(self, key, latitude):
        endpoint = "https://fcm.googleapis.com/fcm/send/" + key
        token = key * 64
        settings = DeviceSettings.model_construct(
            endpoint=endpoint, token=token, p256dh="fixture", auth="fixture",
            latitude=latitude, longitude=2.35,
        )
        self.routes[("/push/subscription", "PUT")](settings)
        return endpoint, settings

    def deliveries(self):
        with self.sessions() as db:
            return {(job.incident_id, job.endpoint) for job in db.scalars(select(Delivery))}

    def test_radius_and_duplicate_publication(self):
        near, settings = self.subscribe("a", 48.9398)  # 9.99 km
        self.subscribe("b", 48.9402)  # 10.03 km
        with self.sessions.begin() as db:
            enqueue_alert(db, 23, 48.85, 2.35)
            enqueue_alert(db, 23, 48.85, 2.35)
        self.routes[("/push/subscription", "PUT")](settings)
        self.assertEqual(self.deliveries(), {(23, near)})
        self.routes[("/push/subscription", "PUT")](settings.model_copy(update={"latitude": 49.0}))
        self.assertEqual(self.deliveries(), set())

    def test_existing_feed_is_not_sent_then_new_reports_are_queued(self):
        near, _ = self.subscribe("a", 48.85)
        first = PublishedReport(id=-1, latitude=48.851, longitude=2.35)
        second = PublishedReport(id=-2, latitude=48.852, longitude=2.35)
        sync = self.routes[("/push/sync", "POST")]
        with patch("push_alerts.fetch_published_reports", return_value=[first]):
            self.assertEqual(sync(BackgroundTasks())["status"], "initialized")
        self.assertEqual(self.deliveries(), set())
        from datetime import UTC, datetime, timedelta
        with patch("push_alerts.utc_now", return_value=datetime.now(UTC) + timedelta(minutes=10)):
            with patch("push_alerts.fetch_published_reports", return_value=[first, second]):
                self.assertEqual(sync(BackgroundTasks())["status"], "synchronized")
        self.assertEqual(self.deliveries(), {(-2, near)})

    def test_gone_subscription_is_removed(self):
        _, _ = self.subscribe("a", 48.85)
        with self.sessions.begin() as db:
            enqueue_alert(db, 24, 48.85, 2.35)
        with patch("push_alerts.send_notification", return_value=410):
            drain_notifications(self.sessions)
        with self.sessions() as db:
            self.assertIsNone(db.scalars(select(Device)).first())
        self.assertEqual(self.deliveries(), set())

    def test_only_known_push_services_are_accepted(self):
        for endpoint in [
            "https://fcm.googleapis.com/fcm/send/token",
            "https://web.push.apple.com/token",
            "https://updates.push.services.mozilla.com/wpush/v2/token",
        ]:
            self.assertEqual(validate_push_endpoint(endpoint), endpoint)
        for endpoint in [
            "https://unknown.example/token",
            "https://fcm.googleapis.com.invalid.example/token",
            "https://id@web.push.apple.com/token",
            "https://fcm.googleapis.com:444/token",
            "http://web.push.apple.com/token",
        ]:
            with self.assertRaises(ValueError):
                validate_push_endpoint(endpoint)
