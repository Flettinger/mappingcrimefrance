"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePwa } from "../pwa-provider";

type Zone = { label: string; latitude: number; longitude: number };
type GeocodeFeature = { properties?: { label?: string }; geometry?: { coordinates?: number[] }; };

const TOKEN = "mcf-push-token";
const ZONE = "mcf-push-zone";
const API = "/api/notifications";
const action = "rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50";

function applicationKey(value: string) {
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function deviceToken() {
  const existing = localStorage.getItem(TOKEN);
  if (existing) return existing;
  const value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(TOKEN, value);
  return value;
}

async function request(url: string | URL, options: RequestInit = {}, timeout = 85_000) {
  const controller = new AbortController();
  const signal = options.signal;
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = window.setTimeout(abort, timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export function AppSettings() {
  const { installed, appleMobile, mobile, installPrompt, registration } = usePwa();
  const [capable, setCapable] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [config, setConfig] = useState<{ key?: string; error?: boolean }>({});
  const [configAttempt, setConfigAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState<Zone[]>([]);
  const [selected, setSelected] = useState<Zone | null>(null);
  const [savedZone, setSavedZone] = useState("");
  const [manageDevice, setManageDevice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [installStatus, setInstallStatus] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setCapable("PushManager" in window && "Notification" in window);
      try {
        setSavedZone(localStorage.getItem(ZONE) || "");
        setManageDevice(Boolean(localStorage.getItem(TOKEN)));
      } catch { /* Storage is unavailable in this browsing mode. */ }
      setInitialized(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!capable || (appleMobile && !installed)) return;
    const controller = new AbortController();
    request(API + "/config", {
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error();
      const { publicKey } = await response.json();
      if (typeof publicKey !== "string" || !/^[A-Za-z0-9_-]{87}$/.test(publicKey)) throw new Error();
      if (!controller.signal.aborted) setConfig({ key: publicKey });
    }).catch(() => {
      if (!controller.signal.aborted) setConfig({ error: true });
    });
    return () => controller.abort();
  }, [appleMobile, capable, configAttempt, installed]);

  async function searchAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSelected(null);
    setLocations([]);
    setBusy(true);
    setStatus("");
    try {
      const url = new URL("https://data.geopf.fr/geocodage/search");
      url.search = new URLSearchParams({ q: query.trim(), limit: "5" }).toString();
      const result = await request(url, {}, 12_000);
      if (!result.ok) throw new Error();
      const data = await result.json();
      if (!Array.isArray(data.features)) throw new Error();
      const zones: Zone[] = data.features.flatMap((feature: GeocodeFeature) => {
        const label = feature.properties?.label;
        const [longitude, latitude] = feature.geometry?.coordinates || [];
        return typeof label === "string" && Number.isFinite(latitude) && Number.isFinite(longitude)
          ? [{ label, latitude, longitude }] : [];
      });
      setLocations(zones);
      if (zones.length === 1) setSelected(zones[0]);
      if (!zones.length) setStatus("Adresse introuvable. Ajoutez le code postal ou le nom de la commune.");
    } catch {
      setStatus("La recherche d’adresse est indisponible. Réessayez dans quelques instants.");
    } finally { setBusy(false); }
  }

  async function enable() {
    if (!selected || !config.key || !registration || busy) return;
    const zone = selected;
    setBusy(true);
    setStatus("");
    try {
      const options = { userVisibleOnly: true, applicationServerKey: applicationKey(config.key) };
      let subscription = await registration.pushManager.subscribe(options);
      const token = deviceToken();
      setManageDevice(true);
      async function saveZone() {
        const pushKeys = subscription.toJSON().keys;
        return request(API + "/subscription", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            endpoint: subscription.endpoint,
            p256dh: pushKeys?.p256dh,
            auth: pushKeys?.auth,
            latitude: zone.latitude,
            longitude: zone.longitude,
          }),
        });
      }
      let response = await saveZone();
      if (response.status === 409) {
        await subscription.unsubscribe();
        subscription = await registration.pushManager.subscribe(options);
        response = await saveZone();
      }
      if (!response.ok) throw new Error();
      localStorage.setItem(ZONE, zone.label);
      setSavedZone(zone.label);
      setQuery("");
      setLocations([]);
      setSelected(null);
      setStatus("Les notifications à 10 km sont activées sur cet appareil.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "InvalidStateError") {
        const previous = await registration.pushManager.getSubscription().catch(() => null);
        await previous?.unsubscribe().catch(() => false);
        setStatus("L’abonnement du navigateur a été renouvelé. Touchez à nouveau Activer les notifications.");
      } else {
        setStatus(Notification.permission === "denied"
          ? "Autorisez les notifications de Mapping Crime France dans les réglages de votre téléphone, puis réessayez."
          : "L’activation n’a pas abouti. Réessayez dans quelques instants.");
      }
    } finally { setBusy(false); }
  }

  async function disable() {
    if (busy) return;
    setBusy(true);
    setStatus("");
    try {
      const token = localStorage.getItem(TOKEN);
      if (token) {
        const response = await request(API + "/subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        if (!response.ok) throw new Error();
      }
      const subscription = await registration?.pushManager.getSubscription();
      await subscription?.unsubscribe().catch(() => false);
      localStorage.removeItem(TOKEN);
      localStorage.removeItem(ZONE);
      setManageDevice(false);
      setSavedZone("");
      setStatus("Les notifications sont désactivées sur cet appareil.");
    } catch {
      setStatus("La désactivation n’a pas abouti. Réessayez dans quelques instants.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mt-6 space-y-4">
      {!installed && (
        <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="text-lg font-bold">Installer l’application</h2>
          {installPrompt ? (
            <button type="button" className={action + " mt-3"} onClick={async () => {
              try {
                const result = await installPrompt.prompt();
                if (result.outcome === "accepted") setInstallStatus("Ouvrez Mapping Crime France depuis l’écran d’accueil.");
              } catch { setInstallStatus("Utilisez le menu de votre navigateur pour installer l’application."); }
            }}>Installer Mapping Crime France</button>
          ) : (
            <div className="mt-2 space-y-2 text-sm leading-6 text-slate-300">
              {(!mobile || appleMobile) && <p><strong className="text-white">iPhone et iPad</strong><br />
                Dans Safari, touchez Partager, puis Sur l’écran d’accueil. Activez Ouvrir comme app web si l’option apparaît, puis touchez Ajouter.</p>}
              {!appleMobile && <p><strong className="text-white">Android</strong><br />
                Dans Chrome, ouvrez le menu ⋮ et choisissez Installer l’application ou Ajouter à l’écran d’accueil.</p>}
            </div>
          )}
          {installStatus && <p role="status" className="mt-2 text-sm text-blue-200">{installStatus}</p>}
        </section>
      )}
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
        <h2 className="text-lg font-bold">Notifications à 10 km</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Choisissez une commune ou une adresse. Vous serez averti lorsqu’une nouvelle alerte sera publiée dans un rayon de 10 km autour de cette zone.</p>
        {savedZone && <p className="mt-3 rounded-lg bg-blue-950 p-3 text-sm text-blue-100">Zone enregistrée · {savedZone}</p>}
        {initialized && (appleMobile && !installed ? (
          <p className="mt-3 text-sm text-blue-200">Ouvrez l’application depuis l’écran d’accueil pour activer les notifications sur iPhone ou iPad.</p>
        ) : !capable ? (
          <p className="mt-3 text-sm text-blue-200">Les notifications web sont indisponibles dans ce navigateur.</p>
        ) : (
          <>
            <form onSubmit={searchAddress} className="mt-4">
              <label htmlFor="alert-zone" className="block text-sm font-semibold">Commune ou adresse à surveiller</label>
              <div className="mt-2 flex flex-wrap gap-2">
                <input id="alert-zone" value={query} onChange={(event) => {
                  setQuery(event.target.value);
                  setSelected(null);
                  setLocations([]);
                }} minLength={3} maxLength={150} required disabled={busy} placeholder="Ex. Beaugency 45190"
                  className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-white" />
                <button className={action} disabled={busy}>Rechercher</button>
              </div>
            </form>
            {locations.length > 0 && (
              <fieldset className="my-4 space-y-2">
                <legend className="mb-2 text-sm font-semibold">Zone de référence</legend>
                {locations.map((zone, index) => (
                  <label key={index} className="flex items-center gap-3 rounded-lg border border-slate-700 p-3 text-sm">
                    <input type="radio" name="zone" checked={selected === zone} onChange={() => setSelected(zone)} />
                    {zone.label}
                  </label>
                ))}
              </fieldset>
            )}
            {config.error && <p className="mt-3 text-sm text-blue-200">
              Le service de notifications est momentanément indisponible.{" "}
              <button type="button" className="underline" onClick={() => { setConfig({}); setConfigAttempt((value) => value + 1); }}>Réessayer</button>
            </p>}
            {selected && (
              <button type="button" className={action} disabled={!registration || !config.key || busy} onClick={enable}>
                {busy ? "Veuillez patienter…" : savedZone ? "Enregistrer cette zone" : "Activer les notifications"}
              </button>
            )}
            {selected && !config.error && (!registration || !config.key) && <p className="mt-2 text-sm text-slate-400">Connexion au service de notifications…</p>}
          </>
        ))}
        {manageDevice && (
          <button type="button" onClick={disable} disabled={busy} className="mt-4 block text-sm text-slate-300 underline underline-offset-4 disabled:opacity-50">
            Désactiver les notifications sur cet appareil
          </button>
        )}
        {status && <p role="status" className="mt-3 text-sm text-blue-200">{status}</p>}
      </section>
    </div>
  );
}
