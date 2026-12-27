"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type InstallPrompt = {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
};

const PwaContext = createContext<{
  installed: boolean;
  appleMobile: boolean;
  mobile: boolean;
  installPrompt: InstallPrompt | null;
  registration: ServiceWorkerRegistration | null;
}>({ installed: false, appleMobile: false, mobile: false, installPrompt: null, registration: null });

export function usePwa() {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [device, setDevice] = useState({ installed: false, appleMobile: false, mobile: false });
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    let active = true;
    const standalone = window.matchMedia("(display-mode: standalone)");
    const iosNavigator = navigator as Navigator & { standalone?: boolean };
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const mobile = appleMobile || /Android/.test(navigator.userAgent);

    function updateMode() {
      setDevice({ installed: standalone.matches || iosNavigator.standalone === true, appleMobile, mobile });
    }

    function rememberPrompt(event: Event) {
      event.preventDefault();
      const prompt = event as Event & InstallPrompt;
      setInstallPrompt({
        prompt: async () => {
          setInstallPrompt(null);
          return prompt.prompt();
        },
      });
    }

    function appInstalled() {
      setInstallPrompt(null);
    }

    updateMode();
    standalone.addEventListener("change", updateMode);
    window.addEventListener("beforeinstallprompt", rememberPrompt);
    window.addEventListener("appinstalled", appInstalled);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((worker) => { if (active) setRegistration(worker); })
        .catch(() => { /* The website remains available if registration is blocked. */ });
    }

    return () => {
      active = false;
      standalone.removeEventListener("change", updateMode);
      window.removeEventListener("beforeinstallprompt", rememberPrompt);
      window.removeEventListener("appinstalled", appInstalled);
    };
  }, []);

  return (
    <PwaContext.Provider value={{ ...device, installPrompt, registration }}>
      {children}
    </PwaContext.Provider>
  );
}
