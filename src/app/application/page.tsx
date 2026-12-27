import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AppSettings } from "./settings";

export const metadata: Metadata = {
  title: "Application mobile | Mapping Crime France",
  description: "Installez Mapping Crime France sur votre téléphone et activez les notifications à 10 km.",
  alternates: { canonical: "/application" },
};

export default function ApplicationPage() {
  return (
    <main className="min-h-dvh bg-[#090e1b] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-xl">
        <Link href="/#carte" className="text-sm font-medium text-blue-300 underline underline-offset-4">← Retour à la carte</Link>
        <h1 className="mt-7 flex items-center gap-4 text-2xl font-bold tracking-tight sm:text-3xl">
          <Image src="/app-icons/icon-192.png" width={56} height={56} alt="" className="rounded-2xl" />
          Mapping Crime France
        </h1>
        <AppSettings />
        <p className="mt-5 text-sm text-slate-400">
          <Link href="/cgu#notifications" className="underline underline-offset-4">Données utilisées pour les notifications</Link>
        </p>
      </div>
    </main>
  );
}
