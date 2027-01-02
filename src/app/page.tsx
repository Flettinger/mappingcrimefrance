"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import type { Marker as LeafletMarker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { getIcons, recentIconKey, type IncidentIcons } from "../lib/icons";

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId?: string) => void;
    };
  }
}

const DepartmentStatistics = dynamic(() => import("./DepartmentStatistics"), { ssr: false });

const MapContainer = dynamic<any>(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic<any>(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false }
);

const Marker = dynamic<any>(
  () => import("react-leaflet").then((m) => m.Marker),
  { ssr: false }
);

const Popup = dynamic<any>(
  () => import("react-leaflet").then((m) => m.Popup),
  { ssr: false }
);

type ResearchNotice = { city: string; date: string; center?: [number, number]; slug: string };

const researchNotices: ResearchNotice[] = [
  { city: "Saint-Pierre (La Réunion)", date: "5 novembre 2026", center: [-21.34, 55.48], slug: "laurent-imare-52-ans-disparu-saint-pierre-le-05-novembre-2026" },
  { city: "Sathonay-Camp (69)", date: "3 novembre 2026", center: [45.82, 4.87], slug: "lois-marechal-61-ans-disparu-de-sathonay-camp-69-le-03-novembre-2026" },
  { city: "Créteil (94)", date: "1er novembre 2026", center: [48.79, 2.46], slug: "alain-badin-70-ans-disparu-creteil-94-le-01-novembre-2026" },
  { city: "Chanteloup-les-Vignes (78)", date: "30 octobre 2026", center: [48.98, 2.03], slug: "celie-ngameni-33-ans-disparue-depuis-le-30-octobre-2026-chanteloup-les-vignes-78" },
  { city: "Périssac (33)", date: "2 novembre 2026", center: [45.02, -0.33], slug: "david-tovar-56-ans-disparu-perissac-33-le-02-novembre-2026" },
  { city: "Béganne (56)", date: "28 octobre 2026", center: [47.6, -2.24], slug: "michel-boulo-78-ans-disparu-le28-octobre-2026-beganne-56" },
  { city: "Baillif (Guadeloupe)", date: "21 octobre 2026", center: [16.02, -61.75], slug: "christophe-le-rouzes-42-ans-disparu-baillif-le-21-octobre-2026" },
  { city: "Lavaur (81)", date: "19 octobre 2026", center: [43.7, 1.82], slug: "laurent-cortese-49-ans-disparu-lavaur-81-le-19-octobre-2026" },
  { city: "Sarzeau (56)", date: "14 octobre 2026", center: [47.53, -2.77], slug: "claude-cocherel-73-ans-disparu-le-14-octobre-2026-sarzeau-56" },
  { city: "Dechy (59)", date: "10 octobre 2026", center: [50.35, 3.13], slug: "jean-claude-accou-80-ans-disparu-depuis-le-10-octobre-2026-dechy-59" },
  { city: "Rennes (35)", date: "4 octobre 2026", center: [48.11, -1.68], slug: "benoit-bilheude-56-ans-disparu-le-4-octobre-2026-rennes-35" },
  { city: "La Rochelle (17)", date: "16 septembre 2026", center: [46.16, -1.15], slug: "philippe-meheust-62-ans-disparu-la-rochelle-le-16-septembre-2026" },
  { city: "Pau (64)", date: "06 novembre 2026", center: [43.3, -0.37], slug: "tiya-kouassi-daron-16-ans-disparue-pau-64-le-06-novembre-2026" },
  { city: "Paris, Porte Maillot (75)", date: "15 octobre 2026", center: [48.88, 2.28], slug: "octave-31-ans-disparu-paris-porte-maillot-75-le-15-octobre-2026" },
  { city: "Paris 15e (75)", date: "11 octobre 2026", center: [48.84, 2.3], slug: "pierre-tomeselli-35-ans-disparu-le-11-octobre-2026-apres-avoir-quitte-paris-15eme" },
  { city: "Lieu non précisé dans l’annuaire", date: "02 octobre 2026", slug: "nena-stevic-37-ans-disparue-depuis-le-02-octobre-2026" },
  { city: "Roquebrune-sur-Argens (83)", date: "20 octobre 2026", center: [43.44, 6.64], slug: "michael-amsallem-disparu-roquebrune-sur-argens-83-le-20-octobre-2026" },
  { city: "Oberhoffen-sur-Moder (67)", date: "04 octobre 2026", center: [48.78, 7.86], slug: "leo-raeppel-14-ans-disparu-oberhoffen-sur-moder-67-le-04-octobre-2026" },
  { city: "Marne (51)", date: "12 septembre 2026", slug: "frederic-ricci-50-ans-disparu-depuis-le-12-septembre-2026-dans-la-marne-51" },
  { city: "Herblay-sur-Seine (95)", date: "15 septembre 2026", center: [49, 2.16], slug: "marie-chognard-epouse-ferret-85-ans-disparue-herblay-95-le-15-septembre-2026" },
  { city: "Le Mené (22)", date: "11 septembre 2026", center: [48.3, -2.52], slug: "yves-clement-63-ans-disparu-le-11-septembre-2026-le-mene-22" },
  { city: "Étréaupont (02)", date: "09 septembre 2026", center: [49.91, 3.92], slug: "sullivan-couvreur-46-ans-disparu-etreaupont-02-le-09-septembre-2026" },
  { city: "Tonneins (47)", date: "04 septembre 2026", center: [44.39, 0.31], slug: "daniel-pourtier-disparu-tonneins-47-le-04-septembre-2026" },
];

function NoticeDetails({ notice }: { notice: (typeof researchNotices)[number] }) {
  return (
    <>
      <strong>{notice.city}</strong>
      <p>{notice.date}{notice.center ? " · Localisation approximative" : " · Avis consultable dans la liste"}</p>
      <a className="underline" target="_blank" rel="noopener noreferrer" href={"https://www.arpd.fr/fr/disparition-" + notice.slug}>Consulter l’avis sur l’ARPD</a>
    </>
  );
}

const legendCategories = [
  {
    "type": "Menaces",
    "label": "Menaces"
  },
  {
    "type": "Dégradation",
    "label": "Dégradation"
  },
  {
    "type": "Vol simple",
    "label": "Vol simple"
  },
  {
    "type": "Cambriolage",
    "label": "Cambriolage"
  },
  {
    "type": "Car-jacking",
    "label": "Car-jacking"
  },
  {
    "type": "Agression physique",
    "label": "Agression physique"
  },
  {
    "type": "Incendie volontaire",
    "label": "Incendie volontaire"
  },
  {
    "type": "Alerte communale",
    "label": "Alerte communale"
  },
  {
    "type": "Trafic de stupéfiants",
    "label": "Trafic de stupéfiants"
  },
  {
    "type": "Rodéo urbain",
    "label": "Rodéo urbain"
  },
  {
    "type": "Nuisances / tapage",
    "label": "Nuisances / tapage"
  },
  {
    "type": "Disparition inquiétante",
    "label": "Disparition"
  },
  {
    "type": "Homicide",
    "label": "Homicide"
  }
].sort((a, b) => a.label.localeCompare(b.label, "fr"));
const reportTypes = [
  "Vol simple",
  "Vol à main armée",
  "Car-jacking",
  "Cambriolage",
  "Tentative de cambriolage",
  "Agression physique",
  "Agression sexuelle",
  "Viol",
  "Dégradation",
  "Menaces",
  "Incendie volontaire",
  "Escroquerie",
  "Trafic de stupéfiants",
  "Rodéo urbain",
  "Nuisances / tapage",
  "Violences conjugales",
  "Disparition inquiétante",
  "Accident",
  "Homicide"
];
const missingPersonType = "Disparition inquiétante";
const frenchMonths = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function normalizeSearch(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
}

const parisDate = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris" });

const recentCrimeExcludedTypes = new Set([missingPersonType, "Alerte communale", "Accident", "Nuisances / tapage", "Autre"]);

function parisDay() {
  const [day, month, year] = parisDate.format(new Date()).split("/").map(Number);
  return Date.UTC(year, month - 1, day);
}

function oldestVisibleDate() {
  const [day, month, year] = parisDate.format(new Date()).split("/").map(Number);
  const lastDay = new Date(Date.UTC(year - 1, month, 0)).getUTCDate();
  return [year - 1, String(month).padStart(2, "0"), String(Math.min(day, lastDay)).padStart(2, "0")].join("-");
}

function isRecentIncident(incident: Incident, cutoff: string) {
  return !incident.incident_date || incident.incident_date.slice(0, 10) >= cutoff;
}

function noticeMatches(notice: ResearchNotice, sector: string, from: string, to: string) {
  if (sector && !normalizeSearch(notice.city).includes(normalizeSearch(sector))) return false;
  if (!from && !to) return true;
  const match = /^(?:(\d{1,2})(?:er)?\s+)?(\p{L}+)\s+(\d{4})$/u.exec(notice.date.trim().toLowerCase());
  if (!match) return false;
  const [, day, month, year] = match;
  const monthIndex = frenchMonths.indexOf(month);
  if (monthIndex < 0) return false;
  const prefix = year + "-" + String(monthIndex + 1).padStart(2, "0") + "-";
  const first = prefix + (day ? day.padStart(2, "0") : "01");
  const last = day ? first : prefix + new Date(Number(year), monthIndex + 1, 0).getDate();
  return (!from || last >= from) && (!to || first <= to);
}

type Incident = {
  id: number;
  type: string;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
  incident_date?: string | null;
  source_url?: string;
  video_url?: string | null;
  incident_time?: string | null;
  media_url?: string | null;
  media_type?: string | null;
};

const publicReports: Incident[] = [
  {"id":-706,"type":"Incendie volontaire","incident_date":"2026-12-31","incident_time":"20:00","address":"Toulouse (31) — repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 31 décembre vers 20 h, un immeuble de Matabiau a été ravagé par un incendie ; deux hommes légèrement intoxiqués ont été hospitalisés. La Dépêche rapporte une interpellation et une garde à vue. Des témoins attribuent le départ de feu à un occupant : l’origine volontaire est soupçonnée, sans condamnation rapportée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2027/01/01/il-criait-dieu-va-tous-vous-bruler-lincendie-qui-a-ravage-un-immeuble-et-fait-deux-blesses-a-toulouse-serait-dorigine-criminelle-un-homme-interpelle-13727196.php"},
  {"id":-707,"type":"Dégradation","incident_date":"2026-12-31","address":"Toulouse (31) — Bellefontaine, repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 31 décembre peu après 21 h, des tirs ont retenti à Bellefontaine. Une habitante a découvert une fenêtre de son logement percée et un projectile présumé au sol. La Dépêche rapporte qu’elle a alerté la police et devait déposer plainte. Aucun blessé n’est signalé. Cette fiche concerne la fenêtre touchée, distincte des tirs du Tintoret après minuit. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2027/01/01/nouvelles-fusillades-a-toulouse-cinq-balles-dans-la-porte-chez-un-homme-une-ogive-dans-la-fenetre-dune-mere-de-famille-durant-la-nuit-du-reveillon-13727121.php"},
  {"id":-708,"type":"Dégradation","incident_date":"2027-01-01","address":"Toulouse (31) — Le Tintoret, repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 1er janvier peu avant 2 h, des tirs ont endommagé la porte d’un logement au Tintoret. La Dépêche rapporte des impacts constatés par la police et la collecte de douilles pour expertise. Aucun projectile n’aurait traversé la porte et aucun blessé n’est rapporté. Cette affaire est distincte de celle de Bellefontaine survenue avant minuit. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2027/01/01/nouvelles-fusillades-a-toulouse-cinq-balles-dans-la-porte-chez-un-homme-une-ogive-dans-la-fenetre-dune-mere-de-famille-durant-la-nuit-du-reveillon-13727121.php"},
  {"id":-709,"type":"Violences conjugales","incident_date":"2027-01-01","incident_time":"09:30","address":"Agen (47) — repère communal","latitude":44.201,"longitude":0.6302,"description":"Le 1er janvier vers 9 h 30, une femme aurait reçu des coups de son compagnon devant la gare. La Dépêche rapporte l’intervention de témoins puis l’interpellation et la garde à vue du mis en cause, toujours en cours dans la publication. Un policier a aussi été légèrement blessé pendant les vérifications. Une seule fiche regroupe cette séquence. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2027/01/01/pour-un-simple-chargeur-de-portable-il-est-soupconne-davoir-tabasse-sa-petite-amie-devant-la-gare-dagen-13727477.php"},
  {"id":-710,"type":"Homicide","incident_date":"2027-01-01","address":"Annemasse (74) — repère communal","latitude":46.189,"longitude":6.2476,"description":"Peu après minuit le 1er janvier, une femme est morte après des blessures à l’arme blanche. ODS Radio rapporte, d’après le parquet de Thonon-les-Bains, une enquête pour meurtre par conjoint et le placement de son compagnon en garde à vue. Les circonstances restent à éclaircir et aucune condamnation n’est rapportée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.odsradio.com/news/locales/111845/annemasse-femme-tuee-arme-blanche-pendant-nouvel-an"},
  {"id":-711,"type":"Agression physique","incident_date":"2027-01-01","address":"Les Abymes (971) — repère communal","latitude":16.2678,"longitude":-61.4967,"description":"Le 1er janvier en journée, une fusillade impliquant plusieurs groupes armés s’est produite à Lafond. RCI rapporte un bilan provisoire de blessés légers et la réaction d’un élu du quartier. La source ne précise ni le nombre exact de victimes ni la qualification judiciaire. Une seule fiche regroupe cet événement. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Aux-Abymes-des-tirs-entre-bandes-rivales-retentissent-en-plein-jour"},
  {"id":-712,"type":"Agression physique","incident_date":"2027-01-01","address":"Saint-Nazaire (44) — repère communal","latitude":47.2768,"longitude":-2.2392,"description":"Dans la nuit du 31 décembre au 1er janvier, la police est intervenue vers 0 h 30 dans le quartier du Petit-Caporal pour des violences. Ouest-France rapporte qu’une femme est soupçonnée d’en avoir frappé une autre avec un balai et a été interpellée. Les responsabilités restent à établir. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/societe/faits-divers/elle-frappe-la-maitresse-de-son-conjoint-a-coups-de-balai-le-soir-du-reveillon-une-quadragenaire-interpellee-a-saint-nazaire-17ece9d2-05dc-11f2-8d15-f9bf5d599aa3"},
  {"id":-713,"type":"Violences conjugales","incident_date":"2026-12-27","address":"Longué-Jumelles (49) — repère communal","latitude":47.3961,"longitude":-0.1092,"description":"Le 27 décembre, une femme a été percutée par la voiture de son compagnon. Le Courrier de l’Ouest rapporte une intervention des gendarmes, puis une condamnation le 29 décembre pour des violences en récidive. Le compte rendu publié le 1er janvier évoque une vidéo de la scène montrée à l’audience. Aucun décès n’est rapporté. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/societe/faits-divers/violences-conjugales/cette-scene-est-effroyable-un-homme-condamne-en-maine-et-loire-pour-avoir-percute-sa-compagne-en-voiture-bc35fad6-0395-11f2-9efb-48a3d252f214"},
  {"id":-714,"type":"Agression physique","incident_date":"2026-12-24","address":"Les Abymes (971) — repère communal","latitude":16.2678,"longitude":-61.4967,"description":"Le 24 décembre, un homme a été blessé par un tir au visage dans le quartier de l’Assainissement. RCI rapporte le 31 décembre que le suspect s’est présenté à la police le 26 décembre puis a été placé en détention provisoire en attendant son procès. Aucun décès ni condamnation ne sont rapportés. Cette affaire est distincte de la fusillade de Lafond du 1er janvier. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Il-perd-son-oeil-cause-dune-blessure-par-balle-le-tireur-presume-place-en"},
  {"id":-699,"type":"Dégradation","incident_date":"2026-12-31","address":"Toulouse (31) — repère communal","latitude":43.6007,"longitude":1.4328,"description":"Dans la nuit du 30 au 31 décembre, des tirs visant une voiture occupée ont aussi endommagé la façade de la mairie de quartier de la Reynerie. La Dépêche rapporte des constatations policières et une enquête confiée à la DCOS. Les deux occupants sont indemnes et les tireurs recherchés. Une seule fiche regroupe cette fusillade sans blessé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/31/les-deux-occupants-dune-voiture-vises-par-de-nombreux-tirs-a-toulouse-les-auteurs-de-la-fusillade-senfuient-a-moto-electrique-13726133.php"},
  {"id":-700,"type":"Car-jacking","incident_date":"2026-12-31","incident_time":"05:20","address":"Toulouse (31) — repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 31 décembre vers 5 h 20, un couple a été contraint de sortir de sa voiture à Lafourguette par trois personnes munies notamment d’un couteau. Le véhicule a été emporté et un occupant légèrement blessé. La Dépêche rapporte la découverte de la voiture puis l’interpellation d’un suspect quelques heures après les faits. Une seule fiche regroupe le vol et les violences. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/31/un-couple-sorti-de-force-de-sa-voiture-par-trois-hommes-armes-dun-couteau-a-toulouse-un-suspect-interpelle-peu-apres-13726505.php"},
  {"id":-701,"type":"Agression sexuelle","incident_date":"2026-12-29","incident_time":"17:30","address":"Marmande (47) — repère communal","latitude":44.5014,"longitude":0.1689,"description":"Le 29 décembre vers 17 h 30, une femme a dénoncé des attouchements et des violences près du parc de la Filhole ; des passants seraient intervenus. La Dépêche rapporte une plainte, l’interpellation d’un suspect le lendemain puis son placement en détention provisoire le 31 décembre, dans l’attente d’un jugement. Les faits restent soumis à l’examen du tribunal. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/31/agression-sexuelle-a-marmande-deja-lourdement-condamne-pour-des-faits-similaires-le-suspect-retourne-en-prison-13726676.php"},
  {"id":-702,"type":"Cambriolage","incident_date":"2026-12-31","address":"Mions (69) — repère communal","latitude":45.6628,"longitude":4.9467,"description":"Dans la nuit du 30 au 31 décembre, du matériel de secours a été volé dans la caserne des pompiers. LyonMag rapporte, d’après le maire, qu’un pompier volontaire a été blessé pendant les faits, dans des circonstances encore à éclaircir. La municipalité annonce son appui aux forces de gendarmerie. Une seule fiche regroupe le cambriolage et la blessure. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.lyonmag.com/article/155727/pompier-blesse-materiel-secours-vole-cambriolage-mions"},
  {"id":-703,"type":"Homicide","incident_date":"2026-12-30","address":"Le Lamentin (972) — repère communal","latitude":14.6231,"longitude":-60.9923,"description":"Le 30 décembre au soir, un homme a été mortellement blessé à l’arme blanche dans le bourg. RCI précise ces faits le 31 décembre après les premières informations incertaines. La police technique et scientifique est intervenue. Le contexte d’une tentative d’enlèvement est évoqué, mais les circonstances restent à établir ; aucun enlèvement consommé n’est affirmé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Eric-Lauzea-63-ans-tue-larme-blanche-au-Lamentin-lors-dune-tentative-denlevement"},
  {"id":-704,"type":"Violences conjugales","incident_date":"2026-12-31","address":"Brétigny-sur-Orge (91) — repère communal","latitude":48.601,"longitude":2.2989,"description":"Le 31 décembre au matin, un homme a été blessé au couteau à la base du cou et hospitalisé. Le Parisien rapporte le placement de sa conjointe en garde à vue pour tentative de meurtre. Les circonstances restent soumises aux investigations et aucun décès n’est rapporté. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/bretigny-sur-orge-sa-conjointe-le-poignarde-dans-le-cou-le-matin-du-reveillon-31-12-2026-ICTKSCNZNJAUXG3NCGJ6NJMGVQ.php"},
  {"id":-705,"type":"Vol avec violence","incident_date":"2026-12-29","address":"Le Moule (971) — repère communal","latitude":16.3354,"longitude":-61.36,"description":"Le 29 décembre, une commerçante a subi un vol de collier à l’arraché. RCI rapporte trois interpellations le jour même puis des défèrements le 31 décembre dans une procédure comprenant ce vol et un autre fait distinct. Les mesures de contrôle judiciaire évoquées pour les mineurs sont des réquisitions, pas une décision annoncée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Justice/Agression-dune-personne-agee-et-dune-commercante-au-Moule-des-jeunes-de-17-et-18-ans"},
  {"id":-694,"type":"Cambriolage","incident_date":"2026-12-17","address":"Bagnols-sur-Cèze (30) — repère communal","latitude":44.1622,"longitude":4.6244,"description":"Le 17 décembre, un logement a été cambriolé et douze armes à feu ainsi que des munitions ont été dérobées dans un coffre-fort. InfOccitanie rapporte le 30 décembre l’identification de deux suspects grâce notamment à la vidéosurveillance, puis leur interpellation et leur placement en détention provisoire. Aucune condamnation n’est rapportée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://infoccitanie.fr/gard-douze-armes-a-feu-derobees-lors-dun-cambriolage-deux-suspects-interpelles/"},
  {"id":-695,"type":"Violences conjugales","incident_date":"2026-12-28","incident_time":"22:00","address":"Tarbes (65) — repère communal","latitude":43.2387,"longitude":0.0653,"description":"Le 28 décembre vers 22 h, la police est intervenue après qu’une femme a déclaré avoir reçu un coup de crosse de fusil au visage de la part de son conjoint. La Dépêche rapporte sa plainte et l’interpellation du mis en cause, qui ne reconnaît que partiellement les faits. Une présentation à la justice était prévue le 30 décembre. La source ne rapporte pas de tir effectué. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/30/il-aurait-voulu-tirer-au-fusil-depuis-le-balcon-sa-compagne-sinterpose-et-aurait-ete-frappee-un-septuagenaire-termine-la-nuit-en-garde-a-vue-13724167.php"},
  {"id":-696,"type":"Vol simple","incident_date":"2026-12-24","incident_time":"17:00","address":"Lattes (34) — repère communal","latitude":43.567,"longitude":3.899,"description":"Le 24 décembre vers 17 h, un sac à main a été dérobé à une automobiliste sur un parking commercial après détournement de son attention. InfOccitanie rapporte une surveillance policière, cinq interpellations en flagrant délit et des gardes à vue. Des convocations judiciaires sont mentionnées pour une partie des suspects. Une seule fiche regroupe ce vol. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://infoccitanie.fr/herault-trois-freres-et-deux-cousins-pris-en-flagrant-delit-de-vol-a-la-roulotte-sur-le-parking-dun-carrefour/"},
  {"id":-697,"type":"Agression physique","incident_date":"2026-12-15","incident_time":"20:30","address":"Saint-Genis-Pouilly (01) — repère communal","latitude":46.2556,"longitude":6.0368,"description":"Le 15 décembre vers 20 h 30, un jeune homme a été blessé de plusieurs coups de couteau et hospitalisé. Le Progrès rapporte le 30 décembre six mises en examen, dont cinq suivies d’une détention provisoire, dans une information judiciaire pour tentative de meurtre avec circonstance discriminatoire ou complicité. Cette qualification reste celle de la procédure ; aucun homicide consommé ni condamnation ne sont rapportés. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/12/30/un-jeune-homme-poignarde-parce-qu-il-est-suisse-cinq-jeunes-ecroues-apres-une-agression-dans-le-pays-de-gex"},
  {"id":-698,"type":"Violences conjugales","incident_date":"2026-12-29","address":"Meaux (77) — repère communal","latitude":48.9573,"longitude":2.9035,"description":"Le 29 décembre, une femme a sauté d’un balcon pour échapper, selon le récit rapporté par Le Parisien, aux coups de son conjoint. Blessée, elle a été hospitalisée sans pronostic vital engagé. Le parquet confirme les faits et une garde à vue du suspect en cours dans la publication du 30 décembre. Il ne s’agit pas d’une personne poussée du balcon. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/seine-et-marne-77/meaux-une-jeune-femme-de-18-ans-se-defenestre-pour-tenter-dechapper-aux-coups-de-son-conjoint-elle-est-evacuee-a-lhopital-30-12-2026-I6QFYWJ5T5DYFNQW2ISP5RIVAU.php"},
  {"id":-689,"type":"Homicide","incident_date":"2026-12-29","address":"Cannes (06) — repère communal","latitude":43.5454,"longitude":7.0152,"description":"Le 29 décembre peu avant 17 h, un homme a été tué par balles alors qu’il se trouvait au volant d’une voiture dans le centre-ville. Un passager a été blessé. Le Parisien rapporte la confirmation du décès par le procureur de Grasse et l’interpellation d’un suspect. Les circonstances et le mobile restent à établir. Une seule fiche regroupe les deux victimes. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/joseph-menconi-figure-du-grand-banditisme-corse-abattu-a-cannes-29-12-2026-HDVDUSACMNCDHBHC6VPPM7FRGI.php"},
  {"id":-690,"type":"Dégradation","incident_date":"2026-12-28","address":"Plérin (22) — repère communal","latitude":48.5467,"longitude":-2.7818,"description":"Le 28 décembre dans l’après-midi, l’église Saint-Pierre et le cimetière voisin ont été dégradés. Le Parisien rapporte deux interpellations le lendemain et une enquête pour violation de sépulture, dégradation d’un édifice affecté au culte et dégradation par un moyen dangereux. Aucune culpabilité ni motivation n’est tenue pour établie. Une seule fiche regroupe cette séquence. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/cotes-darmor-deux-hommes-interpelles-pour-avoir-profane-une-eglise-une-enquete-ouverte-29-12-2026-JI5HYB657ZFIXPIVINXA3ZXT2A.php"},
  {"id":-691,"type":"Agression physique","incident_date":"2026-12-25","address":"Corbeil-Essonnes (91) — repère communal","latitude":48.5973,"longitude":2.4646,"description":"Dans la nuit du 24 au 25 décembre, deux personnes ont été blessées au couteau lors d’une promenade ; leur chien a été tué. Ouest-France rapporte une information judiciaire pour tentative d’homicide et le placement du principal suspect sous contrôle judiciaire. Les deux personnes ont survécu et les circonstances restent à éclaircir. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/faits-divers/violences/une-femme-enceinte-et-son-compagnon-agresses-au-couteau-la-nuit-de-noel-dans-lessonne-leur-chien-tue-3ef81e9e-037e-11f2-afe2-cc6bee96f170"},
  {"id":-692,"type":"Agression physique","incident_date":"2026-12-27","address":"Cagnes-sur-Mer (06) — repère communal","latitude":43.6712,"longitude":7.1502,"description":"Le 27 décembre, un homme a été agressé au tournevis. Le Figaro rapporte une enquête pour violences avec arme ; le mis en cause conteste. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.lefigaro.fr/nice/pres-de-nice-un-homme-soupconne-d-avoir-poignarde-son-colocataire-avec-un-tournevis-20261229"},
  {"id":-693,"type":"Dégradation","incident_date":"2026-12-26","address":"Auch (32) — repère communal","latitude":43.6602,"longitude":0.5673,"description":"Le 26 décembre dans l’après-midi, un homme a brisé une fenêtre et dégradé les abords du logement de sa compagne après avoir tenté d’y entrer. La Dépêche rapporte des constatations policières puis, le 29 décembre, une condamnation dans une procédure portant aussi sur des violences conjugales antérieures. L’intrusion reste décrite comme une tentative. Une seule fiche regroupe cette séquence. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/29/vous-avez-un-profil-tres-inquietant-un-homme-de-26-ans-condamne-a-24-mois-de-prison-a-auch-pour-violences-sur-sa-compagne-13724252.php"},
  {"id":-680,"type":"Vol à main armée","incident_date":"2026-12-25","address":"Le Moule (971) — repère communal","latitude":16.3354,"longitude":-61.36,"description":"Le 25 décembre au soir, deux personnes armées et cagoulées ont pris des bijoux aux jeunes présents dans un salon de coiffure. RCI rapporte plusieurs plaintes déposées le lendemain et une enquête pour retrouver les auteurs. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Des-jeunes-braques-en-plein-live-TikTok-dans-un-salon-de-coiffure-au-Moule"},
  {"id":-681,"type":"Agression physique","incident_date":"2026-12-28","address":"Sainte-Anne (971) — repère communal","latitude":16.2565,"longitude":-61.3896,"description":"Dans la nuit du 27 au 28 décembre, un couple de personnes âgées a subi une violente agression avec une arme dans le bourg. RCI rapporte les faits et les témoignages des victimes le 28 décembre. La publication ne précise ni blessure ni bien dérobé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Baillif-une-centenaire-violemment-menacee-par-un-cambrioleur-son-domicile"},
  {"id":-682,"type":"Agression physique","incident_date":"2026-12-27","address":"Vitré (35) — repère communal","latitude":48.1105,"longitude":-1.1972,"description":"Deux agents de sécurité ont été agressés près d’un bar dans la nuit du 26 au 27 décembre ; l’un a reçu un coup de couteau. Ouest-France rapporte la confirmation par le parquet d’une information judiciaire pour tentative de meurtre et le défèrement de deux personnes le 28 décembre. Aucun décès n’est rapporté. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/societe/faits-divers/un-agent-de-securite-dun-bar-agresse-au-couteau-a-vitre-le-parquet-de-rennes-ouvre-une-information-judiciaire-pour-tentative-de-meurtre-2e255e0c-02e2-11f2-8655-5e6c9321deed"},
  {"id":-683,"type":"Agression sexuelle","incident_date":"2026-12-26","address":"Agen (47) — repère communal","latitude":44.201,"longitude":0.6302,"description":"Une femme a signalé des attouchements et des violences dans les sanitaires de la gare le 26 décembre. La Dépêche rapporte le 28 décembre une condamnation à douze mois de prison avec maintien en détention pour agression sexuelle. Le prévenu contestait les violences sexuelles. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/28/il-la-voit-il-se-sert-douze-mois-demprisonnement-requis-contre-un-trentenaire-apres-une-accusation-dagression-sexuelle-dans-les-toilettes-de-la-gare-13723045.php"},
  {"id":-684,"type":"Agression physique","incident_date":"2026-12-27","address":"Toulouse (31) — repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 27 décembre à la mi-journée, un homme a été blessé par balles à Empalot. La Dépêche rapporte aussi une femme touchée à la jambe par un ricochet présumé et leur hospitalisation. La police scientifique a procédé aux constatations. Les tireurs sont en fuite dans la publication ; les circonstances restent à établir. Une seule fiche regroupe cette fusillade. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/27/nouvelle-fusillade-dans-la-cite-dempalot-a-toulouse-un-homme-crible-de-balles-une-femme-blessee-par-un-ricochet-et-des-tireurs-en-fuite-13721434.php"},
  {"id":-685,"type":"Agression physique","incident_date":"2026-12-27","incident_time":"05:00","address":"Toulouse (31) — repère communal","latitude":43.6007,"longitude":1.4328,"description":"Le 27 décembre vers 5 h, un homme attendant un VTC après une sortie en discothèque a été retrouvé grièvement blessé de deux coups de couteau au thorax. La Dépêche rapporte l’interpellation de deux suspects et un placement en garde à vue différé. L’un invoque une bagarre et la légitime défense ; les responsabilités restent à déterminer. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/27/il-allait-rentrer-chez-lui-apres-une-nuit-de-fete-a-toulouse-un-homme-grievement-blesse-a-coups-de-couteau-par-un-sdf-13721517.php"},
  {"id":-686,"type":"Incendie volontaire","incident_date":"2026-12-24","incident_time":"22:30","address":"Saint-Lys (31) — repère communal","latitude":43.5106,"longitude":1.2023,"description":"Le 24 décembre vers 22 h 30, un feu a endommagé l’entrée d’un bâtiment municipal abritant notamment la police municipale. La Dépêche rapporte son extinction par des riverains, une plainte contre X et une enquête. Le maire attribue le départ volontaire à des résidus de papier imbibé de produit inflammable retrouvés sur place. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/28/nous-ne-nous-laisserons-pas-intimider-le-coup-de-gueule-du-maire-de-cette-commune-pres-de-toulouse-apres-un-incendie-criminel-contre-les-locaux-de-la-13723126.php"},
  {"id":-687,"type":"Vol simple","incident_date":"2026-10-15","address":"Altkirch (68) — repère communal","latitude":47.6206,"longitude":7.2445,"description":"Le 15 octobre, une cliente de supermarché a subi un vol de portefeuille, suivi d’un retrait frauduleux de 900 euros. Dans son communiqué du 28 décembre, la gendarmerie relie ce fait à l’identification de trois personnes, interpellées le 16 décembre puis condamnées à des peines de dix à quinze mois de prison. Une seule fiche regroupe le vol et le retrait associé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/vols-de-cartes-bancaires-3-condamnations-dans-le-haut-rhin-68"},
  {"id":-688,"type":"Agression physique","incident_date":"2026-12-27","address":"Évry-Courcouronnes (91) — repère communal","latitude":48.6287,"longitude":2.4313,"description":"Le 27 décembre dans l’après-midi, un homme a été grièvement blessé au couteau près de la gare RER. Suivi du 31 décembre : comparution différée pour violences aggravées avec arme, réquisitions de détention, selon Le Figaro. Aucune condamnation n’est rapportée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.lefigaro.fr/faits-divers/evry-un-homme-poignarde-devant-la-gare-apres-une-dispute-nee-lors-d-un-live-tiktok-20261231"},
  {"id":-677,"type":"Homicide","incident_date":"2026-12-27","incident_time":"18:30","address":"Valence (26) — repère communal","latitude":44.9234,"longitude":4.9164,"description":"Le 27 décembre vers 18 h 30, un homme est mort après avoir été atteint par des tirs en rafale à Fontbarlettes. TF1 Info rapporte le 30 décembre, d’après le procureur de Valence, trois mises en examen et placements en détention provisoire dans une information judiciaire notamment pour meurtre en bande organisée. Ces mesures ne constituent pas une condamnation. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.tf1info.fr/justice-faits-divers/narcotrafic-a-valence-un-pere-de-famille-tue-dans-une-rafale-de-balles-destinees-a-intimider-la-population-2485660.html"},
  {"id":-678,"type":"Homicide","incident_date":"2026-12-27","address":"La Grande-Motte (34) — repère communal","latitude":43.571,"longitude":4.072,"description":"Le 27 décembre, une enfant est morte après avoir été éjectée d’un manège et avoir chuté sur ses rails. Le Parisien rapporte le 29 décembre, sur la base d’un communiqué du parquet de Montpellier, trois mises en examen pour homicide involontaire. La gérante est aussi mise en examen pour travail dissimulé. Ces poursuites ne constituent pas une condamnation. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/accident-de-manege-a-la-grande-motte-trois-personnes-mises-en-examen-apres-la-mort-dune-fillette-de-6-ans-29-12-2026-7DVJGP2YLNHJDN6SGHIKEBZE4M.php"},
  {"id":-679,"type":"Vol à main armée","incident_date":"2026-12-22","address":"Fontaine-le-Dun (76) — repère communal","latitude":49.8126,"longitude":0.8467,"description":"Le 22 décembre entre 15 h 45 et 15 h 50, une gérante d’épicerie a été contrainte de remettre 360 euros sous la menace d’une arme, ensuite identifiée comme factice. La gendarmerie rapporte le 26 décembre l’interpellation de deux personnes, puis leur condamnation le 24 décembre pour extorsion avec arme à trois ans de prison, dont deux avec sursis. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/seine-maritime-les-gendarmes-interpellent-les-deux-auteurs-d-un-vol-a-main-armee-commis-dans-une-epicerie"},
  {"id":-675,"type":"Vol à main armée","incident_date":"2026-12-25","incident_time":"19:00","address":"Trappes (78) — repère communal","latitude":48.7738,"longitude":1.9964,"description":"Le 25 décembre vers 19 h, deux personnes ont fait irruption dans une habitation, dont l’une munie d’une arme de poing. Le Parisien rapporte environ 10 000 euros dérobés, sans blessure annoncée, et des investigations confiées à la brigade de répression du banditisme de Versailles. Les auteurs restent recherchés. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/trappes-une-coiffeuse-braquee-chez-elle-le-soir-de-noel-26-12-2026-GAMLXR723NAKVONCYDKLI57ACE.php"},
  {"id":-676,"type":"Disparition","incident_date":"2026-12-24","address":"Bauzemont (54) — repère communal","latitude":48.6725,"longitude":6.5323,"description":"Une adolescente a disparu dans la nuit du 23 au 24 décembre à Bauzemont. Après la découverte d’un corps le 28 décembre, Le Parisien rapporte le 29 décembre une autopsie compatible avec une noyade accidentelle et excluant l’intervention d’un tiers selon le parquet. Des analyses biologiques restent en cours pour confirmer définitivement l’identité. Le suivi de cette disparition est actualisé sans qualification criminelle. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/disparition-de-joy-valentin-lautopsie-du-corps-de-ladolescente-confirme-une-mort-accidentelle-29-12-2026-Q64DDQ2SWFB3HNJ2D2L6EYBIP4.php"},
  {"id":-670,"type":"Homicide","incident_date":"2026-12-25","address":"Villejuif (94) — repère communal","latitude":48.7934,"longitude":2.3603,"description":"Le 25 décembre en fin de matinée, une fusillade a fait un mort et un blessé hospitalisé en urgence absolue. Le Parisien rapporte des investigations autour d’une laverie et la fuite de trois personnes. Le mobile n’est pas établi dans la publication. Une seule fiche regroupe les deux victimes ; repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/val-de-marne-94/ca-a-commence-par-une-bagarre-a-villejuif-leffroi-apres-la-fusillade-mortelle-dans-une-laverie-25-12-2026-D4IVW6OORBC3RLMKAYBDC4JSRE.php"},
  {"id":-671,"type":"Agression physique","incident_date":"2026-12-24","address":"Port-Louis (971) — repère communal","latitude":16.4201,"longitude":-61.488,"description":"Le 24 décembre peu avant 19 h, des personnes armées ont fait irruption lors d’un rassemblement familial et ouvert le feu. RCI rapporte deux personnes blessées, sans danger de mort annoncé, et la recherche des auteurs. La source ne confirme pas de bien dérobé. Une seule fiche regroupe les deux victimes ; repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Reveillon-de-Noel-4-blesses-dans-des-fetes-familiales-Sainte-Anne-et-Port-Louis"},
  {"id":-672,"type":"Agression physique","incident_date":"2026-12-24","incident_time":"23:00","address":"Sainte-Anne (971) — repère communal","latitude":16.2565,"longitude":-61.3896,"description":"Le 24 décembre vers 23 h, un différend lors d’une fête familiale a conduit deux hommes à se blesser réciproquement avec des coutelas. RCI rapporte leur prise en charge avec pronostic vital engagé et l’ouverture d’une enquête. Une seule fiche regroupe cet événement ; repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Reveillon-de-Noel-4-blesses-dans-des-fetes-familiales-Sainte-Anne-et-Port-Louis"},
  {"id":-673,"type":"Homicide","incident_date":"2026-11-25","address":"Paris (75) — repère communal","latitude":48.8566,"longitude":2.3522,"description":"Dans la nuit du 24 au 25 novembre, une femme a été tuée au bois de Boulogne. Le Parisien rapporte le 25 décembre que deux suspects ont été mis en examen pour homicide volontaire et placés en détention provisoire le 23 décembre. La fiche conserve la date des faits, antérieure à cette évolution judiciaire. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/meurtre-de-glinda-un-mois-apres-la-mort-de-la-travailleuse-du-sexe-au-bois-de-boulogne-deux-suspects-interpelles-25-12-2026-VXNKZGCPKVHXXEOYEOSYWNCTWE.php"},
  {"id":-674,"type":"Agression physique","incident_date":"2026-10-18","address":"Briatexte (81) — repère communal","latitude":43.747,"longitude":1.9227,"description":"Le 18 octobre, un homme a été agressé au couteau et blessé au pouce, après des menaces visant sa famille. La Dépêche rapporte le 25 décembre la condamnation du prévenu à deux ans de prison, dont un avec sursis probatoire, et son maintien en détention. La date de l’agression est conservée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/25/je-vais-tous-vous-tuer-persuade-que-son-voisin-a-viole-sa-fille-il-fait-vivre-un-enfer-a-toute-une-famille-13707897.php"},
  {"id":-667,"type":"Vol à main armée","incident_date":"2026-12-24","incident_time":"10:00","address":"Pointe-à-Pitre (971) — repère communal","latitude":16.2351,"longitude":-61.5379,"description":"Le 24 décembre vers 10 h, un automobiliste a été braqué par deux personnes armées près d’un gymnase. Un ordinateur et un téléphone lui ont été dérobés. RCI rapporte des tirs sans blessé et l’arrivée de la police sur les lieux. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Pointe-Pitre-un-pere-victime-dun-braquage-main-armee-devant-le-gymnase-Paul"},
  {"id":-668,"type":"Homicide","incident_date":"2026-12-24","address":"Pointe-à-Pitre (971) — repère communal","latitude":16.2351,"longitude":-61.5379,"description":"Le 24 décembre peu avant 13 h, un homme a été tué par balles alors qu’il se trouvait dans son véhicule. RCI rapporte que les secours n’ont pas pu le réanimer et qu’une enquête a été confiée à la brigade criminelle de la police judiciaire. Les circonstances et le mobile restent à déterminer. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Pointe-Pitre-un-homme-tue-par-balle-pres-de-limmeuble-Plocoste"},
  {"id":-669,"type":"Agression physique","incident_date":"2026-12-23","incident_time":"23:00","address":"Capesterre-Belle-Eau (971) — repère communal","latitude":16.0486,"longitude":-61.6197,"description":"Le 23 décembre vers 23 h, un jeune homme a été grièvement blessé par balles dans le secteur de Marquisat. RCI rapporte une hospitalisation avec pronostic vital engagé, une enquête ouverte et la recherche du ou des tireurs. La source présente les faits comme une tentative d’homicide ; aucun décès n’y est annoncé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Capesterre-Belle-Eau-un-jeune-homme-grievement-blesse-par-balles-en-pleine"},
  {"id":-664,"type":"Homicide","incident_date":"2026-12-23","address":"Fort-de-France (972) — repère communal","latitude":14.6492,"longitude":-61.0686,"description":"Le 23 décembre en fin de journée, un homme a été tué par balle dans une habitation du quartier de Redoute. RCI rapporte l’intervention des secours, alertés à 17 h 53, et le constat du décès malgré les tentatives de réanimation. Les circonstances de cette agression mortelle restent à déterminer. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Un-homme-dune-cinquantaine-dannees-tue-par-balle-Redoute-Fort-de-France"},
  {"id":-665,"type":"Homicide","incident_date":"2026-12-23","address":"Pantin (93) — repère communal","latitude":48.9006,"longitude":2.4085,"description":"Le 23 décembre, deux nourrissons ont été défenestrés ; l’un est décédé et l’autre reste en réanimation avec pronostic vital engagé, selon Le Parisien du 26 décembre. Le parquet de Bobigny annonce la mise en examen du suspect pour meurtre et tentatives de meurtre, puis sa détention provisoire. Il conteste les faits. Fiche existante actualisée, regroupant les deux victimes ; repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/seine-saint-denis-93/bebes-defenestres-a-pantin-le-suspect-mis-en-examen-pour-meurtre-et-tentatives-de-meurtre-26-12-2026-TAORIAWCX5HZ7AFX6CKHL4TIZE.php"},
  {"id":-666,"type":"Cambriolage","incident_date":"2026-12-22","address":"Neuilly-sur-Seine (92) — repère communal","latitude":48.8862,"longitude":2.2651,"description":"Le 22 décembre au soir, un appartement a été cambriolé en l’absence de ses occupants. Le Parisien rapporte l’interpellation d’un suspect après une fuite par les toits ; des bijoux et téléphones ont été retrouvés en sa possession. Deux autres personnes restent recherchées et l’enquête est confiée à la police judiciaire départementale. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/hauts-de-seine-92/neuilly-sur-seine-larriere-gauche-du-psg-lucas-digne-victime-dun-cambriolage-60-000-euros-de-prejudice-un-ado-interpelle-23-12-2026-6IXATTKRIVEFZODK5XJGDOGL4I.php"},
  {"id":-652,"type":"Alerte communale","incident_date":"2026-12-22","address":"Charmont (51) — repère communal","latitude":48.8671,"longitude":4.8733,"description":"Cambriolages dans les communes voisines — La mairie relaie des signalements de cambriolages dans les secteurs de Changy, Saint-Lumier-en-Champagne et Vanault-le-Châtel. Elle invite à transmettre les observations utiles à la gendarmerie et à composer le 17 en urgence. Les republications identiques sont regroupées ; le 22 décembre correspond à la dernière diffusion vérifiée. Le repère indique Charmont, qui diffuse l’alerte, sans y attribuer les faits voisins. Date de l’alerte (republication) : 22/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://station.illiwap.com/fr/public/51130fr/actu/vigilance-cambriolages-306-7"},
  {"id":-636,"type":"Alerte communale","incident_date":"2026-12-19","address":"Triguères (45) — repère communal","latitude":47.9418,"longitude":2.9949,"description":"Faux vendeurs de calendriers et vols par ruse — La commune relaie l’alerte de la gendarmerie du Loiret sur des vols par ruse visant des personnes âgées. Des individus se présentent comme vendeurs de calendriers et profitent de la distraction pour voler argent ou bijoux. L’avis recommande de ne pas laisser entrer d’inconnu et de signaler les comportements suspects au 17. Aucun fait individuel n’est localisé à Triguères. Date de l’alerte (publication) : 19/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/embeded/805257364/675337660?mode=widget"},
  {"id":-662,"type":"Alerte communale","incident_date":"2026-12-19","address":"Savières (10) — repère communal","latitude":48.4072,"longitude":3.9345,"description":"Vol sur l’église et appel à témoins — La mairie lance un appel à témoins après avoir constaté le vol de gouttières en cuivre sur l’église Saint-Martin. Elle recherche notamment des informations permettant de dater leur disparition et évoque un dépôt de plainte et l’exploitation de la vidéoprotection. La date exacte du vol n’étant pas établie, le 19 décembre est celle de l’alerte. Date de l’alerte (publication) : 19/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1537208181-savieres-10600?panneau=714844599"},
  {"id":-618,"type":"Alerte communale","incident_date":"2026-12-18","address":"Gironde-sur-Dropt (33) — repère communal","latitude":44.59,"longitude":-0.0909,"description":"Cambriolages et tentatives — La commune signale plusieurs cambriolages ou tentatives d’effraction récents. Elle demande de verrouiller les accès, de ranger outils et échelles et de prévenir la gendarmerie au 17 en cas de comportement suspect. Le nombre de faits et leurs dates individuelles ne sont pas publiés. Date de l’alerte (publication) : 18/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.girondesurdropt.fr/actualites/1088751"},
  {"id":-619,"type":"Alerte communale","incident_date":"2026-12-18","address":"Labergement-lès-Seurre (21) — repère communal","latitude":46.9977,"longitude":5.0876,"description":"Cambriolages et tentatives — La municipalité diffuse un appel à la prudence après plusieurs tentatives ou cambriolages récents dans la commune. Elle demande de fermer les accès secondaires, garages et dépendances et d’appeler le 17 si une situation est en cours, sans intervenir soi-même. Date de l’alerte (publication) : 18/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/531444296-labergement-les-seurre-21820?panneau=1023771483"},
  {"id":-651,"type":"Alerte communale","incident_date":"2026-12-18","address":"Port-sur-Saône (70) — repère communal","latitude":47.6893,"longitude":6.034,"description":"Vigilance face aux démarcheurs de sécurité — La municipalité appelle à la vigilance au sujet de démarcheurs proposant alarmes, sécurité et télésurveillance. Elle conseille de vérifier leur identité auprès de la mairie, de demander un devis et de ne pas fournir immédiatement d’argent ou de coordonnées bancaires. L’avis ne confirme ni escroquerie consommée ni culpabilité d’une entreprise ; il recommande le 17 en cas de comportement suspect. Date de l’alerte (publication) : 18/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/852698551-port-sur-saone-70170"},
  {"id":-640,"type":"Alerte communale","incident_date":"2026-12-17","address":"Avallon (89) — repère communal","latitude":47.4808,"longitude":3.9197,"description":"Faux agents, fausses associations et faux coursiers — La ville relaie une alerte de la gendarmerie sur une recrudescence d’escroqueries dans le territoire : faux policiers ou gendarmes, fausses associations collectant les données bancaires et faux conseillers ou coursiers. Elle recommande de ne pas céder à la pression et de composer soi-même le 17. Le message intercommunal du 14 décembre sur les mêmes procédés est regroupé ici. Date de l’alerte (publication) : 17/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.intramuros.org/avallon/actualites/1086334"},
  {"id":-638,"type":"Alerte communale","incident_date":"2026-12-16","address":"Ménilles (27) — repère communal","latitude":49.0383,"longitude":1.371,"description":"Tentatives de cambriolage et vols de véhicules — La commune signale plusieurs tentatives de cambriolage et vols de véhicules dans le secteur au cours des dernières semaines. Elle invite les habitants à signaler à la gendarmerie, via le 17, les véhicules ou comportements pouvant correspondre à des repérages. L’avis ne détaille pas chaque fait ni son adresse. Date de l’alerte (publication) : 16/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1783668397-menilles-27120?panneau=551391403"},
  {"id":-656,"type":"Alerte communale","incident_date":"2026-12-16","address":"Saint-Fargeau (89) — repère communal","latitude":47.6481,"longitude":3.0814,"description":"Faux agents du service de l’eau — La municipalité signale trois individus se présentant comme agents de SUEZ et invoquant un manque de pression pour entrer vérifier les compteurs d’eau. Elle dénonce de faux agents et recommande de vérifier l’identité des visiteurs, de ne pas les laisser entrer et de joindre la gendarmerie en cas de doute. Date de l’alerte (publication) : 16/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1438618816-saint-fargeau-89170?panneau=1904889521"},
  {"id":-617,"type":"Alerte communale","incident_date":"2026-12-15","address":"Saint-Amé (88) — repère communal","latitude":48.0235,"longitude":6.6526,"description":"Cambriolages — La mairie relaie une alerte de la gendarmerie après plusieurs vols par effraction à Saint-Amé et dans les communes voisines. Elle recommande de sécuriser les accès, de signaler les comportements suspects au 17 et de recourir à l’Opération Tranquillité Vacances en cas d’absence. Date de l’alerte (publication) : 15/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.saint-ame.fr/fr/actualites/gendarmerie-alerte-vigilance-cambriolages_-n.html"},
  {"id":-620,"type":"Alerte communale","incident_date":"2026-12-15","address":"Les Forges (88) — repère communal","latitude":48.1739,"longitude":6.394,"description":"Cambriolage et vols dans des véhicules — La mairie annonce cinq vols à la roulotte et un cambriolage constatés durant la nuit précédant son alerte. Elle appelle à sécuriser les accès et à signaler les comportements suspects. Une seule fiche représente cet avis communal, sans créer six faits individuels dont les emplacements ne sont pas publiés. Date de l’alerte (publication) : 15/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/746892209-les-forges-88390?panneau=2108289661"},
  {"id":-623,"type":"Alerte communale","incident_date":"2026-12-15","address":"Vaulnaveys-le-Bas (38) — repère communal","latitude":45.1002,"longitude":5.8123,"description":"Vague de cambriolages — La commune indique qu’au moins quatre maisons ont été cambriolées en deux jours, avec effraction et vols de bijoux ou d’argent. Elle évoque des faits souvent commis en journée et des rondes de la gendarmerie de Vizille. Elle demande aux habitants de sécuriser leurs logements et de signaler les comportements suspects. Date de l’alerte (publication) : 15/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.vaulnaveys-le-bas.fr/actualites/1083818"},
  {"id":-645,"type":"Alerte communale","incident_date":"2026-12-15","address":"Lourdes (65) — repère communal","latitude":43.109,"longitude":-0.0806,"description":"Faux vendeurs de calendriers — La ville relaie un avertissement du SYMAT après plusieurs signalements de faux vendeurs de calendriers sur son territoire. Elle rappelle que les véritables agents effectuent également une tournée et disposent d’une lettre d’accréditation à présenter sur demande. L’alerte invite à vérifier ce document et ne désigne pas toute vente de calendrier comme frauduleuse. Date de l’alerte (publication) : 15/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.lourdes.fr/attention-aux-faux-calendriers/"},
  {"id":-621,"type":"Alerte communale","incident_date":"2026-12-14","address":"Saint-Paul-en-Jarez (42) — repère communal","latitude":45.4716,"longitude":4.588,"description":"Faux agents et appels frauduleux — Après plusieurs signalements d’habitants, la municipalité alerte sur des personnes se prétendant agents municipaux ou mandatées par la mairie pour des travaux et diagnostics. Certaines sollicitent des données confidentielles. La mairie dément tout mandat et recommande de vérifier l’identité des intervenants et de signaler les tentatives à la gendarmerie. Date de l’alerte (publication) : 14/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://saint-paul-en-jarez.fr/%E2%9A%A0%EF%B8%8F-alerte-appels-et-demarchages-frauduleux/"},
  {"id":-647,"type":"Alerte communale","incident_date":"2026-12-14","address":"Vieille-Église-en-Yvelines (78) — repère communal","latitude":48.6695,"longitude":1.8759,"description":"Appel à témoins après un cambriolage — La mairie lance un appel à témoins après un cambriolage commis le 14 décembre entre 10 h et 15 h, route de Rambouillet près de la Patte d’Oie. Elle invite les personnes ayant constaté un fait inhabituel à se faire connaître et appelle à la vigilance avant les fêtes. Aucun logement privé n’est localisé précisément sur la carte. Date de l’alerte (publication) : 14/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://station.illiwap.com/fr/public/78655/actu/appel-a-vigilance-cambriolages"},
  {"id":-648,"type":"Alerte communale","incident_date":"2026-12-14","address":"Fromelennes (08) — repère communal","latitude":50.1138,"longitude":4.8701,"description":"Cambriolages touchant la commune — Dans un avis mis à jour le 14 décembre, la mairie indique que plusieurs cambriolages touchent désormais l’ensemble de la commune, après avoir semblé concentrés dans un secteur. Elle relaie les conseils de la gendarmerie et recommande de signaler les repérages au 17. La date affichée correspond à la mise à jour de l’avis, pas aux dates individuelles des vols. Date de l’alerte (mise à jour) : 14/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.fromelennes.fr/actualites/appel-la-vigilance-cambriolages"},
  {"id":-657,"type":"Alerte communale","incident_date":"2026-12-14","address":"Saint-Fargeau (89) — repère communal","latitude":47.6481,"longitude":3.0814,"description":"Cambriolages en journée — Dans un avis mis à jour le 14 décembre, la mairie signale de nouveaux cambriolages en journée dans plusieurs rues de la commune. Elle invite les habitants à transmettre les observations utiles à la gendarmerie et à sécuriser leur logement. Le communiqué regroupe l’appel initial et ses compléments ; les dates individuelles des cambriolages ne sont pas publiées. Date de l’alerte (mise à jour) : 14/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1438618816-saint-fargeau-89170?panneau=1179765216"},
  {"id":-624,"type":"Alerte communale","incident_date":"2026-12-13","address":"Abondant (28) — repère communal","latitude":48.7983,"longitude":1.4236,"description":"Deux cambriolages — La municipalité alerte après deux cambriolages récemment signalés. Selon son avis, les auteurs auraient utilisé une échelle pour accéder à des fenêtres à l’étage. Elle demande de sécuriser aussi ces fenêtres, de ranger les échelles et de prévenir la gendarmerie au 17 en cas de comportement suspect. Date de l’alerte (publication) : 13/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1174036065-abondant-28410?panneau=1222931484"},
  {"id":-643,"type":"Alerte communale","incident_date":"2026-12-13","address":"Autheuil-Authouillet (27) — repère communal","latitude":49.1022,"longitude":1.2938,"description":"Cambriolages dans le secteur de Gaillon — La commune relaie une alerte de la gendarmerie sur une hausse des cambriolages dans la vallée de l’Eure, notamment à Fontaine-Bellenger et Villers-sur-le-Roule. Elle recommande de signaler les présences suspectes au 17 ou à la brigade de Gaillon. Le repère indique la commune émettrice du relais et non l’adresse de chacun des faits. Date de l’alerte (publication) : 13/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1150229311-autheuil-authouillet-27490?panneau=2106152550"},
  {"id":-627,"type":"Alerte communale","incident_date":"2026-12-12","address":"Saint-Étienne-du-Bois (85) — repère communal","latitude":46.8398,"longitude":-1.5882,"description":"Cambriolages dans le secteur — La mairie relaie une information de la gendarmerie sur une recrudescence des cambriolages dans le secteur. Elle demande aux habitants une vigilance particulière en cette fin d’année. L’avis ne publie ni nombre de faits ni adresses individuelles et ne permet pas de les attribuer tous à la commune. Date de l’alerte (publication) : 12/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.stetiennedubois85.fr/actualites/appel-a-la-vigilance/"},
  {"id":-629,"type":"Alerte communale","incident_date":"2026-12-11","address":"Étais-la-Sauvin (89) — repère communal","latitude":47.5094,"longitude":3.3494,"description":"Faux mandat municipal pour du photovoltaïque — La mairie met en garde contre une entreprise démarchant les habitants pour des panneaux photovoltaïques en se présentant sous couvert de la municipalité. Elle dément être impliquée dans cette démarche et demande de ne pas y donner suite. La fiche représente l’avis officiel, sans désigner une entreprise non nommée dans le texte. Date de l’alerte (publication) : 11/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1972190049-etais-la-sauvin-89480?panneau=992843852"},
  {"id":-637,"type":"Alerte communale","incident_date":"2026-12-10","address":"Guimps (16) — repère communal","latitude":45.468,"longitude":-0.2568,"description":"Vols de décorations et de plantations — La municipalité alerte après des vols récents de décorations de Noël extérieures et de plantations dans le bourg. Elle appelle les habitants à la vigilance, à fermer les accès et à signaler les comportements suspects. Bien que l’avis porte un titre relatif aux cambriolages, le texte décrit des vols extérieurs et ne confirme pas d’effraction dans un logement. Date de l’alerte (publication) : 10/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/232935834-guimps-16300?panneau=130588427"},
  {"id":-639,"type":"Alerte communale","incident_date":"2026-12-10","address":"Langeac (43) — repère communal","latitude":45.0759,"longitude":3.4775,"description":"Faux contrôle de la fibre — La mairie alerte sur des individus se présentant chez les habitants pour contrôler la fibre en affirmant être mandatés par la municipalité. Elle dément tout mandat de démarchage à domicile et recommande de refuser l’entrée, de ne pas donner suite et de contacter la gendarmerie si nécessaire. Date de l’alerte (publication) : 10/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://station.illiwap.com/fr/public/43112/actu/demarchages-frauduleux-2"},
  {"id":-663,"type":"Alerte communale","incident_date":"2026-12-10","address":"Savières (10) — repère communal","latitude":48.4072,"longitude":3.9345,"description":"Démarchage suspect pour des alarmes — La mairie met en garde contre des personnes proposant des alarmes et affirmant installer des caméras chez des voisins sans demande connue. Elle précise ne pas être associée à ces démarches et conseille de vérifier les identités, de ne rien signer dans l’urgence et de joindre le 17 en cas de comportement suspect. Le 10 décembre est la mise à jour affichée de l’avis. Date de l’alerte (mise à jour) : 10/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1537208181-savieres-10600?panneau=714844599"},
  {"id":-646,"type":"Alerte communale","incident_date":"2026-12-09","address":"Danjoutin (90) — repère communal","latitude":47.6187,"longitude":6.8647,"description":"Cambriolages dans l’agglomération — La mairie relaie une information de la police nationale sur une hausse des cambriolages, notamment dans les zones pavillonnaires de l’agglomération. Le communiqué évoque des patrouilles renforcées et de récentes interpellations. Il demande aux habitants de sécuriser leur domicile et de signaler les comportements suspects au 17. Date de l’alerte (publication) : 09/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.mairiedanjoutin.fr/2026/12/09/cambriolages-restons-vigilants-a-danjoutin/"},
  {"id":-635,"type":"Alerte communale","incident_date":"2026-12-08","address":"Saint-Sauveur (31) — repère communal","latitude":43.749,"longitude":1.3947,"description":"Cambriolages et tentatives — La commune signale des cambriolages et tentatives en cours dans son territoire et relaie les conseils de la gendarmerie de Saint-Jory. Elle recommande de sécuriser les accès, de vérifier les démarcheurs, de ne pas annoncer les absences et de contacter le 17 ou le 112 en cas de fait suspect. Date de l’alerte (publication) : 08/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.intramuros.org/saint-sauveur/actualites/1077104"},
  {"id":-641,"type":"Alerte communale","incident_date":"2026-12-08","address":"Créon (33) — repère communal","latitude":44.7688,"longitude":-0.3444,"description":"SMS frauduleux usurpant la mairie — La mairie dément l’envoi de SMS promettant une prise en charge des frais de santé. Elle précise ne proposer aucune aide de ce type, qualifie le message d’escroquerie et recommande de ne pas ouvrir le lien. L’alerte porte sur une campagne frauduleuse, sans montant de préjudice ni victime individuelle publiés. Date de l’alerte (publication) : 08/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.mairie-creon.fr/actualites/1077496"},
  {"id":-634,"type":"Alerte communale","incident_date":"2026-12-07","address":"Niafles (53) — repère communal","latitude":47.846,"longitude":-1.0003,"description":"Faux agents pour un échange de bacs — La mairie relaie des signalements de communes du territoire concernant des personnes se prétendant agents municipaux ou du Pays de Craon pour échanger les bacs. Elle rappelle qu’un véritable agent ne demande pas d’argent ou de signature en échange de ce service et recommande de signaler les interventions suspectes. Date de l’alerte (publication) : 07/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.niafles.fr/2026/12/vigilance-arnaque/"},
  {"id":-650,"type":"Alerte communale","incident_date":"2026-12-07","address":"Apach (57) — repère communal","latitude":49.4606,"longitude":6.3878,"description":"Appel à témoins pour un véhicule endommagé — La municipalité relaie un appel à témoins pour un véhicule retrouvé endommagé devant un domicile. Les faits se seraient produits entre le 4 décembre à 21 h et le 6 décembre à 10 h ; une plainte est annoncée. Elle invite les témoins à joindre la gendarmerie. Le 7 décembre est la date de mise à jour affichée du communiqué. Date de l’alerte (mise à jour) : 07/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1812894840-apach-57480?panneau=299222558"},
  {"id":-658,"type":"Alerte communale","incident_date":"2026-12-07","address":"Saint-Fargeau (89) — repère communal","latitude":47.6481,"longitude":3.0814,"description":"Dégradations d’équipements publics — La municipalité annonce la fermeture des toilettes publiques du Boisgelin après d’importantes dégradations constatées pendant le week-end. Elle évoque des travaux de remise en état et des frais pour la commune. Le 7 décembre correspond à la mise à jour affichée du communiqué ; l’identité des auteurs et l’heure exacte des dégradations ne sont pas publiées. Date de l’alerte (mise à jour) : 07/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1438618816-saint-fargeau-89170?panneau=1904889521"},
  {"id":-659,"type":"Alerte communale","incident_date":"2026-12-07","address":"Grossœuvre (27) — repère communal","latitude":48.9381,"longitude":1.1868,"description":"Vol d’éléments sur un véhicule et appel à témoins — Un avis communal signale un véhicule endommagé et partiellement démonté dans le hameau de Cissey : vitre brisée, roues et éléments de carrosserie emportés. Il appelle les témoins à se manifester et les habitants à sécuriser leurs véhicules. Une plainte est annoncée. Le 7 décembre correspond à la mise à jour affichée de l’avis. Date de l’alerte (mise à jour) : 07/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1561587880-grossoeuvre-27220?panneau=1764455835"},
  {"id":-654,"type":"Alerte communale","incident_date":"2026-12-06","address":"Avensan (33) — repère communal","latitude":45.0033,"longitude":-0.7574,"description":"Faux gendarmes dans le secteur — La commune relaie un signalement de Saint-Aubin-de-Médoc concernant de faux gendarmes ayant fait des victimes par ruse. Elle appelle ses habitants à vérifier l’identité des visiteurs, à ne pas communiquer leurs codes bancaires et à contacter le 17 en cas de doute. Le repère indique la commune qui relaie l’alerte et ne localise pas les victimes à Avensan. Date de l’alerte (publication) : 06/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.avensan.fr/actualites/1074795"},
  {"id":-660,"type":"Alerte communale","incident_date":"2026-12-06","address":"Grossœuvre (27) — repère communal","latitude":48.9381,"longitude":1.1868,"description":"Vandalisme et appel à témoins — La municipalité dénonce une nouvelle série de dégradations : tags sur des bâtiments et un véhicule, boîtes aux lettres détériorées et pneus crevés. Elle appelle les témoins à joindre la mairie ou la gendarmerie et indique engager des démarches pour les biens communaux. Le 6 décembre est la date de mise à jour du communiqué, sans dater individuellement chaque dégradation. Date de l’alerte (mise à jour) : 06/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1561587880-grossoeuvre-27220?panneau=1764455835"},
  {"id":-632,"type":"Alerte communale","incident_date":"2026-12-04","address":"Roquettes (31) — repère communal","latitude":43.4948,"longitude":1.3745,"description":"Cambriolages dans le secteur de la Lèze — La mairie relaie une alerte de la gendarmerie de Portet-sur-Garonne après plusieurs cambriolages et tentatives signalés le 2 décembre dans le secteur de la Lèze. Elle indique que les patrouilles renforcent leur vigilance et invite à signaler les repérages au 17. Les faits ne sont pas tous localisés à Roquettes. Date de l’alerte (publication) : 04/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.roquettes.fr/alerte-vigilance-recrudescence-de-cambriolages/"},
  {"id":-653,"type":"Alerte communale","incident_date":"2026-12-04","address":"Argentan (61) — repère communal","latitude":48.7263,"longitude":-0.013,"description":"Faux agents du service des déchets — Le SITCOM Région d’Argentan renouvelle une alerte après des signalements, dans plusieurs communes du territoire, de personnes se faisant passer pour ses agents afin de vendre des calendriers. Il indique que ces calendriers sont gratuits et recommande de ne pas donner d’argent et de joindre les forces de l’ordre. Le repère d’Argentan représente le territoire émetteur ; aucun vol individuel n’y est affirmé. Date de l’alerte (publication) : 04/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.intramuros.org/coudehard/actualites/1040668"},
  {"id":-625,"type":"Alerte communale","incident_date":"2026-12-03","address":"Abondant (28) — repère communal","latitude":48.7983,"longitude":1.4236,"description":"Faux agents des déchets et de l’eau — La commune relaie un avis de l’Agglomération du Pays de Dreux : des individus demandent les bacs à déchets puis invoquent un contrôle de l’eau pour entrer dans les logements. Elle recommande de ne pas les laisser entrer, de ne pas remettre les bacs et de prévenir la gendarmerie. Il s’agit d’un relais territorial, sans victime individuelle localisée à Abondant. Date de l’alerte (publication) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1174036065-abondant-28410?panneau=1078960816"},
  {"id":-626,"type":"Alerte communale","incident_date":"2026-12-03","address":"Aunay-sous-Crécy (28) — repère communal","latitude":48.6576,"longitude":1.3054,"description":"Faux agents des déchets et de l’eau — La mairie relaie l’alerte de l’Agglomération du Pays de Dreux concernant de faux agents qui demandent les bacs à déchets puis cherchent à entrer sous prétexte d’une vérification de l’eau. Les bacs de l’agglomération sont gratuits. La commune conseille de refuser l’accès et d’alerter la gendarmerie. Ce relais ne constitue pas un nouveau cambriolage établi dans la commune. Date de l’alerte (publication) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/339366136-aunay-sous-crecy-28500?panneau=2096220561"},
  {"id":-628,"type":"Alerte communale","incident_date":"2026-12-03","address":"Marange-Silvange (57) — repère communal","latitude":49.2187,"longitude":6.106,"description":"Faux conseillers bancaires et coursiers — La ville alerte sur des escroqueries actives dans le territoire : faux conseillers bancaires, opérations présentées comme urgentes et éventuels coursiers récupérant cartes ou argent. Elle conseille de raccrocher et de joindre directement sa banque ; si un coursier doit venir, elle invite à appeler le 17. Date de l’alerte (publication) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1568444404-marange-silvange-57535?panneau=71417256"},
  {"id":-631,"type":"Alerte communale","incident_date":"2026-12-03","address":"Vignoc (35) — repère communal","latitude":48.2589,"longitude":-1.7644,"description":"Recrudescence de cambriolages — La mairie signale une recrudescence de cambriolages dans la commune et appelle les habitants à la vigilance. Elle recommande de contacter la gendarmerie en cas de doute. Le communiqué ne précise pas les dates, les lieux individuels ni le nombre de cambriolages. Date de l’alerte (publication) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://vignoc.fr/cambriolage/"},
  {"id":-642,"type":"Alerte communale","incident_date":"2026-12-03","address":"Sacquenville (27) — repère communal","latitude":49.0817,"longitude":1.0727,"description":"Cambriolages dans les communes voisines — Le maire relaie une série de cambriolages dans les communes environnantes et demande aux habitants de rester vigilants, y compris pendant de courtes absences. Il invite à communiquer les comportements suspects à la gendarmerie. La fiche représente la commune qui diffuse l’avis et n’attribue pas les cambriolages voisins à Sacquenville. Date de l’alerte (publication) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/719577579-sacquenville-27930?panneau=2077921436"},
  {"id":-661,"type":"Alerte communale","incident_date":"2026-12-03","address":"Grossœuvre (27) — repère communal","latitude":48.9381,"longitude":1.1868,"description":"Boîtes aux lettres forcées — Un avis communal signale plusieurs blocs de boîtes aux lettres forcés dans le secteur et recommande de privilégier temporairement des livraisons en relais ou en consigne. Il ne confirme pas de vol de colis ni de courrier. Le 3 décembre correspond à la mise à jour affichée de l’avis ; les adresses privées ne sont pas reproduites. Date de l’alerte (mise à jour) : 03/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1561587880-grossoeuvre-27220?panneau=1764455835"},
  {"id":-622,"type":"Alerte communale","incident_date":"2026-12-02","address":"Essert (90) — repère communal","latitude":47.6382,"longitude":6.8127,"description":"Recrudescence de cambriolages — La mairie signale plusieurs cambriolages par semaine sur la commune et appelle à une vigilance renforcée. Elle recommande de verrouiller les accès, de ranger les outils facilitant une intrusion, de ne pas annoncer ses absences et de composer le 17 ou le 112 en cas d’intrusion ou de comportement suspect. Date de l’alerte (publication) : 02/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://station.illiwap.com/fr/public/90039/actu/alerte-vigilance-cambriolages-et-vols-de-vehicules-2-1"},
  {"id":-633,"type":"Alerte communale","incident_date":"2026-12-02","address":"Cessy (01) — repère communal","latitude":46.3157,"longitude":6.082,"description":"Repérages et démarchages suspects — La municipalité fait état de plusieurs signalements récents de repérages et de démarchages suspects sur son territoire. Elle conseille de vérifier l’identité des visiteurs, de prévenir la police municipale ou la gendarmerie et de transmettre les observations aux référents de quartier. L’avis ne confirme pas de cambriolage individuel. Date de l’alerte (publication) : 02/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://www.intramuros.org/cessy/actualites/1071009"},
  {"id":-644,"type":"Alerte communale","incident_date":"2026-12-02","address":"Richelieu (37) — repère communal","latitude":47.0144,"longitude":0.3139,"description":"Cambriolages dans le Richelais — La commune diffuse une alerte sur des cambriolages ou tentatives d’intrusion récemment signalés dans le Richelais. Elle demande de sécuriser les accès et de contacter le 17 en cas d’urgence ou de comportement suspect. L’avis est daté du 2 décembre et affiche une modification le 17 ; une seule fiche est conservée. Date de l’alerte (publication) : 02/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1293959767-richelieu-37120?panneau=1428096210"},
  {"id":-649,"type":"Alerte communale","incident_date":"2026-12-02","address":"Apach (57) — repère communal","latitude":49.4606,"longitude":6.3878,"description":"Cambriolages et démarchages suspects — Dans un avis affichant une mise à jour le 2 décembre, la municipalité alerte sur des démarchages à domicile et sur plusieurs cambriolages récents dans le village. Elle recommande de ne pas laisser entrer d’inconnu, de protéger les informations sur ses absences et d’appeler le 17 en cas de comportement suspect. L’avis ne permet pas d’assimiler tout démarchage à une infraction. Date de l’alerte (mise à jour) : 02/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1812894840-apach-57480?panneau=299222558"},
  {"id":-655,"type":"Alerte communale","incident_date":"2026-12-02","address":"Saint-Geoire-en-Valdaine (38) — repère communal","latitude":45.4628,"longitude":5.6335,"description":"Recrudescence de cambriolages — La commune alerte sur une recrudescence de cambriolages et demande de sécuriser les accès, de ne pas laisser d’objets de valeur visibles et de signaler les comportements suspects à la gendarmerie, au 17 ou au 112. Le communiqué ne précise pas le nombre de faits ni leurs adresses individuelles. Date de l’alerte (publication) : 02/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/575855647-saint-geoire-en-valdaine-38620?panneau=165256601"},
  {"id":-630,"type":"Alerte communale","incident_date":"2026-12-01","address":"Vany (57) — repère communal","latitude":49.153,"longitude":6.2404,"description":"Vols par faux coursiers — La commune relaie un communiqué de la gendarmerie d’Ennery signalant une hausse des vols par faux coursiers dans le secteur. Un faux conseiller bancaire invoque une fraude puis fait récupérer la carte au domicile. L’avis recommande de ne remettre ni carte ni code, de joindre sa banque et d’appeler le 17 en cas de présence suspecte. Date de l’alerte (publication) : 01/12/2026. Repère communal approximatif de la collectivité qui diffuse l’avis.","source_url":"https://app.panneaupocket.com/ville/1597299101-vany-57070?panneau=21672689"},
  {"id":-612,"type":"Agression physique","incident_date":"2026-12-20","address":"Muret (31) — repère communal","latitude":43.4407,"longitude":1.2987,"description":"Le 20 décembre au matin, une femme a été blessée à la main avec une arme blanche dans le cadre d’un conflit familial. La Dépêche rapporte, d’après le Sdis 31, une prise en charge par les secours puis une hospitalisation en urgence relative. Les circonstances précises restent à déterminer. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/21/le-conflit-familial-degenere-une-femme-de-40-ans-blessee-a-larme-blanche-au-sud-de-toulouse-13713998.php"},
  {"id":-613,"type":"Agression physique","incident_date":"2026-12-19","incident_time":"23:30","address":"Fort-de-France (972) — repère communal","latitude":14.6492,"longitude":-61.0686,"description":"Le 19 décembre vers 23 h 30, un homme a été blessé par balles alors qu’il se trouvait chez lui à Dillon. RCI rapporte une hospitalisation, sans pronostic vital engagé, et l’ouverture d’une enquête de police. Ce fait est distinct de l’homicide commis plus tôt à Bon Air. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Un-mort-et-un-blesse-par-balles-nouvelle-nuit-de-violences-Fort-de-France-avant"},
  {"id":-614,"type":"Homicide","incident_date":"2026-12-21","address":"Bordeaux (33) — repère communal","latitude":44.8624,"longitude":-0.5848,"description":"Le 21 décembre après 23 h, un homme est mort après avoir été poignardé dans le quartier Caudéran. Le Parisien rapporte le lendemain la garde à vue de son ancienne compagne, soupçonnée d’avoir porté le coup, et l’ouverture d’une enquête par le parquet de Bordeaux. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/deja-mise-en-cause-pour-des-violences-cet-ete-une-trentenaire-soupconnee-davoir-poignarde-mortellement-son-ancien-compagnon-a-bordeaux-22-12-2026-4BFYU5BM7BFNFM2XZHQW6C4ILU.php"},
  {"id":-615,"type":"Cambriolage","incident_date":"2026-12-21","address":"Eauze (32) — repère communal","latitude":43.8614,"longitude":0.1057,"description":"Le 21 décembre, une maison a été cambriolée et des bijoux dérobés. La Dépêche rapporte une intervention des gendarmes et un préjudice estimé à 300 euros, selon la gendarmerie. Les investigations se poursuivent pour identifier les auteurs. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/22/a-quelques-jours-du-reveillon-des-cambrioleurs-derobent-les-cadeaux-de-noel-dune-famille-et-des-bijoux-dans-une-autre-maison-du-gers-13715583.php"},
  {"id":-616,"type":"Cambriolage","incident_date":"2026-12-21","address":"Caillavet (32) — repère communal","latitude":43.7071,"longitude":0.3435,"description":"Le 21 décembre, des cadeaux de Noël ont été dérobés lors du cambriolage d’une habitation. La Dépêche rapporte l’intervention des gendarmes de Vic-Fezensac et des investigations en cours. Aucun lien n’est établi avec le cambriolage signalé le même jour à Eauze. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/22/a-quelques-jours-du-reveillon-des-cambrioleurs-derobent-les-cadeaux-de-noel-dune-famille-et-des-bijoux-dans-une-autre-maison-du-gers-13715583.php"},
  {"id":-579,"type":"Agression physique","incident_date":"2026-12-19","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Dans la nuit du 18 au 19 décembre, une personne a été blessée à l’arme blanche rue de la République. Sud Ouest rapporte que des employés d’un bar lui ont porté secours.","source_url":"https://www.sudouest.fr/dordogne/perigueux/la-plaie-saignait-beaucoup-c-etait-tres-impressionnant-un-homme-poignarde-en-pleine-rue-en-dordogne-des-serveurs-de-bar-lui-portent-secours-31980629.php"},
  {"id":-580,"type":"Alerte communale","incident_date":"2026-12-17","address":"Ribagnac, Dordogne (24) — repère communal","latitude":44.7564,"longitude":0.4841,"description":"Le 17 décembre, une alerte communale a signalé plusieurs cambriolages récents à Ribagnac. La publication ne précise ni les dates de chaque fait ni le nombre exact. Une seule fiche représente l’alerte.","source_url":"https://app.panneaupocket.com/ville/1724064119-ribagnac-24240?panneau=856348243"},
  {"id":-581,"type":"Vol simple","incident_date":"2026-12-15","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 15 décembre, une personne âgée a été victime d’un vol de bijoux par ruse en centre-ville, selon ICI Périgord.","source_url":"https://www.ici.fr/nouvelle-aquitaine/dordogne-24/perigueux/une-femme-de-89-ans-se-fait-voler-ses-bijoux-chez-elle-a-perigueux-en-pensant-ouvrir-a-un-livreur-8172104"},
  {"id":-582,"type":"Trafic de stupéfiants","incident_date":"2026-12-14","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 14 décembre, quatre personnes ont été interpellées dans le quartier de la gare dans une enquête sur un trafic de cocaïne présumé. Sud Ouest cite la confirmation du parquet et une saisie de stupéfiants.","source_url":"https://www.sudouest.fr/dordogne/perigueux/quatre-individus-suspectes-de-tenir-un-point-de-deal-de-cocaine-en-dordogne-interpelles-pour-la-police-31920842.php"},
  {"id":-583,"type":"Trafic de stupéfiants","incident_date":"2026-12-09","address":"Sarlat-la-Canéda, Dordogne (24) — repère communal","latitude":44.906,"longitude":1.1994,"description":"Le 9 décembre, un contrôle des gendarmes a débouché sur une affaire de revente de cocaïne dans le secteur de Sarlat. Sud Ouest rapporte qu’une personne a été condamnée le 11 décembre.","source_url":"https://www.sudouest.fr/dordogne/sarlat-la-caneda/aussitot-arrive-aussitot-condamne-quatre-mois-avec-sursis-pour-ce-dealer-d-un-jour-en-perigord-noir-31883850.php"},
  {"id":-584,"type":"Trafic de stupéfiants","incident_date":"2026-12-08","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Le 8 décembre au soir, des policiers ont interpellé une personne dans le cadre d’une vente présumée de cannabis. Sud Ouest, citant la police nationale, indique que l’intéressé a reconnu des faits de revente et doit comparaître en janvier.","source_url":"https://www.sudouest.fr/dordogne/bergerac/interpelle-pour-trafic-de-drogue-a-bergerac-un-mineur-sera-convoque-devant-la-justice-en-janvier-31883312.php"},
  {"id":-585,"type":"Trafic de stupéfiants","incident_date":"2026-12-04","address":"Pays de Belvès / secteur de Saint-Cyprien, Dordogne (24) — repère communal approximatif","latitude":44.7492,"longitude":1.005,"description":"Le 4 décembre, le parquet de Bergerac a déféré une personne soupçonnée de revente de stupéfiants depuis septembre, notamment autour de Saint-Cyprien et de Belvès. Sud Ouest rapporte son placement en détention provisoire. Repère communal de Pays de Belvès.","source_url":"https://www.sudouest.fr/dordogne/pays-de-belves/a-bergerac-un-homme-de-20-ans-en-detention-provisoire-pour-trafic-de-cocaine-cannabis-et-mdma-31788700.php"},
  {"id":-586,"type":"Vol simple","incident_date":"2026-11-21","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Entre le 5 et le 21 novembre, la police a enquêté sur un vol dans un véhicule suivi d’un usage frauduleux de carte bancaire et deux vols dans des habitations. Une condamnation est rapportée. Une seule fiche regroupe la série, datée de la fin de la période documentée.","source_url":"https://cambriolages.org/actualites/un-quadragenaire-du-faouet-condamne-pour-une-trentaine-de-vols-a-la-roulotte-six-suspects-interpelles-a-perigueux/"},
  {"id":-587,"type":"Incendie volontaire","incident_date":"2026-11-20","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 20 novembre, un incendie s’est déclaré dans un parking de la rue du Président-Wilson. Sud Ouest rapporte que la piste d’un départ de feu volontaire était privilégiée à la date de publication.","source_url":"https://www.sudouest.fr/dordogne/perigueux/dordogne-un-feu-se-declare-dans-la-cage-d-escalier-d-un-parking-la-piste-de-l-incendie-volontaire-privilegiee-31671950.php"},
  {"id":-588,"type":"Trafic de stupéfiants","incident_date":"2026-11-18","address":"Coulounieix-Chamiers, Dordogne (24) — repère communal","latitude":45.1712,"longitude":0.6861,"description":"Le 18 novembre, la police a mené une opération liée à un trafic de stupéfiants présumé. Dordogne Libre rapporte plusieurs interpellations et des poursuites. Cette fiche date l’opération judiciaire.","source_url":"https://www.dordognelibre.fr/dordogne/coulounieix-chamiers/dordogne-cinq-personnes-interpellees-apres-une-intervention-du-raid-31589409.php"},
  {"id":-589,"type":"Tentative de cambriolage","incident_date":"2026-11-16","address":"Chancelade, Dordogne (24) — repère communal","latitude":45.2107,"longitude":0.6539,"description":"Dans la nuit du 15 au 16 novembre, une tentative d’effraction dans une dépendance a été signalée à Chancelade. Les faits figurent dans une affaire de vols examinée le 20 novembre à Périgueux.","source_url":"https://fr.headtopics.com/news/jugement-d-un-cambrioleur-a-perigueux-apres-agression-et-90008474"},
  {"id":-590,"type":"Vol simple","incident_date":"2026-11-15","address":"Lisle, Dordogne (24) — repère communal","latitude":45.2708,"longitude":0.5571,"description":"Le 15 novembre, deux personnes ont été surprises lors d’un vol de carburant dans une propriété. Happy Radio rapporte leur condamnation par le tribunal de Périgueux le 17 novembre.","source_url":"https://happyradio.fr/news/perigueux-deux-voleurs-de-gasoil-condamnes"},
  {"id":-591,"type":"Vol simple","incident_date":"2026-11-13","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Le 13 novembre, la mairie a annoncé que des vols de câbles avaient mis hors service l’éclairage public de la zone des Sardines. La date indiquée est celle de l’annonce municipale.","source_url":"https://www.bergerac.fr/information-vol-de-cables-electriques/"},
  {"id":-592,"type":"Vol simple","incident_date":"2026-11-12","address":"Trélissac, Dordogne (24) — repère communal","latitude":45.2114,"longitude":0.7738,"description":"Le 12 novembre, un véhicule a été dérobé dans une propriété à Trélissac. Dordogne Libre rapporte que ce vol faisait partie d’une série pour laquelle un homme a été condamné le 20 novembre.","source_url":"https://www.dordognelibre.fr/dordogne/perigueux/il-a-manque-d-ecraser-tout-le-monde-un-homme-condamne-a-deux-ans-de-prison-pour-une-serie-de-vols-31599332.php"},
  {"id":-593,"type":"Agression physique","incident_date":"2026-11-07","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 7 novembre au matin, un crachat et des insultes à caractère raciste ont été signalés sur le marché de Périgueux. ICI Périgord et Sud Ouest ont relayé le récit. Aucune plainte n’était signalée lors de la publication.","source_url":"https://faitsdivers365.fr/nouvelle-aquitaine/dordogne/page/12/"},
  {"id":-594,"type":"Agression physique","incident_date":"2026-11-06","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Dans la nuit du 5 au 6 novembre, une personne a été agressée lors d’un rendez-vous pour vendre une trottinette. Selon La Semaine des Pyrénées, deux suspects doivent répondre des faits devant la justice.","source_url":"https://www.lasemainedespyrenees.fr/dordogne-perigueux-un-rendez-vous-pour-vendre-une-trottinette-vire-a-lagression-a-trois-contre-un/"},
  {"id":-595,"type":"Trafic de stupéfiants","incident_date":"2026-11-06","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Dans la nuit du 5 au 6 novembre, une personne a été interpellée lors d’un contrôle à Périgueux. Sud Ouest rapporte une saisie de stupéfiants et indique que l’intéressé a reconnu en revendre.","source_url":"https://www.sudouest.fr/dordogne/un-revendeur-de-cocaine-et-de-cannabis-interpelle-en-pleine-livraison-en-dordogne-31500578.php"},
  {"id":-596,"type":"Cambriolage","incident_date":"2026-11-03","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Dans la nuit du 2 au 3 novembre, un pavillon a été cambriolé. La Semaine des Pyrénées rapporte l’interpellation et la condamnation d’un des mis en cause.","source_url":"https://www.lasemainedespyrenees.fr/dordogne-bergerac-surpris-en-plein-cambriolage-un-homme-condamne-a-trois-ans-de-prison/"},
  {"id":-597,"type":"Agression physique","incident_date":"2026-10-31","address":"Chancelade, Dordogne (24) — repère communal","latitude":45.2107,"longitude":0.6539,"description":"Le 31 octobre au soir, le gérant d’un bar et son fils ont été victimes d’une agression dans l’établissement, selon Dordogne Libre et Sud Ouest.","source_url":"https://www.dordognelibre.fr/grand-perigueux/un-deferlement-de-violence-le-patron-de-ce-bar-de-chancelade-et-son-fils-victimes-d-une-agression-31345767.php"},
  {"id":-598,"type":"Escroquerie","incident_date":"2026-10-31","address":"Le Bugue, Dordogne (24) — repère communal","latitude":44.9249,"longitude":0.9198,"description":"Le 31 octobre, Sud Ouest rapporte une mise en garde de la mairie après des démarchages trompeurs autour d’une commande de fioul. Plusieurs foyers auraient été contactés. La date indiquée est celle de l’alerte publique.","source_url":"https://www.sudouest.fr/dordogne/le-bugue/une-mairie-de-dordogne-met-en-garde-ses-administres-contre-une-tentative-d-escroquerie-31315886.php"},
  {"id":-599,"type":"Vol simple","incident_date":"2026-10-28","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 28 octobre, une personne âgée a été victime d’un vol de bijoux par ruse. Radio Nouvelle Aquitaine relaie le signalement de la Police nationale de Dordogne. ICI Périgord situe les faits dans le centre-ville.","source_url":"https://www.radiorna.fr/actualites-regionales/des-faux-techniciens-des-eaux-derobent-des-bijoux-la-police-appelle-a-la-vigilance/"},
  {"id":-600,"type":"Agression physique","incident_date":"2026-10-17","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 17 octobre, des policiers et des gendarmes ont été pris à partie en marge d’une manifestation. La préfecture et Ewanews rapportent qu’une personne a été condamnée pour violences aggravées dans cette affaire.","source_url":"https://ewanews.com/2026/10/revue-de-presse-octobre-2026-ewanews/"},
  {"id":-601,"type":"Agression physique","incident_date":"2026-10-15","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Le 15 octobre, cinq élèves ont été légèrement blessés lors d’une agression présumée dans un collège. LINFO.re et Franceinfo rapportent leur prise en charge sur place et l’intervention de la police.","source_url":"https://www.linfo.re/france/faits-divers/dordogne-un-collegien-soupconne-d-avoir-attaque-cinq-eleves-avec-un-objet-coupant"},
  {"id":-602,"type":"Cambriolage","incident_date":"2026-10-08","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 8 octobre, un cambriolage a été signalé dans une habitation. Le Démocrate de Bergerac, relayé par Cambriolages.org, rapporte l’interpellation d’un suspect par la brigade anticriminalité.","source_url":"https://cambriolages.org/actualites/cambriolage-en-cours-a-perigueux-interpellation-par-la-bac-nuit/"},
  {"id":-603,"type":"Agression physique","incident_date":"2026-10-05","address":"Saint-Vivien, Dordogne (24) — repère communal","latitude":44.8936,"longitude":0.1026,"description":"Le 5 octobre, un tir a visé une équipe venue pour une procédure de saisie. Sud Ouest indique qu’aucune personne n’a été blessée et qu’un homme a été placé en garde à vue.","source_url":"https://fr.headtopics.com/news/info-sud-ouest-en-dordogne-un-octogenaire-tire-vers-88482106"},
  {"id":-604,"type":"Cambriolage","incident_date":"2026-09-27","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le Carré Entreprises de La Poste, à l’angle de la rue du 4-Septembre et de la rue Gambetta, a été cambriolé pendant le week-end des 26 et 27 septembre. Happy Radio rapporte que l’accès du public a été perturbé le 28 septembre.","source_url":"https://happyradio.fr/news/perigueux-cambriolage-dun-bureau-de-la-poste"},
  {"id":-605,"type":"Vol avec violence","incident_date":"2026-09-17","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Dans la nuit du 16 au 17 septembre, des téléphones ont été dérobés lors de vols violents à Bergerac, notamment quai de la Salvette. La police a interpellé deux personnes. ICI Périgord rapporte leur condamnation le 22 septembre.","source_url":"https://fr.linkedin.com/posts/r%C3%A9gis-allegri-4061233b8_bergerac-la-bac-interpelle-en-flagrant-activity-7508734681690075136-rqFd"},
  {"id":-606,"type":"Trafic de stupéfiants","incident_date":"2026-09-14","address":"Nantheuil / Nanthiat, Dordogne (24) — repère communal approximatif","latitude":45.4237,"longitude":0.9614,"description":"Le 14 septembre, une interpellation a eu lieu après une vente de cannabis observée à la limite des communes de Nantheuil et de Nanthiat. Sud Ouest rapporte deux condamnations avec sursis dans cette affaire. Repère communal de Nantheuil.","source_url":"https://fr.headtopics.com/news/trafic-de-drogue-en-dordogne-l-arrestation-d-un-dealer-87747818"},
  {"id":-607,"type":"Dégradation","incident_date":"2026-09-11","address":"Périgueux, Dordogne (24) — repère communal","latitude":45.1939,"longitude":0.7105,"description":"Le 11 septembre au matin, des inscriptions ont été découvertes sur la mairie et sur un autre bâtiment. Le procureur a confirmé au Parisien le dépôt de plainte et l’ouverture d’une enquête pour dégradations.","source_url":"https://www.leparisien.fr/dordogne-24/dordogne-des-tags-reprochant-a-une-commune-daccueillir-des-banquets-du-canon-francais-decouverts-sur-la-mairie-et-au-domicile-du-maire-11-09-2026-CHGYOODPJJDIBKUWZB4NHCEG6A.php"},
  {"id":-608,"type":"Trafic de stupéfiants","incident_date":"2026-09-11","address":"Eymet, Dordogne (24) — repère communal","latitude":44.6762,"longitude":0.4001,"description":"Le 11 septembre, les gendarmes ont interpellé une personne à la suite d’une vente présumée de stupéfiants. Selon le parquet cité par Sud Ouest et ICI Périgord, l’intéressé devait comparaître le 17 septembre.","source_url":"https://us.headtopics.com/news/un-homme-interpelle-en-dordogne-en-possession-de-ketamine-87772802"},
  {"id":-609,"type":"Vol simple","incident_date":"2026-09-08","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Le 8 septembre, la mairie a signalé des vols de câbles qui ont interrompu l’éclairage public sur plusieurs portions du contournement ouest. Happy Radio a relayé l’alerte le lendemain. La date indiquée est celle du signalement municipal.","source_url":"https://happyradio.fr/news/des-vols-de-cables-plongent-plusieurs-secteurs-de-bergerac-dans-le-noir"},
  {"id":-610,"type":"Vol simple","incident_date":"2026-09-05","address":"Bergerac, Dordogne (24) — repère communal","latitude":44.8519,"longitude":0.4883,"description":"Tentative de vol de cuivre dans le quartier du Combal le 5 septembre. Happy Radio indique que deux personnes ont été interpellées. Une audience était annoncée pour février 2027.","source_url":"https://happyradio.fr/news/deux-hommes-interpelles-pour-un-vol-de-cuivre-a-bergerac"},
  {"id":-611,"type":"Violences conjugales","incident_date":"2026-09-05","address":"Trélissac, Dordogne (24) — repère communal","latitude":45.2114,"longitude":0.7738,"description":"Des violences au sein d’un couple ont été rapportées à Trélissac le 5 septembre. Happy Radio fait état d’une condamnation prononcée le 8 septembre par le tribunal de Périgueux.","source_url":"https://happyradio.fr/news/un-homme-condamne-a-16-mois-de-prison-pour-de-nouvelles-violences"},
  {"id":-577,"type":"Homicide","incident_date":"2026-12-19","address":"Lille (59) — repère communal","latitude":50.6311,"longitude":3.0468,"description":"Le 19 décembre au soir, des tirs à Lille-Sud ont fait deux morts et un blessé. La Dépêche rapporte le 20 décembre le décès sur place d’une victime puis celui d’une seconde à l’hôpital. Selon le parquet cité, une enquête criminelle a été ouverte pour homicide et tentatives d’homicide en bande organisée et association de malfaiteurs criminelle. Une seule fiche regroupe la fusillade ; repère communal approximatif.","source_url":"https://www.ladepeche.fr/2026/12/20/combien-de-morts-faudra-t-il-encore-deux-hommes-de-20-et-24-ans-tues-par-balles-a-lille-dans-une-fusillade-aux-abords-dun-point-de-deal-13713137.php"},
  {"id":-578,"type":"Homicide","incident_date":"2026-12-18","address":"Roubaix (59) — repère communal","latitude":50.6887,"longitude":3.1843,"description":"Le 18 décembre après 23 h, un homme a été tué par balles dans une voiture à l’arrêt et un passager grièvement blessé. Le Parisien avec l’AFP rapporte le lendemain deux interpellations suivies de gardes à vue et une enquête confiée à la police judiciaire. Le mobile n’est pas établi dans la publication. Une seule fiche regroupe les victimes ; repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/nord-59/roubaix-un-homme-de-23-ans-tue-par-balles-dans-sa-voiture-son-passager-grievement-blesse-deux-suspects-interpelles-19-12-2026-DLUNHF3FSNFCRE6XEPM2ZAK4IU.php"},
  {"id":-574,"type":"Agression physique","incident_date":"2026-12-14","address":"Fort-de-France (972) — repère communal","latitude":14.6492,"longitude":-61.0686,"description":"Le 14 décembre au soir, un adolescent a été blessé par balles à Dillon. RCI rapporte le 19 décembre que son pronostic vital n’est plus engagé et que deux suspects ont été mis en examen pour tentative d’homicide puis placés en détention provisoire. La victime a survécu ; aucun homicide consommé n’est signalé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Mineur-blesse-par-balles-Dillon-les-deux-tireurs-presumes-en-detention-Ducos"},
  {"id":-575,"type":"Agression physique","incident_date":"2026-12-19","address":"Les Abymes (971) — repère communal","latitude":16.2678,"longitude":-61.4967,"description":"Dans la nuit du 18 au 19 décembre, un jeune homme a été grièvement blessé par balle en marge d’un chanté Nwèl au Raizet. RCI rapporte des tirs confirmés par un communiqué de l’organisateur, qui a interrompu le rassemblement. La source ne précise pas la qualification judiciaire. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Un-jeune-homme-grievement-blesse-par-balle-en-marge-du-chante-Nwel-de-Kle-La-ce"},
  {"id":-576,"type":"Homicide","incident_date":"2026-12-19","address":"Fort-de-France (972) — repère communal","latitude":14.6492,"longitude":-61.0686,"description":"Le 19 décembre vers 20 h 50, un homme a été tué par balles à la cité Bon Air. RCI rapporte l’intervention des secours et de la police, ainsi que l’ouverture d’une enquête. Les circonstances et le mobile ne sont pas établis dans la publication. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Un-livreur-de-pizza-tue-par-balles-la-cite-Bon-Air-Fort-de-France"},
  {"id":-573,"type":"Cambriolage","incident_date":"2026-12-17","address":"Paris (75) — repère communal","latitude":48.8566,"longitude":2.3522,"description":"Dans la nuit du 16 au 17 décembre, des boîtes de chocolats et de gâteaux ont été dérobées dans un commerce du marché de Noël des Champs-Élysées. Ouest-France rapporte ce cambriolage le 18 décembre ; le montant exact du préjudice n’est pas établi dans les éléments accessibles. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/societe/faits-divers/info-ouest-france-des-boites-de-chocolats-et-de-gateaux-volees-sur-le-marche-de-noel-des-champs-elysees-87967c80-fad3-11f1-a606-fb5dc38b9a4b"},
  {"id":-571,"type":"Cambriolage","incident_date":"2026-12-12","address":"Donchery (08) — repère communal","latitude":49.732,"longitude":4.8886,"description":"Dans la nuit du 11 au 12 décembre, du matériel destiné à un tournoi de fléchettes a été dérobé dans un gymnase. Selon La Dépêche, l’association évalue la perte à environ 50 000 euros et prévoit de déposer plainte. Le tournoi a été annulé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/13/ils-ont-tout-pris-les-cibles-la-tireuse-a-biere-le-nutella-le-benevole-sabsente-juste-pour-boire-un-cafe-le-club-de-flechettes-se-fait-voler-50-000-13701154.php"},
  {"id":-572,"type":"Cambriolage","incident_date":"2026-12-10","address":"Ramonville-Saint-Agne (31) — repère communal","latitude":43.5438,"longitude":1.4784,"description":"Dans la nuit du 9 au 10 décembre, la salle de concert du Bikini a subi un cambriolage. La Dépêche rapporte le vol d’enceintes et d’amplificateurs, ainsi que l’intervention de techniciens en identification criminelle. L’établissement confirme une intrusion ; les enquêteurs cherchent à identifier les auteurs. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/11/apres-le-spectacle-dun-humoriste-la-salle-de-concert-du-bikini-situee-pres-de-toulouse-cambriolee-dans-la-nuit-le-prejudice-estime-a-plusieurs-13698125.php"},
  {"id":-569,"type":"Homicide","incident_date":"2026-12-12","address":"Toulouse (31) — repère communal","latitude":43.6045,"longitude":1.444,"description":"Le 12 décembre, un homme est mort sur place après avoir été atteint par plusieurs tirs près d’un immeuble. Le Parisien avec l’AFP rapporte, selon le parquet de Toulouse, une enquête pour homicide volontaire avec préméditation et en bande organisée. Le lien envisagé avec le trafic de stupéfiants reste une piste d’enquête. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/haute-garonne-31/une-demi-douzaine-dimpacts-un-homme-de-38-ans-tue-par-balles-pres-dun-point-de-deal-a-toulouse-12-12-2026-HPIXZGLG6JG6RIMKJU32J4LD4I.php"},
  {"id":-570,"type":"Cambriolage","incident_date":"2026-06-01","address":"Vieux-Habitants (971) — repère communal","latitude":16.0847,"longitude":-61.717,"description":"Le 1er juin entre 1 h et 5 h, sept commerces du bourg et du secteur de Simaho ont subi des effractions, des vols et des dégâts. RCI rapporte le 11 décembre l’identification par ADN et l’interpellation d’un suspect, appelé à comparaître en septembre 2027. D’autres personnes restent recherchées. Une seule fiche regroupe la série ; repère communal approximatif.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Un-suspect-identifie-apres-une-serie-de-cambriolages-Vieux-Habitants"},
  {"id":-567,"type":"Agression physique","incident_date":"2026-12-11","address":"Montpellier (34) — repère communal","latitude":43.61,"longitude":3.8742,"description":"Le 11 décembre vers 15 h 30, un homme a été blessé par deux tirs à sa sortie du tribunal judiciaire. Son pronostic vital n’était pas engagé lors de la publication. Le Parisien rapporte, avec des précisions de la police nationale de l’Hérault, une enquête et la recherche du tireur. Aucun mobile n’est établi. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/herault-un-homme-touche-par-balle-a-sa-sortie-du-tribunal-de-montpellier-le-suspect-en-fuite-11-12-2026-DZJDEIYZN5EMBH26M2BX4OCGLQ.php"},
  {"id":-568,"type":"Agression physique","incident_date":"2026-12-03","address":"Villiers-le-Bel (95) — repère communal","latitude":49.008,"longitude":2.4036,"description":"Le 3 décembre vers 16 h, une femme a été agressée au couteau dans un logement loué. Le Parisien rapporte, selon le parquet de Pontoise, l’interpellation d’un suspect le 7 décembre, puis sa mise en examen pour tentative de meurtre et son placement en détention provisoire le 9 décembre. Aucun homicide consommé n’est affirmé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/val-d-oise-95/un-rendez-vous-tarife-vire-a-lagression-au-couteau-dans-un-airbnb-a-villiers-le-bel-un-jeune-homme-interpelle-et-mis-en-examen-11-12-2026-NLGLJV7QLZGA3KCDJ4ZKBS2TV4.php"},
  {"id":-562,"type":"Homicide","incident_date":"2026-12-09","address":"Saint-Nazaire (44) — repère communal","latitude":47.2768,"longitude":-2.2392,"description":"Le 9 décembre vers 14 h 30, une fusillade dans le quartier de la Bouletterie a fait un mort et un blessé parmi deux adolescents. Le Parisien rapporte, d’après la procureure, une enquête pour meurtre et tentative de meurtre en bande organisée confiée au SIPJ de Nantes. L’auteur était en fuite lors de la publication. Une seule fiche regroupe la séquence. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/fusillade-a-saint-nazaire-un-adolescent-de-16-ans-tue-et-un-autre-blesse-09-12-2026-KBPCJYGHYBHBLPQW5JIHVVADR4.php"},
  {"id":-563,"type":"Vol avec violence","incident_date":"2026-12-06","address":"Muret (31) — repère communal","latitude":43.4407,"longitude":1.2987,"description":"Le 6 décembre en matinée, une personne âgée a été poussée au sol et sa sacoche dérobée. La Dépêche, relayant la gendarmerie, rapporte l’interpellation d’un suspect le lendemain et sa présentation au parquet le 8 décembre. Des effets personnels ont été retrouvés ; aucun jugement n’est affirmé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/09/agresse-et-vole-a-79-ans-le-suspect-devant-les-juges-48-heures-apres-les-faits-survenus-a-muret-pres-de-toulouse-13693836.php"},
  {"id":-564,"type":"Cambriolage","incident_date":"2026-10-17","address":"Nice (06) — repère communal","latitude":43.7032,"longitude":7.2528,"description":"Le 17 octobre, les vitrines d’un magasin de sport ont été brisées et plusieurs milliers d’articles dérobés en marge d’une manifestation. Le Parisien rapporte le 9 décembre, avec confirmation du procureur de Nice, douze gardes à vue dans cette enquête. Une seule fiche regroupe les vagues de pillage de ce commerce. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/plus-de-6-000-articles-voles-12-personnes-placees-en-garde-a-vue-pour-le-pillage-du-magasin-jd-sports-de-nice-le-17-octobre-dernier-09-12-2026-G2URPEMUIRGXBDXRQJY6YZ656M.php"},
  {"id":-565,"type":"Vol à main armée","incident_date":"2026-02-26","address":"Fort-de-France (972) — repère communal","latitude":14.6492,"longitude":-61.0686,"description":"Le 26 février, un jeune homme a été menacé avec un pistolet dans le quartier Sainte-Thérèse et son deux-roues emporté par trois individus. RCI rapporte le 9 décembre l’identification de deux suspects et leur présentation à la justice avant un jugement ultérieur. La date retenue est celle du vol. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://rci.fm/martinique/infos/Faits-divers/Deux-individus-interpelles-apres-un-braquage-Fort-de-France"},
  {"id":-566,"type":"Escroquerie","incident_date":"2026-12-09","address":"Issoire (63) — repère communal","latitude":45.5442,"longitude":3.2444,"description":"Le 9 décembre, un homme se présentant comme gendarme a obtenu la remise de lingots sous prétexte de les protéger d’une fraude, puis a pris la fuite. Le Parisien rapporte une enquête des recherches d’Issoire et de Clermont-Ferrand. Le préjudice annoncé dépasse 450 000 euros ; aucun suspect interpellé n’est annoncé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/un-escroc-se-fait-passer-pour-un-faux-gendarme-et-recupere-des-lingots-dor-un-homme-de-73-ans-depouille-de-plus-de-450-000-euros-a-issoire-10-12-2026-FOIYCQTNWJE6HDZ2RX2A2YPWFQ.php"},
  {"id":-558,"type":"Homicide","incident_date":"2026-12-07","address":"Évreux (27) — repère communal","latitude":49.018,"longitude":1.1406,"description":"Le 7 décembre vers 18 h, les secours ont constaté le décès d’une femme à son domicile. Le Parisien avec l’AFP rapporte, d’après le parquet d’Évreux, la garde à vue de son compagnon soupçonné de l’avoir étranglée. Les premières constatations et la procédure restent à préciser ; aucune condamnation n’est affirmée. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/eure-27/il-criait-quil-avait-fait-une-connerie-un-homme-de-31-ans-en-garde-a-vue-pour-le-meurtre-de-sa-compagne-a-evreux-08-12-2026-E4S5Z3NQRZFBDPBSIRETK7UC5Y.php"},
  {"id":-559,"type":"Dégradation","incident_date":"2026-12-05","address":"Brest (29) — repère communal","latitude":48.4085,"longitude":-4.4996,"description":"Le 5 décembre après-midi, trois tirs ont touché la porte d’un logement dans le quartier du Guelmeur, selon Le Parisien citant Ouest-France. L’occupante est indemne et un suspect était recherché lors de la publication du 8 décembre. La fiche recense les dommages constatés, sans affirmer une tentative d’homicide. Repère communal approximatif, sans adresse privée.","source_url":"https://www.leparisien.fr/finistere-29/coups-de-feu-contre-la-porte-du-domicile-de-son-ex-compagne-le-suspect-en-cavale-08-12-2026-DFYTYMIPURGHRIARI7DYOES7JY.php"},
  {"id":-560,"type":"Agression physique","incident_date":"2026-12-06","address":"Bras-Panon (974) — repère communal","latitude":-21.0316,"longitude":55.6265,"description":"Le 6 décembre après-midi, un sapeur-pompier a été agressé pendant une intervention. Zinfos974 rapporte des coups présumés et annonce une comparution immédiate du suspect le 9 décembre à Saint-Denis. Aucun jugement ni bilan médical n’est affirmé par cette fiche. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.zinfos974.com/bras-panon-un-pompier-agresse-lors-dune-intervention/"},
  {"id":-561,"type":"Agression sexuelle","incident_date":"2026-12-07","address":"Le Tampon (974) — repère communal","latitude":-21.225,"longitude":55.5701,"description":"Le 7 décembre en matinée, une lycéenne a signalé une agression sexuelle qui aurait eu lieu peu auparavant dans son établissement. Zinfos974 rapporte l’ouverture d’une enquête de gendarmerie et une prise en charge au CHU. Les faits restent soumis aux investigations ; la mesure conservatoire visant l’élève mis en cause ne constitue pas une condamnation. Repère communal approximatif.","source_url":"https://www.zinfos974.com/une-lyceenne-denonce-une-agression-sexuelle-dans-les-toilettes-de-boisjoly-potier-au-tampon/"},
  {"id":-556,"type":"Homicide","incident_date":"2026-12-06","address":"Nîmes (30) — repère communal","latitude":43.8322,"longitude":4.3429,"description":"Le 6 décembre vers 1 h, un homme est mort après avoir été frappé au thorax avec un couteau dans le centre-ville. Le Parisien rapporte, d’après le parquet de Nîmes, la mise en examen et le placement en détention provisoire de deux suspects le 7 décembre, pour meurtre et complicité. Les circonstances de l’altercation restent à établir. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/ce-que-lon-sait-de-la-mort-de-valentin-22-ans-tue-au-couteau-dans-le-centre-de-nimes-07-12-2026-D4AXJ3LPSZB3PMRA7L363TFITU.php"},
  {"id":-557,"type":"Agression physique","incident_date":"2026-12-07","address":"Paris (75) — repère communal","latitude":48.8566,"longitude":2.3522,"description":"Le 7 décembre, un homme a reçu une gifle dans l’enceinte du tribunal de Paris avant une audience. Le Parisien avec l’AFP rapporte l’interpellation et le placement en garde à vue de l’auteur présumé. Aucune condamnation pour ces violences n’est annoncée dans la source. Repère communal approximatif, distinct de la position du tribunal.","source_url":"https://www.leparisien.fr/faits-divers/vincent-bollore-gifle-dans-lenceinte-du-tribunal-de-paris-juste-avant-son-proces-pour-corruption-07-12-2026-OS7FLT7ADBEYHAZJPMCHFR76QE.php"},
  {"id":-551,"type":"Homicide","incident_date":"2026-12-04","address":"Le Relecq-Kerhuon (29) — repère communal","latitude":48.4032,"longitude":-4.4014,"description":"Le 4 décembre au soir, un homme a été retrouvé mort avec une flèche dans le thorax. Le parquet de Brest a confirmé au Parisien une enquête en flagrance pour homicide volontaire confiée à la brigade de recherches de Brest. Une autopsie était annoncée pour préciser les circonstances. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/finistere-29/une-mort-tres-violente-un-homme-recoit-une-fleche-dans-le-thorax-dans-le-finistere-une-enquete-ouverte-06-12-2026-EMKIZRR36RHPXB4WTOKYHXPVN4.php"},
  {"id":-552,"type":"Menaces","incident_date":"2026-12-06","address":"Paris (75) — repère communal","latitude":48.8566,"longitude":2.3522,"description":"Le 6 décembre peu avant 3 h, des passants ont signalé des menaces au couteau dans le 17e arrondissement. Un homme a été interpellé et placé en garde à vue ; un revolver à grenailles chargé a également été retrouvé sur lui. Le parquet de Paris a confirmé au Parisien une enquête pour menace de mort. Aucun blessé n’est rapporté. Repère communal approximatif, distinct du lieu précis.","source_url":"https://www.leparisien.fr/faits-divers/paris-les-policiers-interpellent-un-homme-arme-qui-menacait-les-passants-dans-le-xviie-arrondissement-06-12-2026-T6NXXLOUJFFVHH3L2JMOVL3ESA.php"},
  {"id":-553,"type":"Agression physique","incident_date":"2026-12-05","address":"Colomiers (31) — repère communal","latitude":43.6116,"longitude":1.3245,"description":"Le 5 décembre à 23 h 20, un policier a été blessé par trois coups de couteau lors d’une intervention pour une intrusion par effraction. Le procureur de Toulouse a annoncé le 7 décembre l’ouverture d’une information judiciaire notamment pour tentative de meurtre sur personne dépositaire de l’autorité publique. Les mises en examen et demandes de détention étaient alors annoncées, sans décision confirmée par cet article. Repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/07/un-policier-blesse-par-trois-coups-de-couteau-le-parquet-de-toulouse-ouvre-une-instruction-pour-tentative-de-meurtre-13690452.php"},
  {"id":-554,"type":"Vol à main armée","incident_date":"2026-12-04","address":"Les Abymes (971) — repère communal","latitude":16.2678,"longitude":-61.4967,"description":"Le 4 décembre vers 20 h 15, quatre individus armés et masqués ont emporté le contenu de la caisse d’une pizzeria du secteur Grand-Camp. RCI rapporte une enquête de police, sans tir ni blessé lors du braquage. Cette fiche concerne uniquement ce restaurant et reste distincte du vol du 10 octobre déjà recensé. Repère communal approximatif, sans localisation précise du commerce.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Agglomeration-pointoise-deux-restaurants-braques-et-un-homme-blesse-par-balle"},
  {"id":-555,"type":"Agression physique","incident_date":"2026-12-04","address":"Pointe-à-Pitre (971) — repère communal","latitude":16.2351,"longitude":-61.5379,"description":"Le 4 décembre peu avant minuit, un homme blessé par balle s’est présenté aux urgences. Selon RCI, il aurait été visé dans son véhicule dans le quartier Lafond. Le mobile évoqué reste préliminaire et les circonstances à établir. Son pronostic vital n’était pas engagé lors de la publication. Fait distinct des braquages de restaurants de la même soirée ; repère communal approximatif.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Agglomeration-pointoise-deux-restaurants-braques-et-un-homme-blesse-par-balle"},
  {"id":-549,"type":"Trafic de stupéfiants","incident_date":"2026-11-30","address":"Le Port (974) — repère communal","latitude":-20.9459,"longitude":55.3038,"description":"Le 30 novembre, une opération dans le quartier Rico Carpaye a conduit à douze interpellations après plusieurs mois d’enquête sur un trafic présumé. Imaz Press rapporte la saisie de cocaïne, de résine de cannabis et d’argent, puis huit présentations à la justice. La date retenue est celle de l’opération, et non le début du trafic. Repère communal approximatif, sans adresse privée.","source_url":"https://imazpress.com/faits-divers/point-de-deal-le-port"},
  {"id":-550,"type":"Trafic de stupéfiants","incident_date":"2026-11-30","address":"Toulouse (31) — repère communal","latitude":43.6045,"longitude":1.444,"description":"Le 30 novembre, une transaction de cannabis constatée par les policiers a déclenché des interpellations autour du point de vente dit Font Vert. Quatorze personnes ont été arrêtées jusqu’au 2 décembre. La Dépêche rapporte des saisies de stupéfiants et le renvoi de quatre prévenus à une audience en 2027 ; le gérant présumé conteste son rôle. Une seule fiche regroupe l’opération. Repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/04/entre-10-000-et-15-000-euros-de-recettes-par-jour-le-point-de-deal-de-font-vert-demantele-a-toulouse-14-arrestations-dont-le-boss-13686366.php"},
  {"id":-546,"type":"Agression physique","incident_date":"2026-12-02","address":"Clichy (92) — repère communal","latitude":48.9041,"longitude":2.3041,"description":"Le 2 décembre au soir, une élue a été agressée devant son domicile et hospitalisée. Le Parisien rapporte l’interpellation d’un suspect et sa présentation au parquet de Nanterre le 4 décembre. Le mobile et les suites judiciaires restent à établir ; aucun lien politique n’est affirmé. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.leparisien.fr/hauts-de-seine-92/clichy-julie-martinez-lelue-socialiste-qui-a-revele-laffaire-des-fausses-procurations-agressee-devant-chez-elle-04-12-2026-HCBCRXIW4NGNJOVZX2QBNFWW3E.php"},
  {"id":-547,"type":"Vol avec violence","incident_date":"2026-11-28","address":"Caraman (31) — repère communal","latitude":43.5324,"longitude":1.7487,"description":"Le 28 novembre vers 21 h 10, un commerçant a été menacé avec une clé démonte-roue puis frappé dans sa pizzeria. Une centaine d’euros a été emportée et la victime transportée à l’hôpital, selon le témoignage recueilli par La Dépêche le 4 décembre. La source ne précise pas les suites de l’enquête. Repère communal approximatif, sans localisation précise du commerce.","source_url":"https://www.ladepeche.fr/2026/12/04/temoignage-il-a-demande-la-caisse-et-a-aussitot-tente-de-magresser-frappe-pour-100-euros-un-pizzaiolo-traumatise-apres-une-violente-agression-pres-de-13686367.php"},
  {"id":-548,"type":"Vol à main armée","incident_date":"2026-10-10","address":"Les Abymes (971) — repère communal","latitude":16.2678,"longitude":-61.4967,"description":"Le 10 octobre, les bijoux d’une quinzaine de convives ont été dérobés sous la contrainte lors d’un anniversaire. La gendarmerie précise le 3 décembre que quatre suspects ont été interpellés pendant leur fuite et que deux militaires ont été blessés par des tirs. Des mises en examen et détentions provisoires sont rapportées. Une seule fiche regroupe cette séquence, sans homicide consommé affirmé. Repère communal approximatif, sans adresse privée.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/guadeloupe-10-individus-membres-d-une-organisation-criminelle-auteurs-de-vols-avec-arme-et-de-tirs-sur-l-antenne-du-groupe-d-intervention-de-la"},
  {"id":-543,"type":"Cambriolage","incident_date":"2026-12-02","address":"Rieumes (31) — repère communal","latitude":43.413,"longitude":1.1104,"description":"Le 2 décembre au soir, trois intrus ont ligoté et violenté un couple dans son habitation avant d’emporter des bijoux. Un homme blessé a été hospitalisé. La Dépêche rapporte des investigations confiées aux recherches de Muret et à la section de recherches. La nature réelle ou factice de l’arme exhibée reste à établir. Fait distinct du cambriolage du supermarché du 29 novembre ; repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/12/03/pres-de-toulouse-un-couple-ligote-et-violente-a-son-domicile-par-trois-cambrioleurs-armes-ils-repartent-avec-des-bijoux-13684348.php"},
  {"id":-544,"type":"Agression physique","incident_date":"2026-12-02","address":"Pierrerue (04) — repère communal","latitude":43.9645,"longitude":5.8394,"description":"Le 2 décembre au matin, un couple a été agressé à son domicile. Un homme, frappé notamment au visage, a été pris en charge par les secours. Alpes 1 rapporte l’intervention de la gendarmerie et de techniciens en identification criminelle. Les circonstances restent à éclaircir ; aucun vol consommé n’est affirmé. Repère communal approximatif, sans adresse privée.","source_url":"https://alpesdusud.alpes1.com/news/alpes-de-haute-provence/113608/pierrerue-un-couple-agresse-a-son-domicile-les-gendarmes-enquetent"},
  {"id":-545,"type":"Menaces","incident_date":"2026-12-02","address":"Castres (81) — repère communal","latitude":43.6132,"longitude":2.2448,"description":"Le 2 décembre, deux adolescentes ont signalé une poursuite avec un couteau au marché de Noël, après une agression sexuelle alléguée du 28 novembre. La Dépêche rapporte le 11 décembre une relaxe pour violences avec arme et une condamnation à deux ans ferme pour les autres faits, avec maintien en détention. La défense annonce un appel. Les accusations initiales ne sont donc pas toutes retenues. Une seule fiche conserve le suivi de ce dossier ; repère communal approximatif.","source_url":"https://www.ladepeche.fr/2026/12/11/deux-adolescentes-apeurees-sur-le-marche-de-noel-de-castres-derriere-leur-appel-a-laide-une-affaire-dagression-sexuelle-et-de-menace-au-couteau-13692580.php"},
  {"id":-541,"type":"Cambriolage","incident_date":"2026-11-30","address":"Castelginest (31) — repère communal","latitude":43.698,"longitude":1.4349,"description":"Le 30 novembre au matin, un restaurant a subi une intrusion par effraction et le vol de son système de caisse automatique. La Dépêche rapporte l’ouverture d’une enquête de gendarmerie. Le contenu de la caisse et le préjudice définitif restaient à déterminer lors de la publication du 1er décembre. L’identité et l’âge des auteurs ne sont pas établis. Repère communal approximatif, établissement non localisé précisément.","source_url":"https://www.ladepeche.fr/2026/12/01/sur-le-chemin-de-lecole-ils-auraient-force-lentree-dun-restaurant-un-etrange-cambriolage-pres-de-toulouse-13680405.php"},
  {"id":-542,"type":"Cambriolage","incident_date":"2026-11-29","address":"Rieumes (31) — repère communal","latitude":43.413,"longitude":1.1104,"description":"Dans la nuit du 28 au 29 novembre vers 4 h, le supermarché Aldi a été cambriolé après un accès forcé. Un coffre-fort et de l’argent auraient été emportés ; le préjudice définitif restait à établir. La Dépêche rapporte une enquête confiée à la brigade de recherches de Muret, sans interpellation annoncée au 1er décembre. Repère communal approximatif, et non position exacte du magasin.","source_url":"https://www.ladepeche.fr/2026/12/01/un-supermarche-aldi-cambriole-en-pleine-nuit-pres-de-toulouse-plusieurs-milliers-deuros-derobes-13679190.php"},
  {"id":-539,"type":"Agression physique","incident_date":"2026-11-28","address":"Coignières (78) — repère communal","latitude":48.7506,"longitude":1.9178,"description":"Le 28 novembre peu avant 20 h, un agent de sécurité a été agressé avec un couteau dans un magasin du Forum de Coignières. L’homme mis en cause aurait auparavant tenté de voler une trottinette. Le parquet de Versailles a confirmé le 30 novembre une garde à vue pour violences avec arme. Le vol reste présenté comme une tentative. Repère communal approximatif, distinct de l’intrusion domiciliaire du 26 novembre.","source_url":"https://www.leparisien.fr/yvelines-78/forum-de-coignieres-un-homme-tente-de-voler-une-trottinette-il-revient-pour-agresser-le-vigile-au-couteau-30-11-2026-FHKDXYKMNJCRDK53CQVVOFHUIE.php"},
  {"id":-540,"type":"Agression physique","incident_date":"2026-11-29","address":"Hannaches (60) — repère communal","latitude":49.5085,"longitude":1.8105,"description":"Dans la nuit du 29 novembre, deux sapeurs-pompiers ont reçu des coups alors qu’ils intervenaient auprès d’une personne à Hannaches. Conduits à l’hôpital de Beauvais, ils souffraient de contusions et ont pu ressortir. Le président du SDIS 60 a confirmé les violences au Parisien ; des dépôts de plainte étaient annoncés. Repère communal approximatif, sans adresse privée.","source_url":"https://www.leparisien.fr/oise-60/ils-sont-tres-choques-deux-sapeurs-pompiers-de-loise-frappes-au-visage-et-au-thorax-par-la-victime-quils-venaient-secourir-30-11-2026-YA5RS7UQQNA6BIT6YNYSHYBCJM.php"},
  {"id":-538,"type":"Agression physique","incident_date":"2026-11-28","address":"Biarritz (64) — repère communal","latitude":43.4709,"longitude":-1.5557,"description":"Le 28 novembre, des violences en marge d’un banquet ont fait plusieurs blessés à Biarritz, dont un policier grièvement touché au bras par une arme artisanale. Le parquet de Bayonne a ouvert une enquête pour violences avec arme sur personne dépositaire de l’autorité publique. Selon les précisions publiées le 29 novembre, l’auteur de cette blessure n’était pas identifié. Une seule fiche regroupe la séquence ; repère communal approximatif.","source_url":"https://www.leparisien.fr/faits-divers/violences-en-marge-du-canon-francais-a-biarritz-quatre-personnes-en-garde-a-vue-29-11-2026-SPN7CLIAYJDCXNLMRVTKCD4J6M.php"},
  {"id":-537,"type":"Agression physique","incident_date":"2026-11-28","address":"Colombes (92) — repère communal","latitude":48.9218,"longitude":2.2469,"description":"Le 28 novembre peu après minuit, un automobiliste a été blessé à la jambe par des tirs policiers à Colombes à l’issue d’une poursuite. Le Parisien rapporte le placement en garde à vue de l’auteur des tirs, membre de la BAC, et un refus d’obtempérer présumé du conducteur. Les circonstances et la responsabilité pénale restent à établir ; aucune condamnation n’est affirmée. Repère communal approximatif.","source_url":"https://www.leparisien.fr/faits-divers/colombes-un-policier-en-garde-a-vue-apres-avoir-tire-sur-un-automobiliste-28-11-2026-5MMAGHBOHFGXZFXZ2WRQEDVD7Y.php"},
  {"id":-535,"type":"Cambriolage","incident_date":"2026-11-21","address":"Saintes (17) — repère communal","latitude":45.7462,"longitude":-0.6456,"description":"Le 21 novembre vers 7 h 45, la police est intervenue dans un bar après une alarme intrusion. Une porte était fracturée et un homme remplissait son sac de bouteilles. VOG Radio rapporte son interpellation, la reconnaissance des faits et une convocation judiciaire en juin 2027. Le pistolet découvert était un jouet appartenant au commerce ; aucun braquage armé n’est affirmé. Repère communal approximatif.","source_url":"https://www.vogradio.fr/2026/11/27/saintes-un-homme-alcoolise-arrete-dans-un-bar-pour-un-vol-de-bouteilles/"},
  {"id":-536,"type":"Cambriolage","incident_date":"2026-11-26","address":"Neuve-Maison (02) — repère communal","latitude":49.9281,"longitude":4.0394,"description":"Un cambriolage a été signalé le jeudi 26 novembre après-midi à Neuve-Maison, selon Écho FM le 27 novembre. La municipalité appelle les témoins à transmettre leurs observations à la mairie ou aux forces de l’ordre. La source ne précise ni le butin ni les suites de l’enquête. Repère communal approximatif, sans adresse privée.","source_url":"https://echo-fm.fr/news/neuve-maison-un-cambriolage-signale-appel-a-la-vigilance-9795"},
  {"id":-534,"type":"Tentative de cambriolage","incident_date":"2026-11-26","address":"Coignières (78) — repère communal","latitude":48.7506,"longitude":1.9178,"description":"Dans la nuit du 25 au 26 novembre, la police est intervenue vers 0 h 45 après un signalement d’intrusion dans une habitation avenue du Bois. Une porte-fenêtre avait été forcée. InfoNormandie rapporte que deux personnes ont été surprises dans le pavillon. Aucun vol effectivement réalisé n’est affirmé par cette fiche, classée en tentative de cambriolage. Repère communal approximatif, sans adresse privée.","source_url":"https://app.infonormandie.com/les-yvelines/i/98808801/yvelines-deux-cambrioleurs-surpris-par-la-police-dans-un-pavillon-coignieres"},
  {"id":-533,"type":"Cambriolage","incident_date":"2026-11-20","address":"Arblade-le-Haut (32) — repère communal","latitude":43.7415,"longitude":-0.066,"description":"Le 20 novembre, un homme a commis plusieurs vols à Arblade-le-Haut, notamment dans des voitures et une habitation après effraction. Une carte bancaire dérobée a ensuite été utilisée à Nogaro. La Dépêche rapporte une condamnation le 24 novembre à douze mois de prison, dont six avec sursis probatoire. Une seule fiche regroupe cette série ; repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/11/24/jai-fait-nimporte-quoi-mis-a-la-porte-par-sa-compagne-un-gersois-de-28-ans-enchaine-les-vols-en-quelques-heures-13669102.php"},
  {"id":-530,"type":"Agression physique","incident_date":"2026-11-23","address":"Agen (47) — repère communal","latitude":44.201,"longitude":0.6302,"description":"Le 23 novembre, un homme aperçu avec un couteau rue Pierre-Paul-Riquet a été interpellé après une poursuite. Un policier a été blessé à la main durant l’intervention. La Dépêche rapporte une garde à vue pour port d’arme et violences sur personne dépositaire de l’autorité publique, puis une convocation judiciaire. Le suspect conteste les faits. Repère communal approximatif.","source_url":"https://www.ladepeche.fr/2026/11/24/un-individu-se-balade-avec-un-couteau-dans-les-rues-dagen-et-violente-un-policier-au-moment-de-linterpellation-13669325.php"},
  {"id":-531,"type":"Cambriolage","incident_date":"2026-11-15","address":"Figeac (46) — repère communal","latitude":44.6067,"longitude":2.0231,"description":"Dans la nuit du 14 au 15 novembre, de l’argent et du matériel ont été volés dans un commerce du centre-ville. Deux suspects ont été interpellés et sont convoqués dans le cadre d’une comparution sur reconnaissance préalable de culpabilité, selon Medialot le 23 novembre. Repère communal approximatif ; commerce non localisé précisément.","source_url":"https://medialot.fr/figeac-lenquete-sur-un-cambriolage-mene-au-demantelement-dun-point-de-vente-de-produits-stupefiants/"},
  {"id":-532,"type":"Homicide","incident_date":"2026-11-24","address":"Saint-François (971) — repère communal","latitude":16.2784,"longitude":-61.2539,"description":"Le 24 novembre après-midi, une femme a été tuée par son époux, qui est ensuite décédé. Le parquet de Pointe-à-Pitre a confirmé les faits et l’ouverture d’une enquête pour assassinat, selon Ouest-France. Une seule fiche concerne l’homicide. Repère communal approximatif, sans nom ni adresse privée.","source_url":"https://www.ouest-france.fr/region-guadeloupe/un-homme-tue-son-epouse-en-guadeloupe-et-met-ensuite-fin-a-ses-jours-e2a2478a-e859-11f1-9b33-2f81462d3339"},
  {"id":-529,"type":"Homicide","incident_date":"2026-11-21","address":"Pointe-à-Pitre (971) — repère communal","latitude":16.2351,"longitude":-61.5379,"description":"Le 21 novembre au matin, un homme a été tué par balles dans son véhicule dans le quartier de Bergevin, près de la gare routière. La procureure de Pointe-à-Pitre a confirmé l’ouverture d’une enquête criminelle, selon Le Parisien avec l’AFP. Repère communal approximatif ; il ne situe pas le véhicule ni une adresse privée.","source_url":"https://www.leparisien.fr/faits-divers/guadeloupe-un-joggeur-tue-par-balles-dans-sa-voiture-a-pointe-a-pitre-21-11-2026-UAUPODCJGNF3LLY22JBMBYPJ5E.php"},
  {"id":-528,"type":"Agression physique","incident_date":"2026-11-19","address":"Agen (47) — repère communal","latitude":44.201,"longitude":0.6302,"description":"Le 19 novembre peu avant 16 h, une personne a été giflée boulevard de la République. Le même suspect aurait ensuite tenté de prendre un téléphone sous la menace d’un couteau près de la gare. La Dépêche rapporte son interpellation et sa présentation au parquet le 20 novembre. Une seule fiche regroupe cette séquence ; le vol est une tentative. Repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/11/20/en-pleine-journee-il-gifle-une-premiere-personne-avant-de-sen-prendre-a-une-seconde-avec-un-couteau-pour-lui-voler-son-telephone-a-agen-ivre-lhomme-ne-13663483.php"},
  // Landes : treize affaires documentées depuis septembre 2026 ; exclusion d’Aire-sur-l’Adour du 9 novembre.
  {"id":-515,"type":"Agression physique","incident_date":"2026-09-04","address":"Cale de l’Abreuvoir, Mont-de-Marsan (40) — repère de rue","latitude":43.891123,"longitude":-0.502116,"description":"Le 4 septembre vers 10 h, une agente municipale a été agressée alors qu’elle nettoyait les quais de la Midouze. Son engin de nettoyage a fini dans la rivière. Sud Ouest rapporte l’interpellation et la garde à vue de trois suspects. Repère approximatif de la cale.","source_url":"https://fr.headtopics.com/news/mont-de-marsan-une-employee-municipale-victime-d-une-87431770"},
  {"id":-516,"type":"Agression physique","incident_date":"2026-09-16","address":"Quartier Cuyès, Dax (40) — repère de secteur","latitude":43.70356,"longitude":-1.054695,"description":"Le 16 septembre, la police a libéré un homme séquestré et frappé avec une batte de baseball dans le quartier Cuyès. Une ITT de 42 jours est rapportée. Des interpellations et une enquête sur un trafic présumé de stupéfiants sont également signalées. Une seule fiche regroupe l’affaire ; repère approximatif du secteur, sans adresse du logement.","source_url":"https://actuforcesdelordre.fr/2026/10/01/42-jours-ditt-apres-une-sequestration-a-dax-la-police-libere-la-victime-et-remonte-un-trafic-presume/"},
  {"id":-517,"type":"Agression physique","incident_date":"2026-09-26","address":"Mont-de-Marsan (40) — repère communal","latitude":43.8931,"longitude":-0.5009,"description":"Le 26 septembre, un homme a été placé en garde à vue après avoir craché sur un policier et endommagé un véhicule de police avec un coup de tête. La source rapporte des poursuites envisagées pour violences sur une personne dépositaire de l’autorité publique et dégradations. Repère communal approximatif ; lieu précis non publié.","source_url":"https://www.lasemainedespyrenees.fr/landes-alcool-violences-et-arme-factice-deux-interventions-de-la-police-a-mont-de-marsan/"},
  {"id":-518,"type":"Agression physique","incident_date":"2026-09-29","address":"Stade Colette-Besson, Dax (40) — repère communal","latitude":43.7025,"longitude":-1.0637,"description":"Le 29 septembre vers 20 h, un entraîneur d’athlétisme a reçu plusieurs coups d’un parent au stade Colette-Besson. Une démarche de plainte est rapportée par le club. La police attendait le bilan de l’ITT lors de la publication. Repère communal approximatif de Dax, et non position exacte du stade.","source_url":"https://lite.apex-football.com/fr/news/291b11b7261001fr_fr"},
  {"id":-519,"type":"Menaces","incident_date":null,"address":"Mont-de-Marsan (40) — repère communal","latitude":43.8931,"longitude":-0.5009,"description":"Des signalements enregistrés entre fin septembre et début octobre concernent des menaces, outrages sexistes et sexuels ou faits d’exhibition sexuelle. Après une plainte le 11 octobre et une interpellation le 12, cinq victimes ont été identifiées selon la police. La source du 20 octobre rapporte un placement en détention provisoire avant jugement. Dates individuelles non précisées ; repère communal approximatif.","source_url":"https://www.lasemainedespyrenees.fr/landes-un-homme-interpelle-menaces-et-exhibition-sexuelle-cinq-victimes-identifiees-a-mont-de-marsan/"},
  {"id":-520,"type":"Agression physique","incident_date":"2026-10-06","address":"Mont-de-Marsan (40) — repère communal","latitude":43.8931,"longitude":-0.5009,"description":"Une tentative de meurtre commise à Mont-de-Marsan le 6 octobre est mentionnée dans le communiqué du parquet d’Agen. Une mise en examen pour ces faits est rapportée dans une procédure liée à une autre affaire située dans le Gers. Il ne s’agit pas d’un homicide consommé. Repère communal approximatif, circonstances et emplacement précis non publiés.","source_url":"https://lejournaldugers.fr/article/94713-enquete-judiciaire-ouverte-de-chefs-criminels-commis-a-verlus-gers-entre-le-25-et-le-26-septembre-2026-et-a-mont-de-marsan-landes-le-6-octobre-2026"},
  {"id":-521,"type":"Trafic de stupéfiants","incident_date":"2026-10-08","address":"Péage de l’A63, Castets (40) — repère communal","latitude":43.8806,"longitude":-1.1487,"description":"Le 8 octobre, plus de 22 kilos de cocaïne ont été découverts sous le plancher d’une voiture contrôlée au péage de Castets. Le conducteur a été interpellé. La fiche retient la date du contrôle rapportée par Landes Info. Repère communal approximatif de Castets, et non emplacement exact du péage.","source_url":"https://landesinfo.net/10/11/plus-de-22-kilos-de-cocaine-decouverts-sous-le-plancher-dune-voiture-au-peage-de-castets-dans-les-landes/20388"},
  {"id":-522,"type":"Violences conjugales","incident_date":"2026-10-14","address":"Saint-Paul-lès-Dax (40) — repère communal","latitude":43.7485,"longitude":-1.0941,"description":"Le 14 octobre, une femme a été placée en garde à vue après avoir blessé son conjoint avec un couteau, en présence de leur enfant. L’homme a été pris en charge par les secours, selon Sud Ouest. Repère communal approximatif ; aucune adresse privée n’est indiquée.","source_url":"https://www.sudouest.fr/faits-divers/faits-divers-dans-les-landes/landes-une-femme-blesse-son-conjoint-avec-un-couteau-devant-leur-enfant-age-de-5-ans-31088126.php"},
  {"id":-523,"type":"Menaces","incident_date":"2026-10-14","address":"Boulevard Yves-du-Manoir, Dax (40) — repère de rue","latitude":43.709163,"longitude":-1.040985,"description":"Le 14 octobre vers 18 h, un homme a été interpellé après s’être montré menaçant avec une machette boulevard Yves-du-Manoir. Une garde à vue et la découverte d’autres couteaux dans son véhicule sont rapportées. Aucun blessé n’est affirmé par cette fiche. Repère de rue approximatif.","source_url":"https://fr.headtopics.com/news/dax-un-homme-place-en-garde-a-vue-apres-avoir-ete-88865848"},
  {"id":-524,"type":"Dégradation","incident_date":"2026-10-17","address":"Mont-de-Marsan (40) — repère communal","latitude":43.8931,"longitude":-0.5009,"description":"Des édifices ont été dégradés par des tags le 17 octobre à Mont-de-Marsan. Fréquence Grands Lacs rapporte le 26 octobre que trois personnes doivent être jugées en janvier. Une seule fiche regroupe ce signalement, sans présumer d’une condamnation. Repère communal approximatif ; bâtiments non localisés précisément.","source_url":"https://www.frequencegrandslacs.fr/actu-6564-du-26-10-26-De-Lue--les-communes-forestieres-des-Landes-ont-fait-entendre-leurs-voix-apres-les-megas-feux-de-juillet-dernier--Vous-entendrez-le-nouveau-president-.html"},
  {"id":-525,"type":"Cambriolage","incident_date":"2026-10-22","address":"Mont-de-Marsan (40) — repère communal","latitude":43.8931,"longitude":-0.5009,"description":"Dans la nuit du 21 au 22 octobre, trois individus se sont introduits chez un couple, l’ont ligoté et ont réclamé des cryptomonnaies. Des violences et le vol d’un ordinateur et d’un téléphone sont rapportés. Aucun transfert de cryptomonnaies n’est affirmé. Repère communal approximatif, sans adresse du domicile.","source_url":"https://cryptoast.fr/agression-crypto-couple-sexagenaires-sequestre-ligote-domicile-landes/"},
  {"id":-526,"type":"Agression physique","incident_date":"2026-10-22","address":"Labouheyre (40) — repère communal","latitude":44.2243,"longitude":-0.9107,"description":"Le 22 octobre en fin de matinée, une septuagénaire a été blessée au visage après avoir surpris un intrus à son domicile. Une hospitalisation et une enquête sont rapportées. La fiche décrit les violences lors de l’intrusion sans affirmer un butin non établi. Repère communal approximatif, sans adresse privée.","source_url":"https://ie.headtopics.com/news/landes-une-septuagenaire-blessee-au-visage-apres-avoir-89124164"},
  {"id":-527,"type":"Agression physique","incident_date":"2026-10-27","address":"Morcenx-la-Nouvelle (40) — repère communal","latitude":44.0318,"longitude":-0.9147,"description":"Le 27 octobre, une pharmacienne a été violemment agressée dans son établissement après avoir refusé de délivrer davantage de médicaments. La presse rapporte une condamnation le 30 octobre comprenant quatorze mois de prison ferme. Repère communal approximatif, officine non localisée précisément.","source_url":"https://faitsdivers365.fr/nouvelle-aquitaine/landes/morcenx/"},
  // Alpes-de-Haute-Provence : faits documentés depuis septembre 2026 ; précision des repères indiquée.
  {"id":-506,"type":"Agression physique","incident_date":"2026-09-01","address":"Avenue Fontauris, Forcalquier (04) — repère de rue","latitude":43.96214,"longitude":5.782582,"description":"Le 1er septembre peu avant 14 h, un homme a été grièvement blessé par plusieurs coups de couteau avenue Fontauris. Le suspect interpellé a été mis en examen le 3 septembre pour tentative d’assassinat, selon Le Dauphiné Libéré. La fiche décrit une agression avec blessé, sans affirmer un homicide consommé. Repère approximatif de la rue.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/04/la-victime-a-recu-neuf-coups-de-couteau-son-agresseur-mis-en-examen-pour-tentative-d-assassinat"},
  {"id":-507,"type":"Menaces","incident_date":"2026-09-02","address":"Digne-les-Bains (04) — repère communal","latitude":44.0954,"longitude":6.2495,"description":"Le 2 septembre, des pompiers intervenant dans le quartier des Moulins ont été menacés avec un fusil. Le RAID a fait sortir l’homme retranché. Selon le parquet, une garde à vue pour violences avec arme a été engagée puis levée pour raisons médicales. Aucun tir ni blessé n’est affirmé. Repère communal approximatif, sans adresse privée.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/04/il-menace-les-pompiers-avec-un-fusil-le-raid-intervient"},
  {"id":-508,"type":"Agression physique","incident_date":"2026-09-05","address":"Jausiers (04) — repère communal","latitude":44.4197,"longitude":6.7335,"description":"Le 5 septembre après 20 h, une altercation entre deux salariés d’un hôtel a fait un blessé léger ; un coup de bouteille à la tête est rapporté. Les deux hommes ont été interpellés puis convoqués devant le tribunal pour violences avec usage ou menace d’une arme. Leurs versions s’opposent. Repère communal approximatif, hôtel non identifié précisément.","source_url":"https://alpesdusud.alpes1.com/news/hautes-alpes/112756/jausiers-une-violente-altercation-entre-le-cuisinier-et-le-barman-d-un-hotel"},
  {"id":-509,"type":"Trafic de stupéfiants","incident_date":"2026-09-21","address":"Quartier du Pigeonnier, Digne-les-Bains (04) — repère de quartier","latitude":44.090115,"longitude":6.245806,"description":"Le 21 septembre, une intervention policière a visé un appartement utilisé dans une affaire de vente de cannabis et de cocaïne. Alpes 1 rapporte quatre condamnations, dont une à dix mois ferme, et une relaxe. La date retenue est celle de l’intervention, l’enquête ayant commencé en août. Repère de quartier approximatif, sans localisation du logement.","source_url":"https://alpesdusud.alpes1.com/news/alpes-de-haute-provence/113250/trafic-de-drogue-a-digne-les-bains-un-appartement-hlm-servait-de-base-arriere-quatre-personnes-condamnees"},
  {"id":-510,"type":"Dégradation","incident_date":"2026-10-02","address":"Manosque (04) — repère communal","latitude":43.8293,"longitude":5.7896,"description":"Les 1er et 2 octobre, du mobilier urbain, des conteneurs et des revêtements ont été endommagés en marge des mobilisations lycéennes. Le bilan municipal publié en novembre dépasse 50 000 euros ; des gardes à vue et des investigations sont rapportées. Une seule fiche regroupe ce bilan. Le 2 octobre marque la fin de la période ; repère communal approximatif.","source_url":"https://alpesdusud.alpes1.com/news/alpes-de-haute-provence/113426/manosque-plus-de-50-000-euros-de-degats-apres-les-violences-des-1er-et-2-octobre"},
  {"id":-511,"type":"Cambriolage","incident_date":"2026-10-05","address":"Centre d’incendie et de secours de Bras-d’Asse (04)","latitude":43.91916,"longitude":6.13365,"description":"Dans la nuit du 4 au 5 octobre, du matériel d’intervention a été volé dans la caserne de Bras-d’Asse. Le SDIS 04 a confirmé les cambriolages de trois centres du département. L’enquête a été regroupée avec celle du vol commis à Veynes. Repère approximatif de la caserne ; site distinct des autres centres visés.","source_url":"https://alpesdusud.alpes1.com/news/locales/113006/quatre-casernes-de-pompiers-cambriolees-en-une-nuit-du-materiel-particulierement-sensible-vole-dans-les-alpes-du-sud"},
  {"id":-512,"type":"Cambriolage","incident_date":"2026-10-05","address":"Centre d’incendie et de secours, chemin de Bellevue, Château-Arnoux-Saint-Auban (04)","latitude":44.08707,"longitude":6.00848,"description":"Dans la nuit du 4 au 5 octobre, la caserne de Château-Arnoux-Saint-Auban a été cambriolée, dans une série visant du matériel d’intervention des pompiers. Le SDIS 04 a confirmé les vols dans trois centres du département. Une enquête commune est rapportée. Repère approximatif de cette caserne, distincte des sites de Bras-d’Asse et d’Oraison.","source_url":"https://alpesdusud.alpes1.com/news/locales/113006/quatre-casernes-de-pompiers-cambriolees-en-une-nuit-du-materiel-particulierement-sensible-vole-dans-les-alpes-du-sud"},
  {"id":-513,"type":"Cambriolage","incident_date":"2026-10-05","address":"Centre d’incendie et de secours d’Oraison (04)","latitude":43.92029,"longitude":5.92074,"description":"Dans la nuit du 4 au 5 octobre, du matériel d’intervention a été dérobé dans la caserne d’Oraison. Le SDIS 04 a confirmé les vols touchant trois de ses centres. L’affaire a été regroupée avec les cambriolages des autres casernes visées cette nuit-là. Repère approximatif de ce site public.","source_url":"https://alpesdusud.alpes1.com/news/locales/113006/quatre-casernes-de-pompiers-cambriolees-en-une-nuit-du-materiel-particulierement-sensible-vole-dans-les-alpes-du-sud"},
  {"id":-514,"type":"Dégradation","incident_date":"2026-10-22","address":"Station-service Hyper U, zone Saint-Joseph, Manosque (04)","latitude":43.819079,"longitude":5.798383,"description":"Dans la nuit du 21 au 22 octobre, la borne de paiement en espèces de la station-service Hyper U a été vandalisée. Aucun argent n’a été volé selon la source. L’appareil a été rendu inutilisable et la direction a porté plainte. La fiche est classée en dégradation. Repère approximatif de la station.","source_url":"https://alpesdusud.alpes1.com/news/alpes-de-haute-provence/113185/manosque-borne-vandalisee-a-hyper-u-le-paiement-en-especes-suspendu-a-la-station-service"},
  // Allier : faits documentés depuis le 1er septembre 2026, hors accidents et doublons.
  {"id":-500,"type":"Homicide","incident_date":"2026-11-16","address":"Montluçon (03) — repère communal","latitude":46.3428,"longitude":2.608,"description":"Une femme a été retrouvée morte à son domicile le 16 novembre. Son compagnon a été mis en examen pour meurtre sur conjoint et placé en détention provisoire le 18 novembre, selon le parquet de Cusset. Une information judiciaire doit préciser les circonstances ; la culpabilité n’est pas définitivement établie. Repère communal approximatif, sans adresse privée.","source_url":"https://rjfm.net/news/le-compagnon-de-la-femme-retrouvee-morte-avenue-des-roches-mis-en-examen-pour-meurtre-par-conjoint-13017"},
  {"id":-501,"type":"Menaces","incident_date":"2026-11-08","address":"Commentry (03) — repère communal","latitude":46.2734,"longitude":2.7509,"description":"Le 8 novembre, un homme a menacé un voisin avec un couteau après une remarque. Aucun coup porté à la victime n’est rapporté. RJFM indique une condamnation le 10 novembre à quatorze mois de prison, suivie d’une incarcération. Repère communal approximatif, sans localisation d’un domicile.","source_url":"https://www.rjfm.net/news/commentry-non-content-d-une-remarque-d-un-voisin-il-sort-un-couteau-avec-une-lame-de-30-centimetres-12991"},
  {"id":-502,"type":"Agression physique","incident_date":"2026-10-11","address":"Quartier de la Ville-Gozet, Montluçon (03) — repère de quartier","latitude":46.34512,"longitude":2.59603,"description":"Le dimanche 11 octobre au matin, un homme a mordu sa compagne puis s’en est pris aux policiers intervenus. Trois agents ont été légèrement blessés. Jugé le 14 octobre, il a été condamné à dix-huit mois de prison, dont six avec sursis. Une seule fiche regroupe cette affaire. Repère de quartier approximatif, sans adresse privée.","source_url":"https://www.rjfm.net/news/insultes-crachats-morsures-prison-ferme-pour-un-jeune-homme-qui-s-en-etait-pris-aux-policiers-a-montlucon-12904"},
  {"id":-503,"type":"Incendie volontaire","incident_date":"2026-10-01","address":"Abords du lycée Jean-Monnet, place Jules-Ferry, Yzeure (03)","latitude":46.56743,"longitude":3.35701,"description":"Le 1er octobre, des poubelles ont été incendiées et des pierres jetées vers les forces de l’ordre aux abords du lycée. Deux jeunes ont ensuite été condamnés à du travail d’intérêt général : l’un pour des jets de pierre, l’autre pour avoir incité à mettre des aérosols dans des poubelles en feu. Repère approximatif de l’établissement public.","source_url":"https://www.lamontagne.fr/moulins-03000/faits-divers/poubelles-en-feu-et-caillassage-pendant-les-manifestations-les-deux-jeunes-condamnes-par-le-tribunal-de-moulins_15082977/"},
  {"id":-504,"type":"Trafic de stupéfiants","incident_date":"2026-11-11","address":"Allée des Ailes, Vichy (03) — repère de rue","latitude":46.141256,"longitude":3.415093,"description":"Le 11 novembre, les policiers ont interpellé un homme après l’abandon d’un sac contenant 400 grammes d’héroïne, allée des Ailes. Selon La Montagne du 18 novembre, il devait transporter la drogue et a été condamné à dix-huit mois de prison avec sursis. Repère approximatif de la rue, emplacement précis non publié.","source_url":"https://www.lamontagne.fr/vichy-03200/actualites/100-euros-pour-risquer-10-ans-de-prison-ca-vaut-le-coup-le-vichyssois-qui-faisait-la-nourrice-finalement-condamne-a-18-mois-avec-sursis_15085357/"},
  {"id":-505,"type":"Trafic de stupéfiants","incident_date":"2026-11-10","address":"Saint-Pourçain-sur-Sioule (03) — repère communal","latitude":46.3047,"longitude":3.3028,"description":"Une opération menée le 10 novembre a abouti à des interpellations dans une affaire de revente de cannabis et de cocaïne. Le 16 novembre, une habitante de Saint-Pourçain-sur-Sioule et un homme de Vichy ont été condamnés à dix-huit et douze mois de prison. La date retenue est celle de l’opération. Un seul point regroupe cette affaire ; repère communal sans adresse privée.","source_url":"https://www.lamontagne.fr/vichy-03200/actualites/elle-stockait-chez-elle-et-revendait-du-cannabis-et-de-la-cocaine-une-mere-de-famille-de-saint-pourcain-sur-sioule-condamnee-a-18-mois-de-prison_15083785/"},
  {"id":-498,"type":"Agression physique","incident_date":"2026-11-19","address":"Sartrouville (78) — repère communal","latitude":48.938,"longitude":2.158,"description":"Le 19 novembre peu après 10 h, des tirs de mortiers d’artifice dans un lycée ont touché un enseignant et deux élèves. Des brûlures légères sont rapportées pour les élèves. Les deux auteurs avaient pris la fuite et restaient recherchés lors de la publication. Repère communal approximatif, sans adresse privée.","source_url":"https://www.leparisien.fr/yvelines-78/sartrouville-ils-tirent-des-mortiers-sur-un-prof-et-des-eleves-19-11-2026-NWSLVMVHPVBCDFCLUPMXLUAW5I.php"},
  {"id":-499,"type":"Agression physique","incident_date":"2026-11-18","address":"Montauban (82) — repère communal","latitude":44.018,"longitude":1.355,"description":"Vers 2 h 30 dans la nuit du 17 au 18 novembre, une femme a reçu deux coups de couteau dans le dos. Hospitalisée, elle n’avait pas de pronostic vital engagé selon le parquet. Une enquête pour tentative de meurtre et proxénétisme est ouverte ; aucun homicide consommé n’est affirmé. Repère communal approximatif, sans adresse privée.","source_url":"https://www.ladepeche.fr/2026/11/19/une-jeune-femme-de-21-ans-poignardee-dans-le-dos-a-montauban-une-autre-trainee-par-les-cheveux-en-pleine-rue-une-enquete-pour-tentative-de-meurtre-et-13661773.php"},
  // Hautes-Alpes : faits datés depuis septembre 2026 ; repères publics ou communaux explicités.
  {"id":-492,"type":"Dégradation","incident_date":"2026-09-09","address":"Briançon (05) — repère communal","latitude":44.8982,"longitude":6.6436,"description":"Dans la nuit du 8 au 9 septembre, le véhicule personnel d’une fonctionnaire de police a été endommagé : vitres cassées, pneu crevé et inscription sur la carrosserie. La police a confirmé l’ouverture d’une enquête. Le mobile d’intimidation demeure une hypothèse. Repère communal approximatif, sans localisation du domicile.","source_url":"https://alpesdusud.alpes1.com/news/hautes-alpes/112785/tentative-d-intimidation-dans-les-hautes-alpes-vitres-brisees-pneu-creve-une-policiere-visee-a-briancon"},
  {"id":-493,"type":"Menaces","incident_date":"2026-09-23","address":"Abords du distributeur de La Poste, rue Carnot, Gap (05)","latitude":44.55851,"longitude":6.08025,"description":"Le 23 septembre, une femme a été menacée avec une arme de poing factice près d’un distributeur. L’homme a été interpellé après l’alerte donnée par une témoin. Alpes 1 rapporte une condamnation le 25 septembre à trois ans de prison, dont 21 mois avec sursis probatoire. La tentative de vol n’est pas présentée comme un vol consommé. Repère approximatif du site public.","source_url":"https://alpesdusud.alpes1.com/news/hautes-alpes/112923/deux-condamnations-a-gap-sur-fond-de-dependance-a-la-cocaine"},
  {"id":-494,"type":"Cambriolage","incident_date":"2026-10-05","address":"Centre d’incendie et de secours, Veynes (05)","latitude":44.52832,"longitude":5.8242,"description":"Dans la nuit du 4 au 5 octobre, un portail et une porte de la caserne ont été fracturés et du matériel de désincarcération a été dérobé. Une enquête pour vol avec effraction a été ouverte ; elle a ensuite été regroupée avec des affaires similaires du département voisin. Repère approximatif de la caserne.","source_url":"https://alpesdusud.alpes1.com/news/locales/113006/quatre-casernes-de-pompiers-cambriolees-en-une-nuit-du-materiel-particulierement-sensible-vole-dans-les-alpes-du-sud"},
  {"id":-495,"type":"Incendie volontaire","incident_date":"2026-10-06","address":"Abords du lycée Dominique-Villars, Gap (05)","latitude":44.56149,"longitude":6.07572,"description":"Vers 8 h le 6 octobre, une poubelle a été incendiée devant le lycée. Un mineur a été interpellé puis placé en garde à vue pour destruction par moyen dangereux, selon le parquet. Aucun blessé n’est rapporté. Repère approximatif de l’établissement ; emplacement de la poubelle non précisé.","source_url":"https://alpesdusud.alpes1.com/news/hautes-alpes/112996/mobilisation-lyceenne-a-gap-un-adolescent-interpelle-apres-un-feu-de-poubelle-devant-un-lycee"},
  {"id":-496,"type":"Agression physique","incident_date":"2026-10-19","address":"Briançon (05) — repère communal","latitude":44.8982,"longitude":6.6436,"description":"Le 19 octobre, la gérante d’un hôtel et son père ont été agressés par un client après le refus de lui servir un nouveau verre. Le Dauphiné Libéré rapporte une condamnation à six mois de prison ferme. Repère communal approximatif, établissement exact non identifié dans les éléments accessibles.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/25/la-gerante-de-l-hotel-refuse-de-lui-servir-un-dernier-verre-il-l-agresse-violemment"},
  {"id":-497,"type":"Agression physique","incident_date":"2026-10-19","address":"Laragne-Montéglin (05) — repère communal","latitude":44.3152,"longitude":5.8217,"description":"Le 19 octobre, une femme a été blessée avec un couteau lors de violences conjugales. Les gendarmes intervenus ont également été menacés de mort. Le tribunal a prononcé deux ans de prison, dont un ferme, le 21 octobre. Un seul signalement regroupe cette affaire. Repère communal approximatif, sans adresse privée.","source_url":"https://alpesdusud.laradioplus.com/news/hautes-alpes/15832/hautes-alpes-il-poignarde-sa-compagne-et-menace-de-tuer-une-gendarme-un-an-de-prison-ferme"},
  // Aisne : faits documentés depuis septembre 2026 ; précision géographique indiquée dans chaque fiche.
  {"id":-473,"type":"Dégradation","incident_date":"2026-09-03","address":"Carrefour Market, Braine (02)","latitude":49.33905,"longitude":3.52624,"description":"Dans la nuit du 2 au 3 septembre, un fourgon-bélier a été utilisé contre le distributeur du supermarché. Les dégâts sont rapportés, mais aucun vol d’argent n’est confirmé par la source. Une enquête est ouverte. Repère approximatif du commerce.","source_url":"https://www.nradio.fr/news/aisne-un-dab-attaque-au-fourgon-belier-600"},
  {"id":-474,"type":"Dégradation","incident_date":"2026-09-07","address":"Buironfosse (02) — repère communal","latitude":49.9662,"longitude":3.8342,"description":"Le 7 septembre au soir, un véhicule a enfoncé la façade du magasin Proxi. Les dommages entraînent plusieurs semaines de fermeture ; aucun butin n’est signalé. Repère communal approximatif du commerce, emplacement exact non établi.","source_url":"https://nradio.fr/news/aisne-cambriole-le-magasin-proxi-sera-ferme-pendant-plusieurs-semaines-601"},
  {"id":-475,"type":"Vol simple","incident_date":"2026-09-16","address":"E.Leclerc, Harly (02)","latitude":49.84226,"longitude":3.3254,"description":"Deux personnes ont été interceptées après le vol de viande dans l’hypermarché le 16 septembre. Le montant annoncé est de 425 euros. La police est intervenue et une convocation judiciaire est rapportée. Repère approximatif du commerce.","source_url":"https://www.echo-fm.fr/news/harly-425-euros-de-viande-voles-chez-leclerc-9346"},
  {"id":-476,"type":"Cambriolage","incident_date":"2026-09-20","address":"Bohain-en-Vermandois (02) — repère communal","latitude":49.987,"longitude":3.453,"description":"Durant le week-end des 19 et 20 septembre, deux enceintes ont été dérobées après une effraction dans le cinéma municipal. Un suspect a été interpellé et le matériel récupéré. Le 20 marque la fin du week-end rapporté, le jour précis n’étant pas publié. Repère communal approximatif.","source_url":"https://echo-fm.fr/news/bohain-en-vermandois-un-homme-s-endort-apres-avoir-commis-un-cambriolage-9355"},
  {"id":-477,"type":"Incendie volontaire","incident_date":"2026-10-02","address":"Abords du lycée Gay-Lussac, Chauny (02) — repère communal","latitude":49.616,"longitude":3.219,"description":"Un feu a été allumé sous une voiture en marge de la manifestation lycéenne du 2 octobre. Il a rapidement été éteint et la conductrice n’a pas été blessée. Une condamnation à six mois de prison avec sursis est rapportée. Repère communal approximatif ; emplacement précis non établi.","source_url":"https://www.echo-fm.fr/news/chauny-six-mois-de-prison-avec-sursis-pour-un-jeune-homme-apres-l-incendie-d-une-voiture-9467"},
  {"id":-478,"type":"Cambriolage","incident_date":"2026-10-05","address":"Intersport, zone commerciale Auchan, Fayet (02)","latitude":49.86817,"longitude":3.25063,"description":"Dans la nuit du 4 au 5 octobre, des maillots de football ont été volés après une intrusion par le toit. Butin et réparations sont estimés à 40 000 euros. Le prévenu jugé le 30 octobre a été relaxé, selon Paris-Normandie du 2 novembre ; aucune culpabilité ne lui est attribuée ici. Repère approximatif du commerce.","source_url":"https://www.echo-fm.fr/news/saint-quentin-40-000-euros-de-prejudice-apres-un-cambriolage-a-intersport-9450"},
  {"id":-479,"type":"Cambriolage","incident_date":"2026-10-19","address":"Fontaine-lès-Vervins (02) — repère communal","latitude":49.8528,"longitude":3.8956,"description":"Vers 4 h dans la nuit du 18 au 19 octobre, du matériel d’entretien, des outils, du carburant et un camion ont été volés dans le dépôt technique communal. Le camion a ensuite été retrouvé calciné. Une plainte et une enquête sont rapportées. Repère communal approximatif, dépôt non géolocalisé précisément.","source_url":"https://www.echo-fm.fr/news/fontaine-les-vervins-le-depot-technique-de-la-commune-pille-un-camion-retrouve-calcine-9551"},
  {"id":-480,"type":"Cambriolage","incident_date":"2026-10-21","address":"Clairfontaine (02) — repère communal","latitude":49.9824,"longitude":3.9902,"description":"Un cambriolage a été signalé le 21 octobre vers 18 h. La mairie a lancé un appel à témoins auprès de la gendarmerie de La Capelle. Repère communal approximatif ; aucune adresse privée n’est publiée dans cette fiche.","source_url":"https://www.echo-fm.fr/news/clairfontaine-un-nouveau-cambriolage-rue-du-docteur-mahy-9563"},
  {"id":-481,"type":"Vol simple","incident_date":"2026-10-22","address":"Chauny (02) — repère communal","latitude":49.616,"longitude":3.219,"description":"Une voiture a été volée à Chauny avant d’être conduite vers Soissons. La police a interpellé sa conductrice mineure le 22 octobre à 13 h, selon L’Union. Repère communal approximatif du lieu du vol, adresse exacte non publiée.","source_url":"https://www.lunion.fr/id835920/article/2026-10-24/une-mineure-de-16-ans-en-fugue-arretee-au-volant-dune-voiture-volee-soissons"},
  {"id":-482,"type":"Vol simple","incident_date":"2026-10-25","address":"A26, secteur d’Urvillers (02) — repère communal","latitude":49.7901,"longitude":3.3099,"description":"Dans la nuit du 24 au 25 octobre, 1 440 bidons d’huile moteur ont été volés dans un poids lourd stationné sur une aire de l’A26. Deux personnes ont été interpellées puis condamnées le 28 octobre, selon la Gendarmerie nationale. Repère communal approximatif, emplacement de l’aire non établi.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/aisne-les-gendarmes-interpellent-deux-individus-impliques-dans-un-vol-de-fret-sur-l-autoroute-a26"},
  {"id":-483,"type":"Cambriolage","incident_date":"2026-10-27","address":"Laon (02) — repère communal","latitude":49.563,"longitude":3.624,"description":"Les occupants d’un logement ont découvert un intrus dans leur salle de bains le 27 octobre. La police l’a interpellé ; il s’agissait, selon la source, d’un détenu évadé. Repère communal approximatif, sans adresse privée.","source_url":"https://www.echo-fm.fr/news/laon-un-detenu-evade-interpelle-apres-un-cambriolage-9614"},
  {"id":-484,"type":"Dégradation","incident_date":"2026-10-31","address":"Burger King, Chambry (02)","latitude":49.58431,"longitude":3.65311,"description":"Vers 20 h 30 le 31 octobre, une vitre du restaurant a été brisée lors d’une intrusion présentée comme un braquage. Aucun blessé n’est signalé. Une enquête est en cours ; la source ne confirme ni arme ni montant volé. Repère approximatif du commerce.","source_url":"https://echo-fm.fr/news/chambry-le-burger-king-vise-par-un-braquage-le-soir-d-halloween-9617"},
  {"id":-485,"type":"Vol simple","incident_date":"2026-11-07","address":"A26, secteur d’Urvillers (02) — repère communal","latitude":49.7901,"longitude":3.3099,"description":"Vers 3 h 30 dans la nuit du 6 au 7 novembre, un chauffeur a signalé le vol de cartons dans son camion sur une aire de l’A26. Trois personnes ont été condamnées pour vol aggravé, selon le compte rendu judiciaire du 10 novembre. Affaire distincte du vol d’huile moteur du 25 octobre. Repère communal approximatif.","source_url":"https://www.lunion.fr/id839347/article/2026-11-10/interpelles-pour-vol-de-fret-dans-laisne-trois-individus-condamnes-malgre"},
  {"id":-486,"type":"Vol simple","incident_date":"2026-11-08","address":"Guise (02) — repère communal","latitude":49.899,"longitude":3.628,"description":"Dans la nuit du 7 au 8 novembre, une voiture a été volée dans le centre-ville. Elle a ensuite été retrouvée incendiée dans un champ hors de Guise. La gendarmerie enquête. Un seul signalement regroupe le vol et la destruction du véhicule. Repère communal approximatif du lieu du vol.","source_url":"https://www.la-thierache.fr/guise-voiture-volee-incendiee-vol/"},
  {"id":-487,"type":"Dégradation","incident_date":"2026-11-08","address":"Esquéhéries (02) — repère communal","latitude":49.9834,"longitude":3.7474,"description":"Dans la nuit du 7 au 8 novembre, la porte d’un salon de coiffure a été forcée et des individus se sont introduits à l’intérieur. La source ne précise pas de butin. Des plaintes et une enquête de gendarmerie sont rapportées. Repère communal approximatif du commerce.","source_url":"https://www.la-thierache.fr/guise-voiture-volee-incendiee-vol/"},
  {"id":-488,"type":"Vol simple","incident_date":"2026-11-08","address":"Boncourt (02) — repère communal","latitude":49.616,"longitude":3.945,"description":"Deux camping-cars stationnés en hivernage ont été dérobés dans la nuit du 7 au 8 novembre, selon L’Union. Les deux véhicules sont regroupés dans une seule fiche. Repère communal approximatif, lieu de stationnement non publié.","source_url":"https://www.lunion.fr/id839073/article/2026-11-09/les-vols-de-vehicules-se-succedent-en-champagne-picarde-et-aux-alentours"},
  {"id":-489,"type":"Agression physique","incident_date":"2026-11-10","address":"Villers-Cotterêts (02) — repère communal","latitude":49.254,"longitude":3.09,"description":"Une personne vulnérable a été agressée le 10 novembre. L’Union rapporte une condamnation à quatre ans de prison, dont un avec sursis probatoire. Repère communal approximatif ; aucun nom ni domicile n’est indiqué.","source_url":"https://www.lunion.fr/id840892/article/2026-11-18/une-plaie-de-12-cm-4-ans-de-prison-apres-cette-agression-villers-cotterets"},
  {"id":-490,"type":"Vol simple","incident_date":"2026-11-16","address":"La Neuville-lès-Dorengt (02) — repère communal","latitude":49.9777,"longitude":3.6791,"description":"Un fourgon d’un supermarché a été volé peu après 3 h le 16 novembre. Il a été retrouvé calciné le même matin près de Grougis ; des pièces auraient été démontées. Une enquête de gendarmerie est en cours. Un seul signalement regroupe cette affaire. Repère communal approximatif du lieu du vol.","source_url":"https://www.la-thierache.fr/fourgon-vole-neuville-dorengt-incendie/"},
  {"id":-491,"type":"Vol simple","incident_date":"2026-11-10","address":"Esquéhéries (02) — repère communal","latitude":49.9834,"longitude":3.7474,"description":"Une voiture a été dérobée entre minuit et 1 h dans la nuit du 9 au 10 novembre. Sa propriétaire a été informée le 13 novembre qu’elle avait été retrouvée calcinée à quelques kilomètres, selon L’Aisne nouvelle. Affaire distincte de l’intrusion dans un salon le 8 novembre. Repère communal approximatif, sans adresse privée.","source_url":"https://www.aisnenouvelle.fr/id759628/article/2026-11-15/vols-de-vehicules-et-cambriolages-en-serie-en-thierache-encore-une-alfa-romeo"},
  {"id":-450,"type":"Trafic de stupéfiants","incident_date":"2026-09-14","address":"Secteur d’Oyonnax (01) — repère communal","latitude":46.259,"longitude":5.657,"description":"Un réseau de vente d’héroïne utilisant des rendez-vous sur des chemins forestiers à Échallon et Samognat a été démantelé. Deux hommes ont été condamnés, selon Le Progrès. Date des interpellations ; enquête commencée avant septembre. Le point ne localise pas un lieu de vente. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/09/19/trafic-d-heroine-le-reseau-albanais-ronaldo-a-nouveau-demantele"},
  {"id":-451,"type":"Dégradation","incident_date":"2026-09-15","address":"Bourg-en-Bresse (01) — secteur Reyssouze, repère communal","latitude":46.205,"longitude":5.225,"description":"Un homme a été interpellé après avoir été photographié en train de crever des pneus. Plusieurs véhicules auraient été visés les jours précédents ; leur nombre n’est pas établi dans l’article du Progrès. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/09/16/un-serial-creveur-de-pneus-interpelle-en-flagrant-delit-a-bourg-en-bresse"},
  {"id":-452,"type":"Agression physique","incident_date":"2026-09-15","address":"Bourg-en-Bresse (01) — repère communal","latitude":46.205,"longitude":5.225,"description":"Une femme a dénoncé des coups portés par son ex-compagnon et présenté un certificat de 21 jours d’ITT. Un suspect a été interpellé puis déféré, selon Le Progrès. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/09/18/un-homme-interpelle-pour-des-coups-et-des-menaces-sur-son-ex-compagne"},
  {"id":-453,"type":"Cambriolage","incident_date":"2026-09-22","address":"Châtillon-sur-Chalaronne (01) — repère communal","latitude":46.12,"longitude":4.956,"description":"Dans la nuit du 21 au 22 septembre, un bureau de tabac a été attaqué à la voiture-bélier, selon Le Progrès. Une enquête pour vol aggravé a été rapportée par FC Radio. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/archives/2026/24-09"},
  {"id":-454,"type":"Cambriolage","incident_date":"2026-09-23","address":"Replonges (01) — repère communal","latitude":46.31,"longitude":4.879,"description":"Dans la nuit du 22 au 23 septembre, un tabac-presse a été attaqué à la voiture-bélier. Le parquet a ouvert une enquête pour vol aggravé, distincte de l’affaire de Châtillon-sur-Chalaronne, selon FC Radio. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.fc-radio.website-radio.com/news/2-bureaux-de-tabac-attaques-a-la-voiture-belier-1542"},
  {"id":-455,"type":"Cambriolage","incident_date":"2026-09-29","address":"Caserne des pompiers — Ambérieux-en-Dombes (01), repère communal","latitude":45.999,"longitude":4.902,"description":"La caserne a été attaquée dans la nuit du 28 au 29 septembre avec une voiture-bélier préalablement volée. Du matériel de secours a été dérobé et le véhicule ensuite incendié, selon Le Progrès. Ces faits sont regroupés en une affaire. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/09/29/la-caserne-de-pompiers-attaquee-avec-une-voiture-belier-incendiee-ensuite"},
  {"id":-456,"type":"Incendie volontaire","incident_date":"2026-10-04","address":"Montrevel-en-Bresse (01) — secteur rue Bresse-Cocagne, repère communal","latitude":46.336,"longitude":5.129,"description":"Une bâtisse inhabitée a brûlé en pleine nuit. Le Progrès présente l’incendie comme volontaire tout en précisant qu’une enquête sur son origine est en cours. Aucune victime n’est rapportée. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/04/un-incendie-volontaire-ravage-une-batisse-inhabitee-a-montrevel-en-bresse"},
  {"id":-457,"type":"Dégradation","incident_date":"2026-10-06","address":"Secteur du lycée Carriat — Bourg-en-Bresse (01)","latitude":46.197376,"longitude":5.223058,"description":"Des dégradations d’établissements scolaires ont été constatées pendant les rassemblements lycéens. Un arrêté préfectoral mentionne notamment quatorze interpellations près du lycée Carriat. La responsabilité individuelle et le détail des dégâts restent à établir. Repère du site public ; emplacement précis de la scène non confirmé.","source_url":"https://www.senspo.fr/gouvernement/prefets/recueil/ain-01-2026-560-special-24-octobre-2026"},
  {"id":-458,"type":"Agression physique","incident_date":"2026-10-06","address":"Oyonnax (01) — repère communal","latitude":46.259,"longitude":5.657,"description":"Des tirs de mortiers et jets de projectiles ont été constatés pendant les rassemblements lycéens, selon l’arrêté préfectoral du 6 octobre. La source ne précise pas le bilan propre à cet épisode. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://politique.pappers.fr/commune/document/4b8ef6b6565b72060ea05c2af8c02917"},
  {"id":-459,"type":"Agression physique","incident_date":"2026-10-16","address":"Parking du centre commercial Cap Émeraude — Bourg-en-Bresse (01)","latitude":46.22053,"longitude":5.2435,"description":"Trois agents de sécurité ont été frappés en intervenant pour secourir une femme violentée sur le parking, selon Le Progrès. Des ITT de sept et dix jours ont été rapportées pour les agents. Repère du site public ; emplacement précis de la scène non confirmé.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/20/des-agents-de-securite-frappes-en-venant-au-secours-d-une-femme-violentee"},
  {"id":-460,"type":"Cambriolage","incident_date":"2026-10-17","address":"Centre d’incendie et de secours — Oyonnax (01)","latitude":46.26803,"longitude":5.66299,"description":"Dans la nuit du 16 au 17 octobre, du matériel de désincarcération estimé à environ 70 000 euros a été volé dans la caserne. Des suspects ont été interpellés quelques heures plus tard sur l’A40, selon Le Progrès. Repère du site public ; emplacement précis de la scène non confirmé.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/20/cambriolage-a-la-caserne-d-oyonnax-le-materiel-vole-estime-a-plusieurs-dizaines-de-milliers-d-euros"},
  {"id":-461,"type":"Agression physique","incident_date":"2026-10-17","address":"Bourg-en-Bresse (01) — repère communal","latitude":46.205,"longitude":5.225,"description":"Lors d’une manifestation, des tirs tendus de mortiers ont visé les forces de l’ordre. Des policiers et manifestants ont été blessés, selon un arrêté préfectoral. La fiche regroupe cet épisode sans attribuer les blessures à un auteur déterminé. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.senspo.fr/gouvernement/prefets/recueil/ain-01-2026-560-special-24-octobre-2026"},
  {"id":-462,"type":"Dégradation","incident_date":"2026-10-19","address":"Boutique Orange, place du 8-Mai-1945 — Ambérieu-en-Bugey (01), repère communal","latitude":45.958,"longitude":5.358,"description":"La vitrine du commerce a été fracassée dans la nuit du 18 au 19 octobre. Trois suspects ont été interpellés à l’intérieur. Le Progrès précise que la tentative de vol a échoué : la fiche recense les dégâts matériels. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/19/amberieu-trois-cambrioleurs-pris-en-flagrant-delit-apres-avoir-fracasse-la-vitrine-d-orange"},
  {"id":-463,"type":"Cambriolage","incident_date":"2026-10-19","address":"Entreprise Soquet — Ambérieu-en-Bugey (01), repère communal","latitude":45.958,"longitude":5.358,"description":"Des métaux et du matériel professionnel ont été dérobés dans un entrepôt pendant la nuit du 18 au 19 octobre. Quatre hommes ont été interpellés à Lyon puis condamnés, selon Le Progrès. Affaire distincte de la boutique Orange. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/27/ils-volent-a-amberieu-et-sont-interpelles-a-lyon-une-bande-condamnee"},
  {"id":-464,"type":"Menaces","incident_date":"2026-10-22","address":"Tabac-presse, Grande Rue — Attignat (01), repère communal","latitude":46.289,"longitude":5.163,"description":"Deux hommes masqués ont menacé une employée et dévalisé un tabac-presse. Aucune arme n’a été exhibée selon Le Progrès ; la fiche n’est donc pas présentée comme un vol à main armée. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/23/deux-hommes-ont-devalise-le-tabac-presse-en-menacant-une-employee-a-attignat"},
  {"id":-465,"type":"Agression physique","incident_date":"2026-10-28","address":"Belley (01) — secteur Clos Morcel, repère communal","latitude":45.759,"longitude":5.688,"description":"Une rixe a nécessité une importante intervention de gendarmerie. Une enquête judiciaire a été ouverte. Aucun blessé n’était rapporté par Le Progrès ; les violences alléguées contre la police municipale n’étaient pas confirmées par les autorités. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/10/29/rixe-et-violences-urbaines-coup-de-chaud-a-belley"},
  {"id":-466,"type":"Cambriolage","incident_date":"2026-10-31","address":"Jasseron (01) — secteur Bénonnières, repère communal","latitude":46.213,"longitude":5.325,"description":"Deux maisons voisines ont été cambriolées et des bijoux dérobés, selon Le Progrès. Le 31 octobre est la date de découverte rapportée, et non l’heure ou le jour confirmé de chaque intrusion. Les deux logements sont regroupés sans adresse privée. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/01/plusieurs-cambriolages-ont-eu-lieu-a-jasseron-et-marboz"},
  {"id":-467,"type":"Agression physique","incident_date":"2026-10-31","address":"Belley (01) — secteur Clos Morcel, repère communal","latitude":45.759,"longitude":5.688,"description":"De nouveaux incidents comprenant des jets de pierres contre les forces de l’ordre ont été rapportés par Le Progrès pour le 31 octobre. Épisode distinct de la rixe du 28 octobre. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/archives/2026/01-11"},
  {"id":-468,"type":"Car-jacking","incident_date":"2026-11-04","address":"Saint-Denis-en-Bugey (01) — repère communal","latitude":45.95,"longitude":5.329,"description":"Une voiture a été volée après la prise des clés dans un garage. Le propriétaire, accroché à une portière pour arrêter les voleurs, a été traîné puis projeté au sol. Un auteur a été condamné, selon Le Progrès. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/10/le-proprietaire-traine-sur-plusieurs-metres-il-est-condamne-pour-un-vol-de-voiture"},
  {"id":-469,"type":"Trafic de stupéfiants","incident_date":"2026-11-06","address":"Valserhône (01) — repère communal","latitude":46.108,"longitude":5.825,"description":"Les gendarmes ont repéré une transaction présumée devant un PMU. Un homme a été interpellé avec notamment 20 grammes de cocaïne puis condamné, selon Le Progrès. Date de l’interpellation. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/10/sorti-de-prison-depuis-trois-semaines-il-est-interpelle-avec-20-grammes-de-cocaine"},
  {"id":-470,"type":"Cambriolage","incident_date":"2026-11-10","address":"Jasseron (01) — repère communal","latitude":46.213,"longitude":5.325,"description":"Pendant qu’une femme demandait son chemin à une habitante, un homme est entré par une fenêtre et a dérobé son sac, selon Le Progrès. Les gendarmes ont commencé leur enquête. Fait distinct des cambriolages découverts le 31 octobre. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/11/jasseron-une-maison-cambriolee-par-un-couple-sans-scrupule"},
  {"id":-471,"type":"Agression physique","incident_date":"2026-11-10","address":"Bourg-en-Bresse (01) — repère communal","latitude":46.205,"longitude":5.225,"description":"Une femme a été blessée au cou avec un couteau dans une cuisine commune d’un foyer. Des témoins sont intervenus et le suspect a été interpellé. Trois jours d’ITT ont été rapportés par Le Progrès. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/13/une-femme-recoit-un-coup-de-couteau-dans-un-foyer-de-bourg-en-bresse"},
  {"id":-472,"type":"Cambriolage","incident_date":"2026-11-16","address":"Bijouterie Garel, centre commercial Cap Émeraude — Bourg-en-Bresse (01)","latitude":46.22053,"longitude":5.2435,"description":"Dans la nuit du 15 au 16 novembre, des malfaiteurs ont découpé le rideau métallique et brisé des vitrines avant d’emporter des bijoux. Ils ont pris la fuite avec un complice et échappé aux policiers, selon Le Progrès. Repère du site public ; emplacement précis de la scène non confirmé.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/17/trois-malfaiteurs-echappent-a-la-police-apres-un-cambriolage-de-bijouterie-a-bourg-en-bresse"},
  {"id":-425,"type":"Vol avec violence","incident_date":"2026-09-03","address":"Chelles (77) — secteur avenue Foch, repère communal","latitude":48.883,"longitude":2.592,"description":"Un jeune homme a été frappé et sa chaîne arrachée avenue Foch, selon Le Parisien. Une condamnation pour deux vols avec violence est rapportée. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/une-femme-de-80-ans-accepte-de-leur-payer-un-sandwich-les-deux-jeunes-lui-arrachent-son-collier-12-09-2026-QWBAA6ABWJACNHAY5Y4QBC6BEU.php"},
  {"id":-426,"type":"Vol avec violence","incident_date":"2026-09-06","address":"Chelles (77) — secteur boulevard Alsace-Lorraine, repère communal","latitude":48.883,"longitude":2.592,"description":"Une octogénaire a été victime d’un vol de collier à l’arraché. Un suspect a été rattrapé par des commerçants puis condamné, selon la presse. Fait distinct du vol du 3 septembre. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/une-femme-de-80-ans-accepte-de-leur-payer-un-sandwich-les-deux-jeunes-lui-arrachent-son-collier-12-09-2026-QWBAA6ABWJACNHAY5Y4QBC6BEU.php"},
  {"id":-427,"type":"Homicide","incident_date":"2026-09-13","address":"La Brosse-Montceaux (77) — repère communal","latitude":48.3449,"longitude":3.0191,"description":"Une femme de 94 ans a été tuée par arme à feu. Son mari a appelé les policiers pour annoncer les faits avant son interpellation et son hospitalisation, selon Le Parisien. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/a-92-ans-il-tue-sa-femme-de-94-ans-et-le-chat-puis-tente-de-se-suicider-mais-son-arme-senraye-14-09-2026-MESIQ7327BB6PE5JOEV4CFMA7Q.php"},
  {"id":-428,"type":"Trafic de stupéfiants","incident_date":"2026-09-17","address":"Villeparisis (77) — repère communal","latitude":48.943,"longitude":2.616,"description":"À la suite d’un contrôle routier, des stupéfiants et un fusil à pompe ont été saisis dans une affaire de livraisons présumées. Deux hommes ont été jugés, selon Le Parisien. Date du contrôle ; début du trafic non établi. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/je-lai-trouve-en-promenant-mon-chien-un-fusil-a-pompe-et-3-kg-de-drogue-saisis-apres-un-controle-a-villeparisis-22-09-2026-WDRS64ES3BH65AW57NOGYFGWXE.php"},
  {"id":-429,"type":"Agression physique","incident_date":"2026-09-21","address":"Avon (77) — secteur Butte-Montceau, repère communal","latitude":48.405,"longitude":2.721,"description":"Des coups de feu ont provoqué le confinement d’établissements scolaires et d’une crèche. Un suspect a été interpellé ; sa présentation pour tentative d’homicide volontaire était annoncée par le parquet, selon Le Parisien. Aucun homicide consommé rapporté. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/tirs-pres-du-lycee-davon-le-demi-frere-du-jeune-poignarde-interpelle-le-scenario-dune-vengeance-se-precise-23-09-2026-BOVHDVXZXFHDXEM4R62ROMOJR4.php"},
  {"id":-430,"type":"Agression physique","incident_date":"2026-09-23","address":"Meaux (77) — quartier Henri-Dunant, repère communal","latitude":48.96,"longitude":2.888,"description":"Une personne a été agressée à la hachette près d’un commerce du quartier Henri-Dunant. Trois suspects ont été interpellés après une fuite dans un véhicule volé, selon Le Parisien. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/meaux-77100/meaux-une-personne-agressee-a-la-hache-dans-un-commerce-les-suspects-interpelles-apres-une-course-poursuite-avec-la-police-24-09-2026-KJSDZHZPSNDHFD4OM4YL4SRX24.php"},
  {"id":-431,"type":"Vol simple","incident_date":"2026-09-23","address":"Chessy (77) — repère communal","latitude":48.878,"longitude":2.763,"description":"Un homme a été interpellé en flagrant délit de vol de courrier. Il a reconnu rechercher des chèques pour les falsifier et a été condamné, selon Ouest-France citant La Marne. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.ouest-france.fr/ile-de-france/chessy-77700/il-volait-du-courrier-apres-le-passage-du-facteur-et-encaissait-les-cheques-trouves-un-trentenaire-condamne-7f12dcfe-bd87-11f1-9431-be07b240dff0"},
  {"id":-432,"type":"Incendie volontaire","incident_date":"2026-10-02","address":"Lycée Henri-Moissan — Meaux (77)","latitude":48.95871,"longitude":2.87506,"description":"Des poubelles en feu ont été projetées contre les accès du lycée, causant d’importants dégâts. Trois mineurs ont été déférés, notamment pour destruction par moyen dangereux, selon le parquet cité par Le Parisien. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/trois-mineurs-deferes-apres-lincendie-du-lycee-henri-moissan-a-meaux-un-quatrieme-toujours-recherche-06-10-2026-ZPM5R7HFMVCJHA75S6ZI5SBJRY.php"},
  {"id":-433,"type":"Agression physique","incident_date":"2026-10-06","address":"Secteur du groupe scolaire Bickart — Chelles (77)","latitude":48.88356,"longitude":2.588525,"description":"Un père de famille a été grièvement blessé au couteau devant l’école Bickart après un différend de stationnement, selon La Dépêche citant Le Parisien. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.ladepeche.fr/2026/10/09/on-a-dabord-cru-quil-avait-pris-un-coup-de-poing-laltercation-pour-une-place-de-parking-a-la-sortie-de-lecole-primaire-degenere-un-pere-de-famille-13592787.php"},
  {"id":-434,"type":"Agression physique","incident_date":"2026-10-07","address":"Lycée Camille-Claudel — Pontault-Combault (77)","latitude":48.787405,"longitude":2.59949,"description":"Un tir de mortier dirigé vers le lycée a légèrement blessé trois lycéennes et un surveillant. Un adolescent a été interpellé, selon Le Parisien. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/seine-et-marne-le-tir-de-mortier-dun-adolescent-avait-blesse-trois-lyceennes-et-un-surveillant-08-10-2026-WDDXUGWZYVCBLKGHJP7S67FIII.php"},
  {"id":-435,"type":"Dégradation","incident_date":"2026-10-09","address":"Lycée Martin-Luther-King — Bussy-Saint-Georges (77)","latitude":48.838993,"longitude":2.719296,"description":"Des vitres du lycée ont été brisées. Deux adolescents scolarisés dans un établissement voisin ont été identifiés puis interpellés, selon Le Parisien. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/des-eleves-du-prive-venus-casser-dans-le-public-deux-ados-dun-lycee-catholique-interpelles-en-seine-et-marne-16-10-2026-ZAYEDHT3XFEF5MWXPZIXEOOI3E.php"},
  {"id":-436,"type":"Agression physique","incident_date":"2026-10-14","address":"Lycée Martin-Luther-King — Bussy-Saint-Georges (77)","latitude":48.838993,"longitude":2.719296,"description":"Des tirs de mortiers sur le parvis ont fait douze blessés légers, dont une élève hospitalisée. Trois suspects ont été interpellés, selon Le Parisien. Épisode distinct des dégradations du 9 octobre. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/mouvement-lyceen-12-eleves-blesses-apres-des-tirs-de-mortier-devant-le-lycee-martin-luther-king-de-bussy-saint-georges-14-10-2026-DQTO5MKUYJHT3AS4DUHVDECRBU.php"},
  {"id":-437,"type":"Agression physique","incident_date":"2026-10-14","address":"Lycée Jehan-de-Chelles — Chelles (77)","latitude":48.888584,"longitude":2.61264,"description":"Des tirs de mortiers à l’intérieur du lycée ont provoqué une panique puis l’évacuation des élèves, selon Le Parisien. Aucun décès n’est rapporté. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/des-tirs-de-mortiers-a-linterieur-de-quatre-lycees-en-deux-jours-en-seine-et-marne-une-eleve-blessee-et-hospitalisee-15-10-2026-Q5TGPPQ3WJD6VAZOTBJEEVP4WQ.php"},
  {"id":-438,"type":"Agression physique","incident_date":"2026-10-15","address":"Mitry-Mory (77) — secteur lycée Honoré-de-Balzac, repère communal","latitude":48.977,"longitude":2.617,"description":"Des tirs de mortiers ont été signalés dans le secteur du lycée Honoré-de-Balzac, avec intervention policière, selon Le Parisien. Le lieu précis et le bilan propre à cet établissement ne sont pas établis dans le texte accessible. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/des-tirs-de-mortiers-a-linterieur-de-quatre-lycees-en-deux-jours-en-seine-et-marne-une-eleve-blessee-et-hospitalisee-15-10-2026-Q5TGPPQ3WJD6VAZOTBJEEVP4WQ.php"},
  {"id":-439,"type":"Dégradation","incident_date":"2026-10-18","address":"Bailly-Romainvilliers (77) — mairie et police municipale, repère communal","latitude":48.847,"longitude":2.823,"description":"Dans la nuit du 17 au 18 octobre, les locaux de la police municipale et de la mairie ont été dégradés : vitrages et équipements ont été visés, selon Le Parisien. Les deux sites sont regroupés en une fiche. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/violences-urbaines-la-mairie-et-la-police-municipale-de-bailly-romainvilliers-prises-pour-cibles-19-10-2026-NKU3VB2JKNB6HL7UQJAEHGQPTQ.php"},
  {"id":-440,"type":"Agression physique","incident_date":"2026-10-18","address":"Champs-sur-Marne (77) — repère communal","latitude":48.853,"longitude":2.602,"description":"Dans la nuit du 17 au 18 octobre, des policiers ont été visés par des tirs de mortiers et ont dû attendre des renforts, selon un arrêté préfectoral. Aucun décès n’y est indiqué. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://panneau-pocket.s3.gra.perf.cloud.ovh.net/source/sign_pdf/1495870086ae49e36606c76.89363438-1793367606.pdf"},
  {"id":-441,"type":"Agression physique","incident_date":"2026-10-19","address":"Noisiel (77) — secteur cours des Roches, repère communal","latitude":48.854,"longitude":2.628,"description":"Des barricades et des tirs de mortiers ont visé des policiers intervenant après une altercation. Deux jeunes ont ensuite été condamnés, selon Le Parisien. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/tirs-de-mortiers-sur-les-policiers-a-noisiel-deux-jeunes-de-19-ans-condamnes-26-10-2026-FP3XCJLL3JGO5ALBQIEWJK3SZE.php"},
  {"id":-442,"type":"Agression physique","incident_date":"2026-10-20","address":"Dammarie-les-Lys (77) — repère communal","latitude":48.515,"longitude":2.635,"description":"Dans la soirée du 19 au 20 octobre, des policiers ont essuyé des tirs de mortiers. Aucun blessé n’est rapporté par Le Parisien. Fait distinct des violences de Noisiel. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/violences-urbaines-en-seine-et-marne-les-policiers-vises-par-des-tirs-de-mortiers-a-noisiel-et-dammarie-les-lys-20-10-2026-FWW43DGXSZGTTDBZ5E5XTV2HHQ.php"},
  {"id":-443,"type":"Agression physique","incident_date":"2026-10-20","address":"Place Gallieni, abords de la gare — Melun (77)","latitude":48.5277,"longitude":2.6554,"description":"Un homme a reçu un coup de couteau au visage lors d’une rixe entre vendeurs à la sauvette, place Gallieni. Deux suspects ont été interpellés à Paris et une enquête a été ouverte, selon Le Parisien. Repère des abords de la gare ; emplacement précis de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/une-balafre-de-20-cm-au-visage-violente-rixe-entre-vendeurs-a-la-sauvette-pres-de-la-gare-de-melun-21-10-2026-4FBL23QW2ZHQ5LXQ2MNHNXJZLY.php"},
  {"id":-444,"type":"Cambriolage","incident_date":"2026-10-24","address":"Gressy (77) — repère communal","latitude":48.965,"longitude":2.675,"description":"Une maison a été cambriolée. Deux adolescents ont été interpellés après une poursuite à laquelle ont participé des habitants et le maire, selon Le Parisien. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.leparisien.fr/seine-et-marne-77/le-maire-les-habitants-et-la-police-traquent-deux-cambrioleurs-pendant-30-minutes-dans-un-village-de-seine-et-marne-27-10-2026-NIMKWHHMMNFAPC4GDADO5HULWA.php"},
  {"id":-445,"type":"Homicide","incident_date":"2026-10-30","address":"Secteur rue Richelieu — Mitry-Mory (77)","latitude":48.96,"longitude":2.588,"description":"Un homme de 22 ans a été tué par plusieurs tirs de fusil d’assaut, selon le parquet cité par Le Parisien. La police judiciaire est chargée de l’enquête ; le mobile reste à établir. Repère approximatif de la voie, lieu exact des tirs non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/seine-et-marne-un-trafiquant-de-drogue-presume-tue-au-fusil-dassaut-a-mitry-mory-31-10-2026-GCPGGXZNLNELPGQRGANAKI6BQI.php"},
  {"id":-446,"type":"Agression physique","incident_date":"2026-11-09","address":"Lycée Jehan-de-Chelles — Chelles (77)","latitude":48.888584,"longitude":2.61264,"description":"Un mortier a explosé pendant un cours. Le lycéen initialement poursuivi a été relaxé le 13 novembre après un témoignage l’innocentant, selon Le Parisien. La fiche relate l’incident sans attribuer les faits à cette personne. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/tir-de-mortier-en-plein-cours-de-maths-a-chelles-un-lyceen-de-18-ans-relaxe-apres-un-temoignage-surprise-13-11-2026-EAH3RTJZSBEB7KBQIFOCTOYBRQ.php"},
  {"id":-447,"type":"Agression physique","incident_date":"2026-11-10","address":"Lycée Gaston-Bachelard — Chelles (77)","latitude":48.8833,"longitude":2.61273,"description":"Une élue a reçu une bouteille contenant de l’essence devant le lycée. Une enquête pour tentative d’homicide volontaire a été ouverte, selon Le Parisien. Aucun homicide consommé n’est rapporté. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/chelles-une-elue-regionale-visee-par-une-bouteille-dessence-devant-un-lycee-et-porte-plainte-10-11-2026-3ZKEJF2K4ND4BMCRURHXEUDK3U.php"},
  {"id":-448,"type":"Agression physique","incident_date":"2026-11-10","address":"Lycée René-Descartes — Champs-sur-Marne (77)","latitude":48.84438,"longitude":2.585309,"description":"Un policier a été percuté par un adolescent en trottinette lors d’une interpellation près du lycée. Une fracture du bras et trente jours d’ITT ont été rapportés par Le Parisien. La qualification définitive reste à établir. Repère de l’établissement public ; emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/un-ado-de-13-ans-en-trottinette-percute-un-policier-et-lui-casse-le-bras-pres-du-lycee-descartes-a-champs-sur-marne-11-11-2026-HO5AISO7NVF67JVMM5XDZK3ZOA.php"},
  {"id":-449,"type":"Homicide","incident_date":"2026-11-18","address":"Neufmoutiers-en-Brie (77) — repère communal","latitude":48.7689,"longitude":2.8303,"description":"Dans la nuit du 17 au 18 novembre, une jeune femme a été tuée par balle. Son compagnon ou ex-compagnon présumé a ensuite été retrouvé mort à Serris. Une enquête a été ouverte, selon le procureur cité par la presse. Un seul homicide est recensé. Repère communal approximatif ; emplacement exact non publié.","source_url":"https://www.estrepublicain.fr/faits-divers-justice/2026/11/19/neufmoutiers-en-brie-un-jeune-homme-de-18-ans-tue-sa-petite-amie-avant-de-se-suicider"},
  {"id":-424,"type":"Cambriolage","incident_date":"2026-11-18","address":"Nantes (Loire-Atlantique) — repère communal","latitude":47.2184,"longitude":-1.5536,"description":"Une boulangerie a été cambriolée dans la nuit du 17 au 18 novembre : un tiroir-caisse a été emporté. Un suspect a été interpellé à proximité, selon Presse Océan. Repère communal, sans localisation du commerce.","source_url":"https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/faits-divers/"},
  {"id":-423,"type":"Menaces","incident_date":"2026-10-01","address":"Lycée François-Villon, avenue Pierre-de-Félice, Beaugency (45)","latitude":47.786365,"longitude":1.62025,"description":"Une vidéo tournée lors du blocus du lycée a conduit le parquet à ouvrir une enquête préliminaire pour apologie du terrorisme, selon Le Parisien. Trois mineurs ont ensuite été placés en garde à vue, selon l’AFP. Il s’agit de soupçons faisant l’objet d’investigations, sans condamnation établie par ces sources. Repère du lycée, emplacement exact de la scène non confirmé.","source_url":"https://www.leparisien.fr/loiret-45/loiret-des-lyceens-chantent-un-morceau-de-rap-faisant-reference-a-mohamed-merah-et-salah-abdeslam-le-parquet-ouvre-une-enquete-06-10-2026-5V7O6VILGVH7BBJVEK5IDP3AWY.php"},
  {"id":-416,"type":"Agression physique","incident_date":null,"address":"Campus universitaire d’Orléans-La Source — repère de secteur","latitude":47.84361,"longitude":1.93444,"description":"Une série de violences, tentatives d’extorsion et une agression sexuelle ont fait l’objet de plaintes, selon les informations policières relayées par ICI Orléans le 25 septembre 2026. Les plaintes ont été déposées entre le 18 et le 20 septembre ; les dates individuelles des faits ne sont pas établies ici. Repère du campus, sans désigner de résidence ou de bâtiment précis.","source_url":"https://www.shango.media/france-info-une-douzaine-de-plaintes-deposees-apres-des-agressions-sur-le-campus-de-luniversite-dorleans-11882132"},
  {"id":-417,"type":"Cambriolage","incident_date":"2026-10-01","address":"Rue de la République — Orléans (45)","latitude":47.90399,"longitude":1.90433,"description":"Un magasin de la rue de la République a été pillé le 1er octobre, selon un arrêté de la préfecture du Loiret reproduit par Pappers. Repère du secteur de la rue : le commerce et le numéro exact ne sont pas identifiés dans la source consultée.","source_url":"https://politique.pappers.fr/commune/document/dbc27a0189657528ab7e804d86b452fa"},
  {"id":-418,"type":"Dégradation","incident_date":"2026-10-17","address":"Centre-ville d’Orléans (45) — repère de secteur","latitude":47.9028,"longitude":1.9074,"description":"La mairie confirme des dégradations de vitrines et d’équipements publics, des feux de poubelles, des tirs de mortiers et des affrontements lors de la journée du 17 octobre. Cette fiche regroupe plusieurs incidents. Repère approximatif du centre-ville, qui ne désigne aucun commerce particulier.","source_url":"https://www.orleans.fr/fileadmin/news/document/orleans/20261022_arretes_municipaux/2026VOARR0624.pdf"},
  {"id":-419,"type":"Accident","incident_date":"2026-11-01","address":"Avenue de Trévise, secteur du pont Joffre — Orléans (45)","latitude":47.89451,"longitude":1.89696,"description":"Un piéton et son chien sont morts après avoir été percutés sur un passage piéton. Le parquet rapporte une enquête pour homicide routier et une fuite du conducteur ; un suspect a été placé en détention provisoire. Repère de l’avenue près du pont Joffre : le passage piéton exact n’est pas confirmé.","source_url":"https://www.leparisien.fr/loiret-45/un-pieton-et-son-chien-tues-sur-la-route-a-orleans-un-homme-interpelle-apres-avoir-provoque-un-second-accident-04-11-2026-WFYPPGOQINAMBIKIVNDQMNXNGA.php"},
  {"id":-420,"type":"Agression physique","incident_date":"2026-11-05","address":"Orléans (45) — établissement scolaire non précisé","latitude":47.9028,"longitude":1.9074,"description":"Le ministère de l’Intérieur rapporte qu’un personnel de l’Éducation nationale a été blessé à la tête par un tir de mortier à Orléans le 5 novembre. Repère communal approximatif : l’établissement n’est pas nommé dans le communiqué et ce point ne permet pas de le localiser.","source_url":"https://www.interieur.gouv.fr/actualites/communiques-de-presse/bilan-de-mobilisation-lyceenne-et-de-journee-nationale-daction-du-5-novembre-2026"},
  {"id":-421,"type":"Alerte communale","incident_date":"2026-11-12","address":"Lycée Voltaire, 3 avenue Voltaire — Orléans (45)","latitude":47.836522,"longitude":1.94002,"description":"Des tirs de mortiers d’artifice ont été signalés au lycée Voltaire le 12 novembre, entraînant sa fermeture le lendemain, selon Orléans Actualité citant ICI. Aucun blessé n’est précisé pour cet établissement dans la source consultée. Repère du lycée, emplacement précis des tirs inconnu.","source_url":"https://orleans-actualite.fr/orleans-lycees-fermes-tirs-mortiers/"},
  {"id":-422,"type":"Alerte communale","incident_date":"2026-11-12","address":"Lycée Benjamin-Franklin — Orléans (45)","latitude":47.91114,"longitude":1.9108,"description":"Des tirs de mortiers d’artifice ont été signalés au lycée Benjamin-Franklin le 12 novembre, entraînant sa fermeture le lendemain, selon Orléans Actualité citant ICI. Aucun blessé n’est précisé pour cet établissement dans la source consultée. Repère du lycée, emplacement précis des tirs inconnu.","source_url":"https://orleans-actualite.fr/orleans-lycees-fermes-tirs-mortiers/"},
  {"id":-414,"type":"Vol simple","incident_date":"2026-11-14","address":"Puylaroque (82)","latitude":44.25244,"longitude":1.61068,"description":"Environ 300 mètres de câbles téléphoniques ont été arrachés dans la nuit du 13 au 14 novembre. Un suspect est poursuivi pour vol avec dégradation et recel, selon le communiqué du parquet relayé par La Dépêche. Repère communal.","source_url":"https://www.ladepeche.fr/2026/11/17/trois-departements-300-metres-de-cables-voles-en-tarn-et-garonne-des-armes-dans-la-maison-la-traque-des-gendarmes-sacheve-ce-mardi-au-tribunal-13656552.php"},
  {"id":-415,"type":"Menaces","incident_date":null,"address":"Le Raincy (93)","latitude":48.89916,"longitude":2.52298,"description":"Des menaces de mort visant un chef d’établissement ont été découvertes le 16 novembre lors d’une enquête. Une plainte a été déposée et la police recherche leurs auteurs, selon le parquet cité par Le Parisien. La date d’envoi des messages n’est pas précisée. Repère communal.","source_url":"https://www.leparisien.fr/seine-saint-denis-93/le-buter-ainsi-que-son-chien-le-proviseur-du-lycee-rene-cassin-au-raincy-porte-plainte-apres-des-menaces-de-mort-sur-snapchat-17-11-2026-JOLGPDWTTJDHDB6KDZRJKV3G4U.php"},
  {"id":-380,"type":"Cambriolage","incident_date":"2026-09-10","address":"26 rue des Champs-Élysées, Grenoble (38)","latitude":45.178833,"longitude":5.707973,"description":"Une entrée par effraction dans un appartement a été suivie de l’interpellation de deux suspects porteurs de stupéfiants, selon Le Dauphiné Libéré. Le logement est soupçonné de servir au stockage de drogue. Repère à l’adresse publiée, sans indication du logement dans l’immeuble.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/11/grenoble-deux-suspects-arretes-en-possession-de-drogue-apres-avoir-fracture-l-entree-d-un-appartement","incident_time":"20:30"},
  {"id":-381,"type":"Agression physique","incident_date":"2026-09-16","address":"Boulevard Gambetta, Grenoble (38)","latitude":45.186756,"longitude":5.724237,"description":"Un automobiliste a été frappé et aspergé de gaz lacrymogène ; une chaîne et ses clés ont été dérobées, selon Le Dauphiné Libéré. Repère de la rue : le point exact de l’agression n’est pas précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/16/le-proprietaire-d-une-porsche-agresse-en-pleine-rue","incident_time":"00:30"},
  {"id":-382,"type":"Agression physique","incident_date":"2026-09-20","address":"Carrefour des avenues Edmond-Esmonin et Marie-Reynoard, Grenoble (38)","latitude":45.159143,"longitude":5.728824,"description":"Un adolescent a été blessé par balle à une jambe après des tirs signalés à ce carrefour, selon Le Dauphiné Libéré. Un étui de munition a été découvert sur place. Repère du carrefour indiqué par la source.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/20/un-blesse-par-balle-dans-le-quartier-de-la-villeneuve","incident_time":"17:30"},
  {"id":-383,"type":"Trafic de stupéfiants","incident_date":"2026-09-22","address":"60 rue Léon-Jouhaux, quartier Abbaye-Jouhaux, Grenoble (38)","latitude":45.17769,"longitude":5.742786,"description":"La police a saisi près de 11 kg de stupéfiants et de l’argent dans un appartement de stockage, selon Le Dauphiné Libéré. Deux suspects ont été interpellés. Repère à l’adresse publiée : il s’agit du lieu de perquisition, sans localisation précise d’un point de vente.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/25/isere-grenoble-pres-de-11-kilos-de-produits-stupefiants-saisis-dans-un-appartement-nourrice-a-l-abbaye-jouhaux"},
  {"id":-384,"type":"Vol simple","incident_date":"2026-09-28","address":"Grenoble — lieu initial non précisé, Grenoble (38)","latitude":45.1885,"longitude":5.7245,"description":"Un camping-car volé a été localisé grâce à son traceur, puis intercepté après sa fuite vers Champ-sur-Drac, selon Radio ISA. Le lieu du vol n’est pas précisé. Repère communal approximatif, qui ne correspond pas au lieu d’interception.","source_url":"https://www.radioisa.com/news/grenoble-il-essaie-de-voler-un-camping-car-mais-est-rattrape-par-la-police-4182"},
  {"id":-385,"type":"Trafic de stupéfiants","incident_date":"2026-10-05","address":"Quartier Mistral — repère de secteur, Grenoble (38)","latitude":45.170644,"longitude":5.702499,"description":"Une opération visant le réseau du quartier Mistral a abouti à onze interpellations et à la saisie de plus de 150 kg de produits dans l’agglomération, selon Le Dauphiné Libéré. Ce bilan concerne plusieurs communes. Repère approximatif du quartier ; les adresses des saisies ne sont pas établies par la source accessible.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/06/isere-metropole-de-grenoble-trafic-de-drogue-gros-coup-de-filet-dans-le-reseau-mistral-38-avec-le-renfort-du-raid"},
  {"id":-386,"type":"Dégradation","incident_date":"2026-10-06","address":"Tribunal administratif, 2 place de Verdun, Grenoble (38)","latitude":45.188662,"longitude":5.73108,"description":"Une caméra a été détériorée, une fenêtre brisée et une inscription portée sur la porte du tribunal, selon un arrêté préfectoral reproduit par Pappers. Repère de l’établissement, sans identification de chaque élément endommagé.","source_url":"https://politique.pappers.fr/commune/document/dff5ca629ac9553e2ccb17ee7ce6f8d2"},
  {"id":-387,"type":"Agression physique","incident_date":"2026-10-07","address":"Abords du lycée Champollion, 1 cours La Fontaine, Grenoble (38)","latitude":45.187793,"longitude":5.725087,"description":"Un homme est poursuivi pour un tir de mortier présumé sur un policier et participation à un attroupement avec une arme, selon Le Dauphiné Libéré. Les responsabilités restent soumises à la justice. Repère des abords du lycée, emplacement exact non précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/09/suspecte-d-un-tir-de-mortier-sur-un-policier-un-homme-renvoye-devant-le-tribunal"},
  {"id":-388,"type":"Agression physique","incident_date":"2026-10-09","address":"Abords du lycée André-Argouges, 61 rue Léon-Jouhaux, Grenoble (38)","latitude":45.175462,"longitude":5.744568,"description":"Des tirs de mortiers ont visé un véhicule de police près du lycée, selon un arrêté préfectoral reproduit par Pappers. Repère de l’établissement ; point exact des tirs non précisé.","source_url":"https://politique.pappers.fr/commune/document/ea64daffd6284a32bb44ca6113322916"},
  {"id":-389,"type":"Incendie volontaire","incident_date":"2026-10-09","address":"Abords du lycée Vaucanson, 27 rue Anatole-France, Grenoble (38)","latitude":45.172245,"longitude":5.708461,"description":"Des feux de poubelles aux abords du lycée ont nécessité une intervention et un confinement, selon un arrêté préfectoral reproduit par Pappers. Repère de l’établissement ; emplacement précis des départs de feu non indiqué.","source_url":"https://politique.pappers.fr/commune/document/ea64daffd6284a32bb44ca6113322916"},
  {"id":-390,"type":"Agression physique","incident_date":"2026-10-09","address":"Abords du lycée Champollion, 1 cours La Fontaine, Grenoble (38)","latitude":45.187793,"longitude":5.725087,"description":"Des tirs de mortiers d’artifice ont été signalés aux abords du lycée, selon un arrêté préfectoral reproduit par Pappers. Repère de l’établissement, sans localisation précise des tirs ni victime établie dans cet extrait.","source_url":"https://politique.pappers.fr/commune/document/ea64daffd6284a32bb44ca6113322916"},
  {"id":-391,"type":"Agression physique","incident_date":"2026-10-09","address":"Abords du lycée Guynemer, 56 avenue Marcelin-Berthelot, Grenoble (38)","latitude":45.170749,"longitude":5.731966,"description":"Une assistante d’éducation au portail a été visée par des tirs de mortiers ; une poubelle a été incendiée, selon un arrêté préfectoral reproduit par Pappers. Repère de l’établissement.","source_url":"https://politique.pappers.fr/commune/document/ea64daffd6284a32bb44ca6113322916"},
  {"id":-392,"type":"Agression physique","incident_date":"2026-10-12","address":"Abords du lycée Louise-Michel, 30 rue Louise-Michel, Grenoble (38)","latitude":45.16861,"longitude":5.707773,"description":"Des tirs de mortiers ont visé la direction et des personnels ; un agent a été atteint sans être blessé, selon un arrêté préfectoral reproduit par Pappers. Des feux de poubelles sont également rapportés. Repère des abords de l’établissement.","source_url":"https://politique.pappers.fr/commune/document/8a42842505c5d72bdabc6fde93979c27"},
  {"id":-393,"type":"Agression physique","incident_date":"2026-10-12","address":"Abords du lycée Vaucanson, 27 rue Anatole-France, Grenoble (38)","latitude":45.172245,"longitude":5.708461,"description":"Des affrontements et tirs de mortiers visant les forces de l’ordre ont nécessité l’intervention des CRS et le confinement des élèves, selon un arrêté préfectoral reproduit par Pappers. Repère des abords de l’établissement.","source_url":"https://politique.pappers.fr/commune/document/8a42842505c5d72bdabc6fde93979c27"},
  {"id":-394,"type":"Agression physique","incident_date":"2026-10-14","address":"Rue Casimir-Brenier, Grenoble (38)","latitude":45.191796,"longitude":5.718198,"description":"Une jeune femme a subi un vol de sac à l’arraché ; son accompagnateur a été frappé. Trois suspects ont été interpellés, selon Le Dauphiné Libéré. Repère de la rue, point exact non précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/14/trois-suspects-arretes-apres-une-agression","incident_time":"01:45"},
  {"id":-395,"type":"Dégradation","incident_date":"2026-10-17","address":"Hôtel de ville, boulevard Jean-Pain, Grenoble (38)","latitude":45.186785,"longitude":5.736167,"description":"Des vitres et accès de l’hôtel de ville ont été endommagés lors des violences du 17 octobre, selon la préfecture de l’Isère. Repère du bâtiment, éléments précis non localisés.","source_url":"https://www.isere.gouv.fr/Actualites/Espace-presse/Communiques-de-presse/Manifestations-du-17-octobre-La-prefete-de-l-Isere-condamne-fermement-les-violences-et-pillages/%28theme%29/125"},
  {"id":-396,"type":"Dégradation","incident_date":"2026-10-17","address":"Rectorat, place Bir-Hakeim, Grenoble (38)","latitude":45.188607,"longitude":5.736728,"description":"Le rectorat a été pris pour cible et a subi des dégradations de vitres et d’accès, selon la préfecture de l’Isère. Repère du bâtiment.","source_url":"https://www.isere.gouv.fr/Actualites/Espace-presse/Communiques-de-presse/Manifestations-du-17-octobre-La-prefete-de-l-Isere-condamne-fermement-les-violences-et-pillages/%28theme%29/125"},
  {"id":-397,"type":"Incendie volontaire","incident_date":"2026-10-17","address":"Secteur de l’arrêt de tram Alsace-Lorraine, Grenoble (38)","latitude":45.189526,"longitude":5.719387,"description":"La préfecture rapporte un important incendie de bâtiment au niveau de l’arrêt de tram Alsace-Lorraine dans son bilan des feux d’origine criminelle. Repère du secteur de l’arrêt ; le bâtiment exact n’est pas désigné dans le communiqué.","source_url":"https://www.isere.gouv.fr/Actualites/Espace-presse/Communiques-de-presse/Manifestations-du-17-octobre-La-prefete-de-l-Isere-condamne-fermement-les-violences-et-pillages/%28theme%29/125"},
  {"id":-398,"type":"Cambriolage","incident_date":"2026-10-17","address":"Librairie Momie Mangas, 12 Grande Rue, Grenoble (38)","latitude":45.19207,"longitude":5.728606,"description":"La librairie a été pillée le 17 octobre. Grenoble Mag rapporte la condamnation, le 4 novembre, d’un participant à dix-huit mois de prison dont six avec sursis probatoire. La date de cette fiche est celle du pillage. Repère à l’adresse du commerce publiée.","source_url":"https://www.grenoblemag.com/article/3593/grenoble-un-homme-condamne-a-18-mois-de-prison-apres-le-pillage-de-momie-manga"},
  {"id":-399,"type":"Agression physique","incident_date":"2026-10-21","address":"Rue de Narvik, près du jardin Hoche, Grenoble (38)","latitude":45.18301,"longitude":5.728042,"description":"Un homme aurait été extrait de sa voiture et frappé à coups de crosse par plusieurs individus ; le véhicule a ensuite été incendié, selon Le Dauphiné Libéré. Repère de la rue, lieu exact non précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/21/ils-l-assomment-a-coups-de-crosse-avant-d-incendier-sa-voiture","incident_time":"04:30"},
  {"id":-400,"type":"Dégradation","incident_date":"2026-10-24","address":"Carrefour City, 31 cours Jean-Jaurès, Grenoble (38)","latitude":45.187485,"longitude":5.719116,"description":"Des individus ont tenté de pénétrer dans le commerce pendant des dégradations et tentatives de pillage. Un homme a brandi une arme, possiblement factice, pour les repousser. Grenoble Mag rapporte l’ouverture d’une enquête préliminaire. Repère du commerce ; la nature de l’arme et les responsabilités ne sont pas établies.","source_url":"https://www.grenoblemag.com/article/3522/grenoble-il-brandit-une-arme-pour-empecher-des-casseurs-d-entrer-dans-un-carrefour-city-une-enquete-ouverte"},
  {"id":-401,"type":"Dégradation","incident_date":"2026-10-25","address":"Gare routière, place de la Gare, Grenoble (38)","latitude":45.192845,"longitude":5.714029,"description":"Un car transportant des militants RN a été attaqué par des individus cagoulés et ses vitres brisées, sans blessé signalé. Le parquet a confirmé une enquête pour violences aggravées et destruction de bien, selon Grenoble Mag. Repère de la gare routière, emplacement précis du car non indiqué.","source_url":"https://www.grenoblemag.com/article/3523/grenoble-un-car-de-militants-rn-attaque-avant-le-depart-pour-le-congres-d-orleans","incident_time":"05:00"},
  {"id":-402,"type":"Vol à main armée","incident_date":"2026-10-27","address":"Rue Général-Rambaud, Grenoble (38)","latitude":45.182236,"longitude":5.720483,"description":"Un passant a été frappé et blessé aux poignets avec un couteau pour lui dérober son sac, qui contenait son téléphone et ses moyens de paiement, selon les informations policières relayées par Le Dauphiné Libéré. Repère de la rue, point exact non précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/27/un-passant-roue-de-coups-et-blesse-a-coups-de-couteau-par-des-voleurs","incident_time":"02:30"},
  {"id":-403,"type":"Dégradation","incident_date":"2026-10-31","address":"Secteur place Gustave-Rivet et grands boulevards, Grenoble (38)","latitude":45.182001,"longitude":5.727936,"description":"Grenoble Mag rapporte des jets de projectiles, tirs de mortiers, feux de poubelles et dégradations de banques, assurances et caméras dans plusieurs rues. Repère du secteur où les tensions ont commencé ; cette fiche regroupe la journée, sans attribuer toutes les dégradations à la place.","source_url":"https://www.grenoblemag.com/article/3560/grenoble-19-interpellations-11-policiers-blesses-et-de-nouvelles-violences-apres-la-manifestation"},
  {"id":-404,"type":"Incendie volontaire","incident_date":"2026-11-04","address":"Portail du lycée Vaucanson, 27 rue Anatole-France, Grenoble (38)","latitude":45.172245,"longitude":5.708461,"description":"Des poubelles ont été incendiées contre le portail entre 7 h et 9 h, entraînant l’évacuation puis la fermeture de l’établissement, selon Le Dauphiné Libéré. Repère de l’établissement, à proximité de son accès.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/04/feux-de-poubelles-tirs-de-mortiers-sur-des-etablissements-interpellations-nouvelle-matinee-agitee-devant-les-lycees"},
  {"id":-405,"type":"Agression physique","incident_date":"2026-11-04","address":"Abords du lycée Louise-Michel, 30 rue Louise-Michel, Grenoble (38)","latitude":45.16861,"longitude":5.707773,"description":"Des tirs de mortiers et jets de pierres ont suivi un incendie de poubelles. Une interpellation pour des tirs présumés sur des CRS est rapportée par Le Dauphiné Libéré. Repère des abords du lycée.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/04/feux-de-poubelles-tirs-de-mortiers-sur-des-etablissements-interpellations-nouvelle-matinee-agitee-devant-les-lycees"},
  {"id":-406,"type":"Incendie volontaire","incident_date":"2026-11-04","address":"Abords du lycée Champollion, 1 cours La Fontaine, Grenoble (38)","latitude":45.187793,"longitude":5.725087,"description":"Un feu de poubelle allumé devant le lycée a été éteint par un membre du personnel, selon Le Dauphiné Libéré. Repère des abords de l’établissement, point exact du feu non précisé.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/04/feux-de-poubelles-tirs-de-mortiers-sur-des-etablissements-interpellations-nouvelle-matinee-agitee-devant-les-lycees"},
  {"id":-407,"type":"Dégradation","incident_date":"2026-11-05","address":"Grenoble — lieux des dégradations non précisés, Grenoble (38)","latitude":45.1885,"longitude":5.7245,"description":"La préfecture rapporte une vitrine bancaire et une caméra dégradées, ainsi que des tirs de mortiers vers les forces de l’ordre en marge de la manifestation. Le communiqué ne situe pas les établissements visés. Repère communal approximatif ; ce point n’identifie aucun commerce particulier.","source_url":"https://www.isere.gouv.fr/index.php/Actualites/Espace-presse/Communiques-de-presse/Journee-nationale-d-action-du-jeudi-5-novembre-2026"},
  {"id":-408,"type":"Agression physique","incident_date":"2026-11-06","address":"Foire d’automne, Alpexpo, avenue d’Innsbruck, Grenoble (38)","latitude":45.15511,"longitude":5.73633,"description":"Un homme a été blessé à la tête avec une bouteille en verre après être intervenu dans un différend à la Foire d’automne, selon Grenoble Mag. Repère du site Alpexpo ; le stand ou bar exact n’est pas localisé.","source_url":"https://www.grenoblemag.com/article/3604/grenoble-un-homme-blesse-a-coups-de-bouteille-a-la-foire-d-automne-d-alpexpo"},
  {"id":-409,"type":"Dégradation","incident_date":"2026-11-07","address":"Grenoble — parcours de manifestation et grands boulevards, Grenoble (38)","latitude":45.1885,"longitude":5.7245,"description":"La préfecture rapporte des vitrines brisées et des tirs de mortiers visant notamment un commerce, une agence notariale, un bar-tabac, des policiers et des riverains. Repère communal approximatif : les établissements et les points de tir ne sont pas précisément situés dans le communiqué.","source_url":"https://www.isere.gouv.fr/index.php/Actualites/Espace-presse/Communiques-de-presse/Bilan-des-manifestations-du-samedi-7-novembre-2026"},
  {"id":-410,"type":"Dégradation","incident_date":"2026-11-09","address":"Muséum, 1 rue Dolomieu, Grenoble (38)","latitude":45.188075,"longitude":5.735159,"description":"Deux vitres ont été brisées à l’aide d’une pierre, déclenchant l’alarme, selon Grenoble Mag. Aucun vol n’a été constaté ; l’intention de cambrioler reste indéterminée. Repère du muséum, sans localisation des fenêtres endommagées.","source_url":"https://www.grenoblemag.com/article/3615/grenoble-deux-vitres-brisees-au-museum-la-police-intervient-en-pleine-nuit","incident_time":"22:45"},
  {"id":-411,"type":"Agression physique","incident_date":"2026-11-16","address":"Lycée Vaucanson, 27 rue Anatole-France, Grenoble (38)","latitude":45.172245,"longitude":5.708461,"description":"Des tirs de mortiers ont été déclenchés dans les locaux du lycée ; cinq élèves ont été touchés selon Grenoble Mag, qui relaie Actu.fr. La direction a annoncé un dépôt de plainte. Les responsabilités restent à établir. Repère de l’établissement, salle exacte non précisée.","source_url":"https://www.grenoblemag.com/article/3692/grenoble-cinq-eleves-touches-par-des-tirs-de-mortiers-au-lycee-vaucanson","incident_time":"10:00"},
  {"id":-412,"type":"Vol simple","incident_date":null,"address":"Fontaine des Enfants du Drac, parc Paul-Mistral, Grenoble (38)","latitude":45.18528,"longitude":5.73833,"description":"Le vol d’une couronne métallique de la fontaine a été découvert début novembre et rendu public le 9 novembre 2026. La Ville annonce une plainte et le retrait provisoire de l’ouvrage, selon Grenoble Actualité. Date du vol inconnue. Repère approximatif du parc : l’emplacement exact de la fontaine n’a pas été confirmé.","source_url":"https://grenoble-actualite.fr/grenoble-fontaine-enfants-drac-vol/"},
  {"id":-413,"type":"Menaces","incident_date":null,"address":"Grenoble — établissement non confirmé, Grenoble (38)","latitude":45.1885,"longitude":5.7245,"description":"Le parquet a annoncé le 13 novembre 2026 une enquête pour menace et intimidation après le signalement d’une proviseure. La date exacte des propos n’est pas établie et leur auteur n’est pas identifié, selon Grenoble Mag. Repère communal approximatif ; aucun établissement ni auteur n’est désigné par ce point.","source_url":"https://www.grenoblemag.com/article/3671/menaces-contre-une-proviseure-a-grenoble-l-auteur-n-est-pas-identifie-l-accusation-visant-un-elu-lfi-s-effrite"},
  {"id":-375,"type":"Trafic de stupéfiants","incident_date":"2026-11-09","address":"Patio du centre commercial des Époisses, Besançon (25)","latitude":47.22241,"longitude":5.97491,"description":"Des ventes de stupéfiants ont été observées sous le patio du centre commercial des Époisses, selon les informations policières relayées par maCommune.info. Une personne interpellée a reconnu les ventes. Repère du centre commercial ; le point précis sous le patio n’est pas indiqué.","source_url":"https://www.macommune.info/besancon-un-jeune-vendeur-de-cocaine-interpelle-a-planoise/"},
  {"id":-376,"type":"Trafic de stupéfiants","incident_date":"2026-11-08","address":"Rue du Refuge, Besançon (25)","latitude":47.25536,"longitude":6.023051,"description":"La police a observé des échanges de stupéfiants sur un parking derrière une résidence de la rue du Refuge, puis procédé à une interpellation, selon maCommune.info. Repère de la rue : la résidence et le parking exacts ne sont pas précisés par la source.","source_url":"https://www.macommune.info/un-adolescent-de-17-ans-interpelle-en-flagrant-delit-de-vente-de-stupefiants-a-besancon/"},
  {"id":-377,"type":"Trafic de stupéfiants","incident_date":"2026-09-14","address":"Rue Professeur Haag, Besançon (25)","latitude":47.246205,"longitude":6.004881,"description":"À la suite de renseignements de riverains, une perquisition dans les caves d’un immeuble de la rue Professeur Haag a permis de découvrir des stupéfiants, selon L’Est Républicain. Il s’agit d’un lieu de stockage signalé dans une enquête sur un trafic, sans point de vente établi à cette adresse. Repère de la rue, immeuble non précisé.","source_url":"https://www.estrepublicain.fr/faits-divers-justice/2026/09/21/plus-de-4-kg-de-drogue-saisis-suite-a-des-renseignements-transmis-par-des-riverains"},
  {"id":-378,"type":"Trafic de stupéfiants","incident_date":"2026-10-12","address":"Rue des Fossés, Melun (77)","latitude":48.540884,"longitude":2.659009,"description":"Une perquisition dans un logement de la rue des Fossés a permis de saisir du cannabis, du matériel de conditionnement et de l’argent liquide dans une affaire de revente, selon Le Parisien. La source situe la perquisition dans cette rue, sans établir le lieu exact des ventes. Repère de la rue, logement non précisé.","source_url":"https://www.leparisien.fr/seine-et-marne-77/trafic-de-cannabis-en-plein-centre-ville-de-melun-a-21-ans-il-cachait-15-200-euros-en-liquide-chez-lui-15-10-2026-IJJB65DO3BHMBD3QPLLA47KSYY.php"},
  {"id":-379,"type":"Trafic de stupéfiants","incident_date":"2026-09-08","address":"Secteur place Saint-Clément, Mâcon (71)","latitude":46.297913,"longitude":4.821496,"description":"Des ventes de cannabis ont été constatées près de l’aire de jeux derrière l’église Saint-Clément, selon Mâcon Infos. La surveillance, commencée le 4 août, s’est poursuivie jusqu’au 8 septembre 2026 ; la date retenue correspond à ce dernier jour. Deux personnes ont été condamnées le 27 octobre. Repère du secteur de la place, emplacement précis des transactions non établi.","source_url":"https://www.macon-infos.com/fr/faits-divers/94-macon/51267-macon-trafic-de-drogue-des-milliers-de-transactions-a-st-clement-pendant-un-mois-deux-dealers-condamnes"},
  {"id":-372,"type":"Agression physique","incident_date":"2026-11-16","address":"Lyon (69)","latitude":45.764,"longitude":4.8357,"description":"Un agent de sécurité a été blessé à la gare de la Part-Dieu et transporté à l’hôpital. La SNCF confirme une plainte. Une enquête cherche à identifier l’auteur présumé. Repère communal.","source_url":"https://www.lyonmag.com/article/154967/lyon-un-agent-de-securite-agresse-a-la-gare-de-la-part-dieu-son-agresseur-en-fuite"},
  {"id":-373,"type":"Cambriolage","incident_date":"2026-11-16","incident_time":"19:00","address":"Les Fins (25)","latitude":47.077,"longitude":6.631,"description":"Une habitation a fait l’objet d’une effraction en l’absence de son occupant, selon Radio Plein Air. Le cambriolage a été signalé vers 19 h. Repère communal.","source_url":"https://pleinair.net/actualites/item/22229-les-fins-cambriolage-dans-une-habitation"},
  {"id":-374,"type":"Cambriolage","incident_date":"2026-11-14","address":"La Seyne-sur-Mer (83)","latitude":43.103,"longitude":5.879,"description":"La BAC est intervenue pour un cambriolage au cours de la nuit du 14 novembre, selon le bilan syndical relayé par Var Actu. L’article ne précise pas le bilan des interpellations pour cette seule affaire. Repère communal.","source_url":"https://www.varactu.fr/nuit-tendue-pour-les-policiers-a-la-seyne-sur-mer-quatre-personnes-interpellees/"},
  {"id":-360,"type":"Homicide","incident_date":"2026-11-15","address":"Les Abymes (971)","latitude":16.271,"longitude":-61.505,"description":"Une fusillade dans la nuit du 14 au 15 novembre a fait un mort et plusieurs blessés. Le parquet a confirmé les faits. Repère communal.","source_url":"https://www.leparisien.fr/guadeloupe-971/guadeloupe-fusillade-en-marge-dune-soiree-privee-un-mort-et-au-moins-trois-blesses-15-11-2026-UTKQMVTM3BAPXPOAIVE52IKVSI.php"},
  {"id":-361,"type":"Homicide","incident_date":"2026-11-14","address":"La Courneuve (93)","latitude":48.932,"longitude":2.397,"description":"Le parquet de Bobigny a ouvert une enquête pour homicide volontaire aggravé après la découverte du corps d’une femme. Le 14 novembre correspond à la découverte. La date du décès reste à établir. Repère communal.","source_url":"https://www.ladepeche.fr/2026/11/15/seine-saint-denis-trois-personnes-placees-en-garde-a-vue-apres-la-decouverte-du-cadavre-dune-femme-dune-cinquantaine-dannees-dans-un-garage-automobile-13653790.php"},
  {"id":-362,"type":"Agression physique","incident_date":"2026-11-13","address":"Saint-Joseph (974)","latitude":-21.378,"longitude":55.619,"description":"Un conducteur de bus a été blessé lors d’une agression. L’intercommunalité a confirmé les faits et annoncé le dépôt d’une plainte par le transporteur. Repère communal.","source_url":"https://www.linfo.re/la-reunion/faits-divers/saint-joseph-un-chauffeur-de-bus-violemment-agresse-apres-avoir-demande-a-un-passager-d-arreter-de-fumer"},
  {"id":-365,"type":"Agression physique","incident_date":"2026-11-16","address":"Toulouse (31)","latitude":43.581,"longitude":1.416,"description":"Un homme a été grièvement blessé par balle dans le quartier de Papus. Le mobile reste à établir. Repère approximatif dans la commune.","source_url":"https://www.ladepeche.fr/2026/11/16/un-homme-grievement-blesse-par-quatre-balles-quatrieme-fusillade-en-trois-jours-a-toulouse-13655914.php"},
  {"id":-366,"type":"Agression physique","incident_date":"2026-11-15","address":"Toulouse (31)","latitude":43.622,"longitude":1.416,"description":"Un homme blessé par balle dans le quartier des Sept-Deniers a été hospitalisé. Les enquêteurs cherchent à établir le mobile. Repère approximatif dans la commune.","source_url":"https://www.ladepeche.fr/2026/11/16/il-gare-son-scooter-devant-chez-lui-et-se-fait-tirer-dessus-a-toulouse-un-homme-blesse-par-balles-apres-un-week-end-marque-par-les-fusillades-13654913.php"},
  {"id":-367,"type":"Agression physique","incident_date":"2026-11-15","address":"Rennes (35)","latitude":48.111,"longitude":-1.68,"description":"Plusieurs personnes ont été blessées à l’arme blanche le même après-midi dans le quartier du Blosne. Deux victimes ont déposé plainte. Le lien entre les faits reste à établir. Repère communal.","source_url":"https://www.leparisien.fr/faits-divers/trois-agressions-au-couteau-en-quelques-heures-a-rennes-les-enqueteurs-explorent-la-piste-dun-reglement-de-comptes-sur-fond-de-narcotrafic-16-11-2026-5NHTCLLN3FCSDLZJTLD4QS4YMA.php"},
  {"id":-368,"type":"Agression physique","incident_date":"2026-11-14","address":"Toulouse (31)","latitude":43.572,"longitude":1.405,"description":"Un homme a été frappé puis blessé par balle dans le quartier de Bellefontaine. Une enquête distincte a été ouverte. Repère approximatif dans la commune.","source_url":"https://www.ladepeche.fr/2026/11/15/un-jeune-homme-tue-par-balles-a-toulouse-ses-amis-lont-conduit-a-purpan-dans-une-voiture-criblee-dimpacts-le-ou-les-tireurs-en-fuite-13653523.php"},
  {"id":-371,"type":"Dégradation","incident_date":"2026-11-15","address":"Valros (34)","latitude":43.421,"longitude":3.365,"description":"Une explosion a provoqué un incendie et des dégâts matériels sur un site professionnel. Aucun blessé n’a été signalé. La gendarmerie est intervenue. Repère communal.","source_url":"https://www.leparisien.fr/herault-34/un-negociant-en-vins-vise-par-un-engin-explosif-dans-lherault-un-groupe-radical-de-producteurs-revendique-laction-16-11-2026-RMTLKRSKBFE3HHWDHUJ6277UBQ.php"},
  {"id":-369,"type":"Homicide","incident_date":"2026-11-13","address":"Narbonne (11)","latitude":43.184,"longitude":3.004,"description":"Un homme est décédé après avoir été retrouvé grièvement blessé. Le parquet a annoncé une garde à vue pour meurtre. Une autopsie doit préciser les circonstances du décès. Repère communal.","source_url":"https://www.leparisien.fr/faits-divers/narbonne-un-homme-retrouve-lacere-a-la-gorge-dans-une-voiture-une-femme-de-26-ans-placee-en-garde-a-vue-16-11-2026-2XMU244W3NFDRBHFYEHA6CM2BQ.php"},
  {"id":-370,"type":"Homicide","incident_date":"2026-11-13","address":"La Rochelle (17)","latitude":46.16,"longitude":-1.15,"description":"Un homme est décédé à l’hôpital après une agression dans la nuit du 12 au 13 novembre. Deux personnes ont été mises en examen, respectivement pour meurtre et complicité de meurtre. Repère communal.","source_url":"https://www.ouest-france.fr/nouvelle-aquitaine/la-rochelle-17000/un-homme-succombe-a-ses-blessures-a-lhopital-apres-une-agression-a-la-rochelle-deux-suspects-interpelles-47be0bc2-e1b1-11f1-8a68-1e9f9f2c4ff6"},
  {"id":-357,"type":"Agression physique","incident_date":"2026-11-11","address":"Avignon (84)","latitude":43.936,"longitude":4.806,"description":"Deux hommes ont été blessés lors d’une fusillade dans le quartier Monclar. Repère communal.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/11/fusillade-a-avignon-deux-hommes-blesses-par-balles-l-un-d-eux-hospitalise-en-urgence-absolue"},
  {"id":-358,"type":"Homicide","incident_date":"2026-10-28","address":"Saint-François (971)","latitude":16.253,"longitude":-61.277,"description":"Un homme a été tué. Une mise en examen a été annoncée dans la presse locale. Repère communal.","source_url":"https://rci.fm/guadeloupe/infos/Justice/Meurtre-dEnzo-Saint-Francois-un-suspect-mis-en-examen-et-place-en-detention"},
  {"id":-359,"type":"Cambriolage","incident_date":"2026-11-09","address":"Sioniac (19)","latitude":44.979,"longitude":1.815,"description":"Une habitante a été retenue dans son logement lors d’un cambriolage dans la nuit du 8 au 9 novembre. Repère communal.","source_url":"https://correzeactu.com/actualites/sioniac-une-femme-de-87-ans-sequestree-lors-d-un-cambriolage"},
  {"id":-355,"type":"Agression physique","incident_date":"2026-11-13","address":"Versailles (78)","latitude":48.803,"longitude":2.126,"description":"Un vice-président d’université a été agressé dans les locaux de la présidence. Le parquet a ouvert une enquête pour violences avec arme. Repère communal.","source_url":"https://www.uvsq.fr/communique-du-professeur-loic-josseran-president-de-luniversite-de-versailles-saint-quentin-en-yvelines"},
  {"id":-356,"type":"Agression physique","incident_date":"2026-11-14","address":"Rougé (44)","latitude":47.782,"longitude":-1.446,"description":"Un homme a été grièvement blessé par balle lors d’une altercation. Les circonstances font l’objet d’investigations. Repère communal.","source_url":"https://www.ouest-france.fr/societe/faits-divers/la-descente-en-pleine-nuit-vire-au-reglement-de-compte-un-blesse-par-arme-a-feu-a-rouge-pres-de-chateaubriant-90d01536-e052-11f1-9a29-f4bab172af08"},
  {"id":-353,"type":"Alerte communale","incident_date":"2026-10-29","address":"Brézilhac (11)","latitude":43.154,"longitude":2.111,"description":"La mairie signale des tentatives d’intrusion dans des logements et appelle à la vigilance.","source_url":"https://app.panneaupocket.com/ville/887267225-brezilhac-11270"},
  {"id":-354,"type":"Alerte communale","incident_date":"2026-10-13","address":"Darnieulles (88)","latitude":48.199,"longitude":6.348,"description":"La mairie appelle à la vigilance après un vol signalé dans le véhicule d’un artisan.","source_url":"https://app.panneaupocket.com/ville/1587576406-darnieulles-88390?panneau=1568552053"},
  {"id":-343,"type":"Alerte communale","incident_date":"2026-11-02","address":"Vosne-Romanée (21)","latitude":47.161,"longitude":4.954,"description":"La mairie appelle à la vigilance après plusieurs cambriolages signalés dans la commune. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/173623280-vosne-romanee-21700?panneau=742225624"},
  {"id":-344,"type":"Alerte communale","incident_date":"2026-11-06","address":"Maraye-en-Othe (10)","latitude":48.16,"longitude":3.871,"description":"Un avis appelle à la vigilance après des cambriolages récents dans le secteur. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/1161130801-maraye-en-othe-10160?panneau=1328336347"},
  {"id":-345,"type":"Alerte communale","incident_date":"2026-11-12","address":"Bard-lès-Époisses (21)","latitude":47.517,"longitude":4.209,"description":"La commune relaie une alerte après un vol par ruse signalé dans le secteur de Semur-en-Auxois. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/1075341472-bard-les-epoisses-21460?panneau=1171548882"},
  {"id":-346,"type":"Alerte communale","incident_date":"2026-11-03","address":"Savigny-lès-Beaune (21)","latitude":47.063,"longitude":4.819,"description":"La commune relaie une alerte de la gendarmerie sur une hausse des cambriolages en Côte-d’Or et dans le secteur. Date de mise à jour de l’avis. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/1698947022-savigny-les-beaune-21420?panneau=748459722"},
  {"id":-347,"type":"Alerte communale","incident_date":"2026-11-08","address":"Moulins-le-Carbonnel (72)","latitude":48.374,"longitude":-0.024,"description":"La mairie signale des tentatives de cambriolage et des vols de véhicules dans la commune. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/1447884592-moulins-le-carbonnel-72130"},
  {"id":-348,"type":"Alerte communale","incident_date":"2026-11-04","address":"Brézilhac (11)","latitude":43.154,"longitude":2.111,"description":"La mairie signale plusieurs tentatives de cambriolage et un cambriolage survenu le 3 novembre. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/887267225-brezilhac-11270?panneau=2133648527"},
  {"id":-349,"type":"Alerte communale","incident_date":"2026-11-09","address":"Dammartin-Marpain (39)","latitude":47.279,"longitude":5.519,"description":"La mairie appelle à la vigilance après plusieurs cambriolages signalés par la gendarmerie dans les communes voisines. Repère de la commune qui diffuse l’alerte.","source_url":"https://app.panneaupocket.com/ville/1204241229-dammartin-marpain-39290?panneau=1290596776"},
  {"id":-350,"type":"Alerte communale","incident_date":"2026-11-09","address":"Dunières (43)","latitude":45.215,"longitude":4.345,"description":"La mairie relaie un appel à la vigilance de la gendarmerie après des cambriolages dans le secteur. Repère de la commune qui diffuse l’alerte.","source_url":"https://station.illiwap.com/index.php/fr/public/43087/actu/gendarmerie-nationale-appel-a-la-vigilance-3-2"},
  {"id":-351,"type":"Alerte communale","incident_date":"2026-11-04","address":"Archigny (86)","latitude":46.674,"longitude":0.652,"description":"La mairie appelle à la vigilance après des signalements locaux et des cambriolages dans les communes voisines. Repère de la commune qui diffuse l’alerte.","source_url":"https://www.mairie-archigny.fr/actualites/1042866"},
  {"id":-352,"type":"Alerte communale","incident_date":"2026-10-30","address":"Salles-sur-Mer (17)","latitude":46.105,"longitude":-1.058,"description":"La mairie appelle à la vigilance après des signalements de repérages et de cambriolages dans le secteur. Repère de la commune qui diffuse l’alerte.","source_url":"https://www.salles-sur-mer.fr/vigilance-reperages-et-cambriolages/"},
  {"id":-335,"type":"Homicide","incident_date":"2026-11-08","address":"Brosses (89)","latitude":47.526,"longitude":3.691,"description":"Une femme a été tuée. Son ancien compagnon est mis en cause dans les informations publiées. Repère communal.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/09/un-psychanalyste-tue-son-ex-compagne-dans-l-yonne-puis-se-suicide-dans-son-cabinet-a-paris"},
  {"id":-336,"type":"Homicide","incident_date":"2026-11-10","address":"Die (26)","latitude":44.754,"longitude":5.371,"description":"Deux personnes ont été retrouvées mortes. Selon les résultats d’autopsie rapportés par la presse, l’hypothèse d’un homicide suivi d’un suicide est privilégiée. Date de découverte. Repère communal.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/12/couple-de-retraites-retrouves-morts-a-die-les-autopsies-confortent-l-hypothese-d-un-homicide-suivi-d-un-suicide"},
  {"id":-337,"type":"Homicide","incident_date":"2026-11-07","address":"Capesterre-Belle-Eau (971)","latitude":16.045,"longitude":-61.565,"description":"Un homme est décédé après une agression. Un suspect a été placé en garde à vue, selon RCI. Repère communal.","source_url":"https://rci.fm/guadeloupe/infos/Faits-divers/Un-homme-dune-quarantaine-dannees-tue-par-arme-blanche-Capesterre-Belle-Eau"},
  {"id":-338,"type":"Homicide","incident_date":"2026-11-07","address":"Fort-de-France (972)","latitude":14.605,"longitude":-61.072,"description":"Une fusillade dans le quartier des Terres-Sainville a fait une morte et une blessée. Repère communal.","source_url":"https://rci.fm/martinique/infos/fais-divers?ak=1_378_4&ile=martinique&page=26&pg=2"},
  {"id":-339,"type":"Homicide","incident_date":"2026-11-02","address":"Le Lamentin (972)","latitude":14.614,"longitude":-61.001,"description":"Un homme a été tué au Lamentin après avoir été enlevé à Fort-de-France, selon RCI. Affaire rendue publique le 2 novembre. Repère communal.","source_url":"https://rci.fm/martinique/infos/fais-divers?ak=1_378_4&ile=martinique&page=26&pg=2"},
  {"id":-340,"type":"Tentative de cambriolage","incident_date":"2026-10-09","address":"Champagne-au-Mont-d’Or (69)","latitude":45.794,"longitude":4.79,"description":"Tentative de cambriolage d’une bijouterie. La gendarmerie a annoncé trois interpellations. Repère communal.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/rhone-trois-individus-interpelles-apres-avoir-tente-de-cambrioler-une-bijouterie-a-l-aide-d-un-outil-derobe-dans-une-caserne-de-sapeurs-pompiers"},
  {"id":-341,"type":"Tentative de cambriolage","incident_date":"2026-10-15","address":"Eydoche (38)","latitude":45.418,"longitude":5.335,"description":"L’agence postale a été ciblée dans la nuit du 14 au 15 octobre. Des dégâts ont été signalés. Repère communal.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/15/c-est-la-deuxieme-fois-en-quatre-mois-que-nous-sommes-cambrioles-le-casse-de-l-agence-postale-avorte"},
  {"id":-342,"type":"Cambriolage","incident_date":"2026-11-13","address":"Saint-Varent (79)","latitude":46.89,"longitude":-0.234,"description":"Cambriolage d’un bar-tabac dans la nuit du 12 au 13 novembre. Repère communal.","source_url":"https://www.ouest-france.fr/faits-divers/cambriolage/"},
  {"id":-324,"type":"Homicide","incident_date":"2026-01-01","address":"Les Arnavaux, Marseille 14e","latitude":43.34,"longitude":5.38,"description":"Un homme a été retrouvé mort dans un véhicule incendié. Date de découverte. Repère approximatif.","source_url":"https://www.tf1info.fr/justice-faits-divers/marseille-narchomicide-un-corps-retrouve-dans-le-coffre-d-une-voiture-incendiee-2416263.html"},
  {"id":-325,"type":"Homicide","incident_date":"2026-01-04","address":"Belsunce, Marseille 1er","latitude":43.299,"longitude":5.377,"description":"Des tirs ont fait un mort et un blessé. Repère approximatif.","source_url":"https://www.leparisien.fr/faits-divers/marseille-des-tirs-en-plein-centre-ville-font-un-mort-et-un-blesse-les-auteurs-en-fuite-04-01-2026-OC5QGBAQONBFDJFPPVU7IW2SKA.php"},
  {"id":-326,"type":"Agression physique","incident_date":"2026-04-01","address":"Quartiers nord, Marseille","latitude":43.348,"longitude":5.373,"description":"Des policiers municipaux ont été visés par des jets de projectiles. Les faits remontent au début d’avril. Le premier du mois sert de date indicative. Repère approximatif.","source_url":"https://www.tf1info.fr/justice-faits-divers/video-tf1-ca-me-fait-mal-au-coeur-des-habitants-de-marseille-decouvrent-les-images-de-policiers-municipaux-caillasses-2438037.html"},
  {"id":-327,"type":"Agression physique","incident_date":"2026-07-01","address":"Marseille","latitude":43.2965,"longitude":5.37,"description":"Un homme a été hospitalisé après une agression lors d’une altercation. Date de publication affichée. Repère approximatif.","source_url":"https://www.leparisien.fr/faits-divers/un-homme-hospitalise-apres-avoir-recu-une-douzaine-de-coups-de-couteau-lors-dune-bagarre-a-marseille-un-suspect-interpelle-01-07-2026-ZQGIPVZW5VAZBNEKWSOJPGPAKE.php"},
  {"id":-328,"type":"Homicide","incident_date":"2026-08-30","address":"Marseille 3e","latitude":43.311,"longitude":5.38,"description":"Une fusillade a fait un mort et quatre blessés. Repère approximatif.","source_url":"https://www.tf1info.fr/justice-faits-divers/marseille-un-homme-ouvre-le-feu-sur-la-terrasse-d-un-bar-a-chicha-rue-d-amiens-un-mort-et-quatre-blesses-2461239.html"},
  {"id":-329,"type":"Tentative de cambriolage","incident_date":"2026-08-31","address":"Campus Orange Massalia, Marseille","latitude":43.309,"longitude":5.369,"description":"Une tentative d’effraction a été signalée dans des locaux d’Orange. Repère approximatif.","source_url":"https://www.leparisien.fr/bouches-du-rhone-13/marseille-un-homme-interpelle-apres-un-vol-par-effraction-dans-les-locaux-dorange-01-09-2026-XKJ2R4IHBJCN7HCOP5XVC2AAJ4.php"},
  {"id":-330,"type":"Homicide","incident_date":"2026-09-10","address":"Marseille 9e","latitude":43.246,"longitude":5.405,"description":"Un homme est décédé après une agression. Une enquête pour homicide volontaire a été ouverte. Repère approximatif.","source_url":"https://www.leparisien.fr/faits-divers/marseille-un-homme-de-27-ans-succombe-a-deux-coups-de-couteau-une-enquete-pour-homicide-volontaire-ouverte-11-09-2026-P5FRSRPUWZC7RP256Q7MXJGZZA.php"},
  {"id":-331,"type":"Agression physique","incident_date":"2026-09-23","address":"Marseille 12e","latitude":43.307,"longitude":5.434,"description":"Un homme a été grièvement blessé par balle. Repère approximatif.","source_url":"https://www.leparisien.fr/bouches-du-rhone-13/il-venait-de-deposer-son-fils-au-stade-un-pere-de-famille-de-27-ans-blesse-par-balle-a-la-tete-a-marseille-23-09-2026-FRKZLV4VQRFZRH6KRULY6CMC44.php"},
  {"id":-332,"type":"Agression physique","incident_date":"2026-10-01","address":"Marseille","latitude":43.2965,"longitude":5.37,"description":"Une femme a été agressée en marge de la mobilisation lycéenne. Elle a porté plainte le lendemain. Repère approximatif.","source_url":"https://www.leparisien.fr/faits-divers/marseille-une-femme-visee-par-un-spray-transforme-en-lance-flammes-artisanal-en-marge-de-la-mobilisation-lyceenne-02-10-2026-G7VCMXIURNGLTPN4HC23YKZT6M.php"},
  {"id":-333,"type":"Homicide","incident_date":"2026-10-27","address":"Marseille 11e","latitude":43.295,"longitude":5.478,"description":"Un homme a été tué lors d’une fusillade. Repère approximatif.","source_url":"https://www.leparisien.fr/faits-divers/marseille-un-homme-de-21-ans-tue-par-des-tirs-de-kalachnikov-sur-un-point-de-deal-du-xie-arrondissement-28-10-2026-UL2ATB32MNC2TMJQBWNMX2PTAY.php"},
  {"id":-334,"type":"Homicide","incident_date":"2026-11-02","address":"La Cayolle, Marseille 9e","latitude":43.226,"longitude":5.416,"description":"Une fusillade lors du tournage d’un clip a fait un mort et un blessé grave. Repère approximatif.","source_url":"https://www.tf1info.fr/justice-faits-divers/marseille-un-mort-et-un-blesse-grave-au-cours-d-une-fusillade-lors-du-tournage-d-un-clip-2473614.html"},
  {"id":-313,"type":"Cambriolage","incident_date":"2026-11-12","address":"Rue de la Paix, Paris 2e (75)","latitude":48.869,"longitude":2.331,"description":"Braquage de la bijouterie De Beers vers 11 h 15. Le parquet a ouvert une enquête pour vol avec arme en bande organisée. Aucun blessé physique signalé.","source_url":"https://www.tf1info.fr/justice-faits-divers/paris-braquage-ce-jeudi-matin-dans-un-bijoutier-de-la-rue-de-la-paix-les-auteurs-en-fuite-2475438.html"},
  {"id":-314,"type":"Cambriolage","incident_date":"2026-09-03","address":"Pauillac (33)","latitude":45.2,"longitude":-0.748,"description":"Vol de matériel d’intervention dans une caserne de pompiers.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/sept-interpellations-apres-une-serie-de-cambriolages-dans-plusieurs-casernes-de-sapeurs-pompiers-en-gironde"},
  {"id":-315,"type":"Cambriolage","incident_date":"2026-09-08","address":"Cagnes-sur-Mer (06)","latitude":43.663,"longitude":7.148,"description":"Vol d’œuvres au musée Auguste-Renoir, rendu public le 8 septembre.","source_url":"https://www.leparisien.fr/faits-divers/cagnes-sur-mer-cambriolage-au-musee-auguste-renoir-au-moins-quatre-oeuvres-volees-08-09-2026-AMU64IHAUFBSNKBEF7EYJXM6QE.php"},
  {"id":-316,"type":"Cambriolage","incident_date":"2026-09-26","address":"Yenne (73)","latitude":45.704,"longitude":5.761,"description":"Vol de matériel dans une caserne de pompiers, dans la nuit du 25 au 26 septembre.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/09/30/plusieurs-dizaines-de-milliers-d-euros-de-prejudice-la-caserne-des-pompiers-de-yenne-cambriolee"},
  {"id":-317,"type":"Cambriolage","incident_date":"2026-10-01","address":"Brest (29)","latitude":48.39,"longitude":-4.49,"description":"Cambriolage de locaux de gendarmerie mobile début octobre. Le jour affiché marque le début du mois à titre indicatif.","source_url":"https://www.ouest-france.fr/faits-divers/cambriolage/"},
  {"id":-318,"type":"Cambriolage","incident_date":"2026-10-22","address":"Valence (26)","latitude":44.933,"longitude":4.892,"description":"Cambriolage d’une bijouterie dans la nuit du 21 au 22 octobre.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/22/la-bijouterie-diamantor-a-ete-frappee-par-un-casse-nocturne-spectaculaire"},
  {"id":-319,"type":"Cambriolage","incident_date":"2026-10-29","address":"Annecy, secteur de Seynod (74)","latitude":45.884,"longitude":6.088,"description":"Plusieurs garages d’une résidence ont été cambriolés dans la nuit du 28 au 29 octobre.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/10/30/garages-fractures-et-velos-voles-dans-la-nuit"},
  {"id":-320,"type":"Cambriolage","incident_date":"2026-11-04","address":"Bressuire, secteur de Noirterre (79)","latitude":46.88,"longitude":-0.411,"description":"Cambriolage d’une épicerie le 4 novembre. Une nouvelle intrusion a été déjouée le 13 novembre.","source_url":"https://www.ouest-france.fr/faits-divers/cambriolage/"},
  {"id":-321,"type":"Cambriolage","incident_date":"2026-11-08","address":"Bernède (32)","latitude":43.674,"longitude":-0.248,"description":"Cambriolage d’un logement entre le 4 et le 8 novembre. Le 8 marque la fin de la période rapportée.","source_url":"https://www.ladepeche.fr/2026/11/09/ils-profitent-de-labsence-des-occupants-pour-derober-des-bijoux-deux-cambriolages-signales-dans-le-gers-13643688.php"},
  {"id":-322,"type":"Cambriolage","incident_date":"2026-11-08","address":"Fourcès (32)","latitude":43.993,"longitude":0.231,"description":"Cambriolage d’un logement et vol de bijoux.","source_url":"https://www.ladepeche.fr/2026/11/09/ils-profitent-de-labsence-des-occupants-pour-derober-des-bijoux-deux-cambriolages-signales-dans-le-gers-13643688.php"},
  {"id":-323,"type":"Cambriolage","incident_date":"2026-11-12","address":"Plaine du Forez (42)","latitude":45.59,"longitude":4.235,"description":"Six cambriolages signalés à Saint-Galmier, Andrézieux-Bouthéon et Saint-Just-Saint-Rambert. Repère de secteur, répartition par commune inconnue.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/13/six-cambriolages-dans-la-plaine-du-forez-les-gendarmes-tirent-la-sonnette-d-alarme"},
  {"id":-309,"type":"Homicide","incident_date":"2026-11-15","address":"Toulouse (31)","latitude":43.6045,"longitude":1.444,"description":"Un homme est décédé après avoir été mortellement blessé. Le parquet a saisi les enquêteurs. Le lieu précis des faits restait à confirmer. Repère communal.","source_url":"https://www.ladepeche.fr/2026/11/15/un-jeune-homme-tue-par-balles-a-toulouse-ses-amis-lont-conduit-a-purpan-dans-une-voiture-criblee-dimpacts-le-ou-les-tireurs-en-fuite-13653523.php"},
  {"id":-310,"type":"Homicide","incident_date":"2026-11-13","address":"Saint-Benoît (974)","latitude":-21.033,"longitude":55.713,"description":"Le parquet a annoncé une enquête pour meurtre après la découverte d’un corps le 13 novembre. La date affichée correspond à la découverte. Repère communal.","source_url":"https://www.zinfos974.com/saint-benoit-un-corps-decouvert-une-enquete-ouverte-pour-meurtre/"},
  {"id":-311,"type":"Homicide","incident_date":"2026-11-11","address":"La Tour-du-Crieu (09)","latitude":43.104,"longitude":1.652,"description":"Une femme a été tuée le 11 novembre. Le parquet de Foix a annoncé l’ouverture d’une enquête pour meurtre aggravé. Repère communal.","source_url":"https://www.ladepeche.fr/2026/11/12/une-femme-de-75-ans-tuee-en-ariege-le-principal-suspect-reconnait-avoir-frappe-la-victime-une-enquete-judiciaire-en-flagrance-ouverte-du-chef-de-13649711.php"},
  {"id":-312,"type":"Homicide","incident_date":"2026-11-02","address":"La Turballe (44)","latitude":47.347,"longitude":-2.508,"description":"Un homme a été retrouvé mort le 2 novembre. Une information judiciaire a été ouverte contre X pour assassinat. La date affichée correspond à la découverte. Repère communal.","source_url":"https://www.leparisien.fr/faits-divers/loire-atlantique-un-homme-de-40-ans-tue-par-arme-a-feu-pres-dune-plage-de-la-turballe-son-corps-decouvert-par-des-promeneurs-04-11-2026-JFYOETNALVEA3AN2BN3HPETIOU.php"},
  {"id":-301,"type":"Homicide","incident_date":"2026-11-13","address":"Charleville-Mézières (08)","latitude":49.77,"longitude":4.72,"description":"Une femme a été tuée. Le parquet a ouvert une enquête pour homicide volontaire. Repère communal.","source_url":"https://www.tf1info.fr/justice-faits-divers/ardennes-une-femme-tuee-dans-un-appartement-de-charleville-mezieres-son-ex-compagnon-en-garde-a-vue-2475851.html"},
  {"id":-302,"type":"Homicide","incident_date":"2026-11-01","address":"Tremblay-en-France (93)","latitude":48.95,"longitude":2.57,"description":"Un homme a été tué. Une enquête pour homicide volontaire a été ouverte. Repère communal.","source_url":"https://www.tf1info.fr/justice-faits-divers/seine-saint-denis-un-homme-de-24-ans-abattu-dans-une-voiture-en-pleine-rue-une-enquete-ouverte-2473351.html"},
  {"id":-303,"type":"Homicide","incident_date":"2026-11-13","address":"Secteur de Largentière (07)","latitude":44.54,"longitude":4.29,"description":"Un homme a été mortellement agressé après un vol présumé. Repère approximatif à l’échelle du secteur.","source_url":"https://www.ledauphine.com/faits-divers-justice/2026/11/13/un-patissier-perd-la-vie-apres-avoir-ete-poignarde-lors-d-un-vol-a-l-arrache-a-largentiere"},
  {"id":-304,"type":"Agression physique","incident_date":"2026-11-01","address":"Lyon (69)","latitude":45.767,"longitude":4.834,"description":"Une personne a été grièvement blessée lors d’une agression rapportée près de l’hôtel de ville. Repère approximatif.","source_url":"https://www.lyonmag.com/article/154672/lyon-une-violente-agression-au-couteau-pres-de-l-hotel-de-ville-une-victime-entre-la-vie-et-la-mort"},
  {"id":-305,"type":"Cambriolage","incident_date":"2026-11-05","address":"Auray (56)","latitude":47.67,"longitude":-2.98,"description":"Cambriolage d’un commerce dans la nuit du 4 au 5 novembre. Repère communal.","source_url":"https://www.ouest-france.fr/faits-divers/cambriolage/"},
  {"id":-306,"type":"Cambriolage","incident_date":"2026-11-12","address":"La Mézière (35)","latitude":48.22,"longitude":-1.75,"description":"Cambriolage d’un magasin de vélos dans la nuit du 11 au 12 novembre. Repère communal.","source_url":"https://www.ouest-france.fr/faits-divers/cambriolage/"},
  {"id":-307,"type":"Car-jacking","incident_date":"2026-10-22","address":"Saint-Romain-en-Gal (69)","latitude":45.53,"longitude":4.86,"description":"Tentative de vol de véhicule avec violences rapportée dans la nuit du 21 au 22 octobre. Repère communal.","source_url":"https://uat-cdn-s-www.leprogres.fr/faits-divers-justice/2026/10/22/tentative-de-car-jacking-violences-et-coups-de-feu-nuit-agitee-dans-le-village-de-saint-romain-en-gal"},
  {"id":-308,"type":"Rodéo urbain","incident_date":"2026-11-08","address":"Chanteloup-les-Vignes (78)","latitude":48.98,"longitude":2.03,"description":"Rodéo motorisé suivi de heurts avec la police, selon la presse locale. Repère communal.","source_url":"https://www.infosyvelines.fr/articles/chanteloup-les-vignes-heurts-police-apres-rodeo-urbain"},
  {"id":-201,"type":"Agression physique","incident_date":"2026-11-04","address":"Évry-Courcouronnes (91)","latitude":48.63,"longitude":2.44,"description":"Agression rapportée dans la nuit. Repère communal, lieu précis de l’agression non établi.","source_url":"https://www.leparisien.fr/essonne-91/evry-un-homme-agresse-a-larme-blanche-dans-la-nuit-son-agresseur-interpelle-04-11-2026-W44IJG2KYVBH7OBNX5SV4W4HTQ.php"},
  {"id":-202,"type":"Alerte communale","incident_date":"2026-09-12","address":"Cursan (33)","latitude":44.8,"longitude":-0.36,"description":"Alerte publiée par la mairie concernant des tentatives de cambriolage dans le secteur.","source_url":"https://www.intramuros.org/cursan/actualites/988416"},
  {"id":-203,"type":"Alerte communale","incident_date":"2026-09-24","address":"Bazougers (53)","latitude":48.02,"longitude":-0.58,"description":"Alerte communale signalant plusieurs cambriolages dans le secteur, sans localisation individuelle.","source_url":"https://www.intramuros.org/bazougers/actualites/999524"},
  {"id":-204,"type":"Cambriolage","incident_date":"2026-11-12","address":"Roanne (42)","latitude":46.04,"longitude":4.07,"description":"Cambriolage rapporté dans l’annexe d’une habitation. Repère communal.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/11/14/un-duo-de-cambrioleurs-interpelle-tous-les-objets-voles-retrouves"},
  {"id":-205,"type":"Car-jacking","incident_date":"2026-03-17","address":"Pont-Évêque (38)","latitude":45.53,"longitude":4.91,"description":"Vol de véhicule sous la menace rapporté par la presse locale. Repère communal.","source_url":"https://www.leprogres.fr/faits-divers-justice/2026/04/05/car-jacking-au-fusil-a-canon-scie-un-quatuor-interpelle"},
  {"id":-206,"type":"Incendie volontaire","incident_date":"2026-11-10","address":"Gymnase Langevin, Étupes (25)","latitude":47.50207,"longitude":6.85425,"description":"Incendie du gymnase. Origine volontaire suspectée dans le cadre de l’enquête.","source_url":"https://www.leparisien.fr/faits-divers/doubs-un-collegien-place-en-garde-a-vue-suspecte-davoir-incendie-un-gymnase-pour-eviter-une-reunion-parents-profs-12-11-2026-CW5FFUCDHZFNZDB66INQJH4X34.php"},
  {"id":-207,"type":"Rodéo urbain","incident_date":"2026-10-29","address":"Les Mureaux (78)","latitude":48.99,"longitude":1.91,"description":"Rodéo motorisé rapporté par la presse locale. Repère communal.","source_url":"https://www.infosyvelines.fr/articles/les-mureaux-rodeo-urbain-interpellation-policiers-2026"},
  {"id":-208,"type":"Trafic de stupéfiants","incident_date":"2026-11-02","address":"Gisors (27)","latitude":49.28,"longitude":1.77,"description":"Opération judiciaire annoncée par la Gendarmerie nationale. La date et la commune correspondent à l’intervention.","source_url":"https://www.gendarmerie.interieur.gouv.fr/gendinfo/criminalite-organisee-et-enquetes/2026/demantelement-d-un-trafic-de-stupefiants-par-les-gendarmes-de-la-compagnie-des-andelys-dans-l-eure"},
  {"id":-209,"type":"Vol simple","incident_date":"2026-11-11","address":"Tarbes (65)","latitude":43.23,"longitude":0.08,"description":"Vol à l’étalage rapporté par la presse locale. Repère communal.","source_url":"https://www.ladepeche.fr/2026/11/13/21-euros-de-nourriture-voles-dans-un-commerce-a-tarbes-lun-des-deux-jeunes-interpelles-avoue-lautre-accuse-son-ami-13650843.php"},
  {
    id: -101,
    type: "Alerte communale",
    incident_date: "2026-11-10",
    address: "Corcieux (88430) · Repère à l’échelle de la commune",
    latitude: 48.1722,
    longitude: 6.87846,
    description: "Vigilance : cambriolages et vols de véhicules après intrusion dans un domicile. La commune relaie un message de la brigade locale de gendarmerie signalant une recrudescence de ces faits dans plusieurs secteurs des Vosges. Le repère ne localise aucun cambriolage individuel.",
    source_url: "https://www.intramuros.org/corcieux/actualites",
  },
  {
    "id": -1,
    "type": "Incendie volontaire",
    "incident_date": "2026-03-19",
    "address": "École élémentaire Pressoir-Prompt, boulevard Kennedy, 91100 Corbeil-Essonnes",
    "latitude": 48.586128,
    "longitude": 2.476928,
    "description": "Incendie criminel rapporté dans la nuit du 18 au 19 mars.",
    "source_url": "https://www.leparisien.fr/essonne-91/corbeil-essonnes-trois-adolescents-arretes-apres-avoir-allume-un-feu-dans-une-ecole-20-03-2026-F5VJVFZE65B4PFTX5MLUMG2WME.php"
  },
  {
    "id": -2,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-01",
    "address": "Lycée Nelson-Mandela, 10 rue Pierre-Vidal-Naquet, Nantes",
    "latitude": 47.208394,
    "longitude": -1.532911,
    "description": "Incendie du hall en marge des manifestations.",
    "source_url": "https://www.tf1info.fr/justice-faits-divers/nantes-trois-personnes-interpellees-apres-l-incendie-du-lycee-nelson-mandela-en-marge-des-manifestations-2473615.html"
  },
  {
    "id": -3,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-02",
    "address": "Complexe sportif Salvador-Allende, rue du Bois-l’Évêque, 77380 Combs-la-Ville",
    "latitude": 48.65733,
    "longitude": 2.57952,
    "description": "Incendie volontaire rapporté vers 3 h 30. Aucun lien établi avec les violences au lycée voisin.",
    "source_url": "https://www.leparisien.fr/seine-et-marne-77/gymnase-incendie-volontairement-a-combs-la-ville-y-a-t-il-un-lien-avec-les-violences-au-lycee-02-10-2026-K3HRRGA3FVHJPP3SFIWQG3TPRQ.php"
  },
  {
    "id": -4,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-02",
    "address": "Collège François-Rabelais, 29 rue Saint-Bernard, 57000 Metz",
    "latitude": 49.09748,
    "longitude": 6.17161,
    "description": "Incendie signalé en soirée. Piste volontaire privilégiée par le parquet.",
    "source_url": "https://www.tf1info.fr/justice-faits-divers/metz-un-college-touche-par-un-incendie-le-preau-et-des-sanitaires-brules-2467796.html"
  },
  {
    "id": -5,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-17",
    "address": "Faculté de lettres, bâtiment B4 – Michel Serres, boulevard André-Siegfried, 76130 Mont-Saint-Aignan",
    "latitude": 49.459531,
    "longitude": 1.064317,
    "description": "Pompiers alertés peu après 2 h 30. Origine volontaire privilégiée. Le repère situe le site de la faculté.",
    "source_url": "https://www.univ-rouen.fr/actualites/communique-suite-a-lincendie-dun-batiment-sur-le-campus-de-mont-saint-aignan/"
  },
  {
    "id": -6,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-17",
    "address": "Hôtel de ville, 9 place Léon-Bétoulle, Limoges",
    "latitude": 45.82642,
    "longitude": 1.26031,
    "description": "Incendie criminel en soirée, en marge des violences du 17 octobre.",
    "source_url": "https://www.info.gouv.fr/actualite/incendie-a-limoges-point-presse-du-premier-ministre"
  },
  {
    "id": -7,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-28",
    "address": "Mairie du 6e arrondissement, 58 rue de Sèze, 69006 Lyon",
    "latitude": 45.7682981,
    "longitude": 4.8494225,
    "description": "Origine volontaire rapportée par la presse. Incendie signalé vers 17 h 30.",
    "source_url": "https://www.lyoncapitale.fr/actualite/un-feu-volontairement-allume-dans-la-mairie-du-6e-arrondissement-de-lyon"
  },
  {
    "id": -8,
    "type": "Incendie volontaire",
    "incident_date": "2026-11-05",
    "address": "Lycée Marie-Louise Dissard Françoise, 5 boulevard Alain-Savary, 31170 Tournefeuille",
    "latitude": 43.57669,
    "longitude": 1.31268,
    "description": "Incendie provoqué en début de journée, selon la préfecture, dans le contexte de la journée nationale d’action.",
    "source_url": "https://www.haute-garonne.gouv.fr/sites/default/files/2026-11/20261105_cp_manif%20bilan_0.pdf"
  },
  {
    "id": -9,
    "type": "Incendie volontaire",
    "incident_date": "2026-06-11",
    "address": "École Jean-de-la-Fontaine, plateau de la Croix-Vernailles, 91150 Étampes",
    "latitude": 48.4482,
    "longitude": 2.16942,
    "description": "Incendie volontaire rapporté dans la nuit du 10 au 11 juin. La façade a été endommagée et la mairie a déposé plainte.",
    "source_url": "https://www.leparisien.fr/essonne-91/ces-actes-sont-intolerables-a-etampes-lecole-jean-de-la-fontaine-une-nouvelle-fois-visee-par-un-incendie-12-06-2026-JUWPLV4GKBB25H2U7RKUDMM6UQ.php"
  },
  {
    "id": -10,
    "type": "Incendie volontaire",
    "incident_date": "2026-10-17",
    "address": "Pavillon d’accueil de l’Office de tourisme, place Bellecour, 69002 Lyon",
    "latitude": 45.75694,
    "longitude": 4.83278,
    "description": "Incendie volontaire confirmé par la Ville de Lyon, en début d’après-midi, en marge de la mobilisation du 17 octobre.",
    "source_url": "https://www.lyon.fr/actualite/action-municipale/violences-du-17-octobre-la-ville-mobilisee"
  },
  {
    "id": -11,
    "type": "Incendie volontaire",
    "incident_date": "2026-11-06",
    "address": "Lycée Édouard-Herriot, 6 place Edgar-Quinet, 69006 Lyon",
    "latitude": 45.7657,
    "longitude": 4.84511,
    "description": "Vers 10 h, un feu volontaire allumé devant le lycée a atteint la porte d’entrée et endommagé la façade durant la mobilisation lycéenne.",
    "source_url": "https://www.tf1info.fr/justice-faits-divers/video-une-stupeur-assez-extraordinaire-l-entree-du-lycee-edouard-herriot-en-flammes-a-lyon-le-maire-du-6-arrondissement-reagit-sur-lci-2474356.html"
  },
  {
    "id": -12,
    "type": "Incendie volontaire",
    "incident_date": "2026-11-10",
    "address": "Lycée Émile-Zola, avenue de l’Arc-de-Meyran, Aix-en-Provence",
    "latitude": 43.511291,
    "longitude": 5.460387,
    "description": "Incendie tôt le matin. Piste volontaire privilégiée selon les informations publiées, sans lien établi avec le mouvement lycéen.",
    "source_url": "https://www.leparisien.fr/faits-divers/des-individus-se-sont-introduits-et-ont-mis-le-feu-un-lycee-daix-en-provence-incendie-dans-la-nuit-la-piste-volontaire-privilegiee-10-11-2026-6T5MHPQPLJHLFE5SXLI4BFDCSA.php"
  }
];

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const TURNSTILE_SITE_KEY = "0x4AAAAAAG7A_ZGe1BinrEAS";

export default function Home() {
  const router = useRouter();
  const [showNotices, setShowNotices] = useState(false);
  const [openCategory, setOpenCategory] = useState("");
  const [searchType, setSearchType] = useState("");
  const [searchError, setSearchError] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState({ type: "", sector: "", from: "", to: "" });
  const searchRequest = useRef(0);
  const [showForm, setShowForm] = useState(false);
  const [showAlertForm, setShowAlertForm] = useState(false);

  const [reporterEmail, setReporterEmail] = useState("");
  const [streetNumber, setStreetNumber] = useState("");
  const [streetName, setStreetName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("Vol simple");
  const [incidentDate, setIncidentDate] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [incidentTime, setIncidentTime] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [captchaToken, setCaptchaToken] = useState("");
  const [turnstileLoaded, setTurnstileLoaded] = useState(false);
  const captchaRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const [subscriberCommunes, setSubscriberCommunes] = useState<Array<{ code: string; name: string; count: number; latitude: number; longitude: number }>>([]);
  const [subscriberIcons, setSubscriberIcons] = useState<Record<string, any>>({});
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch(`${API_URL}/subscriber-communes`, { signal: controller.signal });
        if (!response.ok) return;
        const groups = await response.json();
        if (!Array.isArray(groups)) return;
        const L = await import("leaflet");
        const valid = groups.filter((group: any) => typeof group.code === "string" && typeof group.name === "string" && Number.isInteger(group.count) && group.count > 0 && Number.isFinite(group.latitude) && Number.isFinite(group.longitude));
        if (!active) return;
        setSubscriberCommunes(valid);
        setSubscriberIcons(Object.fromEntries(valid.map((group: any) => [group.code, L.divIcon({
          className: "",
          html: `<div style="width:38px;height:38px;border-radius:50%;background:#2563eb;color:white;border:3px solid white;box-shadow:0 2px 8px #0008;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:16px" aria-label="${group.count} abonnés aux alertes">${group.count}</div>`,
          iconSize: [38, 38], iconAnchor: [19, 19],
        })])));
      } catch { /* Keep existing counts during a temporary network failure. */ }
    }
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, []);

  const [subscriberEmail, setSubscriberEmail] = useState("");
  const [subscriberNumber, setSubscriberNumber] = useState("");
  const [subscriberStreet, setSubscriberStreet] = useState("");
  const [subscriberPostcode, setSubscriberPostcode] = useState("");
  const [subscriberCity, setSubscriberCity] = useState("");
  const [subscriberCities, setSubscriberCities] = useState<string[]>([]);
  const [cityLookupMessage, setCityLookupMessage] = useState("");
  const [subscriberRadius, setSubscriberRadius] = useState(10);
  const subscriberAddress = [subscriberNumber.trim(), subscriberStreet.trim(), subscriberPostcode, subscriberCity.trim()].filter(Boolean).join(" ");

  useEffect(() => {
    setSubscriberCities([]);
    setSubscriberCity("");
    setCityLookupMessage("");
    if (!/^\d{5}$/.test(subscriberPostcode)) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      setCityLookupMessage("Recherche des communes…");
      try {
        const response = await fetch(`https://geo.api.gouv.fr/communes?codePostal=${subscriberPostcode}&fields=nom&format=json`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error();
        if (!active) return;
        const names = [...new Set<string>(data.map((city: { nom: string }) => city.nom))].sort((a, b) => a.localeCompare(b, "fr"));
        setSubscriberCities(names);
        if (names.length === 1) setSubscriberCity(names[0]);
        setCityLookupMessage(names.length > 1 ? "Plusieurs communes : choisissez votre ville." : names.length ? "" : "Commune non trouvée : saisissez votre ville.");
      } catch {
        if (active) setCityLookupMessage("Recherche indisponible : saisissez votre ville.");
      }
    }, 300);
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, [subscriberPostcode]);
  const [subscribing, setSubscribing] = useState(false);
  const [subscriptionMessage, setSubscriptionMessage] = useState("");

  const [searchSector, setSearchSector] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const cutoff = oldestVisibleDate();
  const [today, setToday] = useState(parisDay);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(parisDay()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const recentFrom = new Date(today - 86_400_000).toISOString().slice(0, 10);
  const recentTo = new Date(today).toISOString().slice(0, 10);
  const visibleReports = publicReports.filter((incident) =>
    (!appliedSearch.sector || normalizeSearch(incident.address).includes(normalizeSearch(appliedSearch.sector))) &&
    (!appliedSearch.from || incident.incident_date! >= appliedSearch.from) &&
    (!appliedSearch.to || incident.incident_date! <= appliedSearch.to)
  );
  const filteredIncidents = [...incidents, ...visibleReports].filter(
    (incident) => isRecentIncident(incident, cutoff) && (!appliedSearch.type || incident.type === appliedSearch.type)
  );
  function markerAppearance(incident: Incident, availableIcons: IncidentIcons) {
    const date = incident.incident_date?.slice(0, 10);
    if (date && date >= recentFrom && date <= recentTo && !recentCrimeExcludedTypes.has(incident.type)) {
      const recentIcon = availableIcons[recentIconKey(incident.type)];
      if (recentIcon) return { icon: recentIcon, zIndexOffset: 10000 };
    }
    return { icon: availableIcons[incident.type] || availableIcons.Autre, zIndexOffset: 0 };
  }

  const categoryTypes = new Set(legendCategories.map((category) => category.type));
  const extraCategories = [...new Set([
    ...reportTypes,
    ...publicReports.map((incident) => incident.type),
    ...incidents.map((incident) => incident.type),
  ])]
    .filter((type) => type !== "Accident" && !categoryTypes.has(type))
    .sort((a, b) => a.localeCompare(b, "fr"))
    .map((type) => ({ type, label: type }));
  const categories = [...legendCategories, ...extraCategories].sort((a, b) => a.label.localeCompare(b.label, "fr"));
  // Avis consultés le 15 novembre. Une nouvelle vérification est requise après le 21.
  const mapCategory = showNotices && openCategory ? openCategory : appliedSearch.type;
  const notices = (!appliedSearch.type || appliedSearch.type === missingPersonType)
    && Date.now() < Date.parse("2026-11-22T00:00:00+01:00")
    ? researchNotices.filter((notice) => noticeMatches(notice, appliedSearch.sector, appliedSearch.from, appliedSearch.to))
    : [];
  const [showLegend, setShowLegend] = useState(false);
  const [icons, setIcons] = useState<IncidentIcons | null>(null);
  const [map, setMap] = useState<any>(null);
  const [linkedId, setLinkedId] = useState<number | null>(null);
  const [linkedMarker, setLinkedMarker] = useState<LeafletMarker | null>(null);
  const openedIncident = useRef<number | null>(null);
  const linkedIncident = filteredIncidents.find((incident) => incident.id === linkedId);
  const [selectedPosition, setSelectedPosition] =
    useState<[number, number] | null>(null);

  useEffect(() => {
    loadIncidents();
    getIcons().then(setIcons);
    const raw = new URLSearchParams(window.location.search).get("incident");
    if (raw && /^-?\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) {
      queueMicrotask(() => setLinkedId(Number(raw)));
    }
  }, []);

  useEffect(() => {
    if (!map || !icons || !linkedIncident || !linkedMarker || openedIncident.current === linkedIncident.id) return;
    openedIncident.current = linkedIncident.id;
    map.setView([linkedIncident.latitude, linkedIncident.longitude], 14);
    linkedMarker.openPopup();
  }, [icons, linkedIncident, linkedMarker, map]);

  useEffect(() => {
    if (map && selectedPosition) {
      map.flyTo(selectedPosition, 18, { duration: 2 });
    }
  }, [map, selectedPosition]);

  useEffect(() => {
    if (
      !showForm ||
      !turnstileLoaded ||
      !captchaRef.current ||
      !window.turnstile
    ) {
      return;
    }

    if (widgetIdRef.current) {
      window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }

    setCaptchaToken("");

    widgetIdRef.current = window.turnstile.render(captchaRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token: string) => setCaptchaToken(token),
      "expired-callback": () => setCaptchaToken(""),
      "error-callback": () => setCaptchaToken(""),
    });

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [showForm, turnstileLoaded]);

  async function loadIncidents() {
    const request = ++searchRequest.current;
    const response = await fetch(`${API_URL}/incidents`);
    const data = await response.json();
    if (request === searchRequest.current && Array.isArray(data)) setIncidents(data);
  }

  async function searchIncidents() {
    const request = ++searchRequest.current;
    const criteria = { type: searchType, sector: searchSector.trim(), from: dateFrom, to: dateTo };
    const params = new URLSearchParams();
    if (criteria.sector) params.set("sector", criteria.sector);
    if (criteria.from) params.set("date_from", criteria.from);
    if (criteria.to) params.set("date_to", criteria.to);

    setAppliedSearch(criteria);
    setShowNotices(true);
    setOpenCategory(criteria.type);
    setSearchError(false);
    setIncidents([]);
    const firstNotice = criteria.type === missingPersonType && Date.now() < Date.parse("2026-11-22T00:00:00+01:00")
      ? researchNotices.find((notice) => notice.center && noticeMatches(notice, criteria.sector, criteria.from, criteria.to))
      : undefined;
    const searchCutoff = oldestVisibleDate();
    const firstReport = publicReports.find((incident) =>
          isRecentIncident(incident, searchCutoff) &&
          (!criteria.type || criteria.type === incident.type) &&
          (!criteria.sector || normalizeSearch(incident.address).includes(normalizeSearch(criteria.sector))) &&
          (!criteria.from || incident.incident_date! >= criteria.from) &&
          (!criteria.to || incident.incident_date! <= criteria.to));
    if (firstNotice?.center && map) map.flyTo(firstNotice.center, 12);
    if (firstReport && !firstNotice) setSelectedPosition([firstReport.latitude, firstReport.longitude]);

    try {
      const response = await fetch(`${API_URL}/incidents?${params.toString()}`);
      if (!response.ok) throw new Error("Signalements indisponibles");
      const data: Incident[] = await response.json();
      if (!Array.isArray(data)) throw new Error("Réponse de recherche invalide");
      if (request !== searchRequest.current) return;
      setIncidents(data);
      const firstIncident = data.find((incident) => isRecentIncident(incident, searchCutoff) && (!criteria.type || incident.type === criteria.type));
      if (!firstNotice && !firstReport && firstIncident) setSelectedPosition([firstIncident.latitude, firstIncident.longitude]);
    } catch {
      if (request === searchRequest.current) setSearchError(true);
    }
  }

  async function resetSearch() {
    setSearchSector("");
    setSearchType("");
    setSearchError(false);
    setAppliedSearch({ type: "", sector: "", from: "", to: "" });
    setOpenCategory("");
    setSelectedPosition(null);
    setDateFrom("");
    setDateTo("");
    await loadIncidents();

    if (map) {
      map.flyTo([46.603354, 1.888334], 6, { duration: 1.5 });
    }
  }

  async function getAddressInfo(addressValue: string) {
    const response = await fetch(
      `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(
        addressValue
      )}&limit=1`
    );

    const data = await response.json();

    if (data.features?.length > 0) {
      const feature = data.features[0];
      const [longitude, latitude] = feature.geometry.coordinates;

      return {
        latitude,
        longitude,
        officialAddress: feature.properties.label,
      };
    }

    return {
      latitude: 46.603354,
      longitude: 1.888334,
      officialAddress: addressValue,
    };
  }

  async function uploadMedia() {
    if (!mediaFile) {
      return { media_url: null, media_type: null };
    }

    const formData = new FormData();
    formData.append("file", mediaFile);

    const response = await fetch(`${API_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (result.error) {
      throw new Error(result.error);
    }

    return {
      media_url: result.media_url,
      media_type: result.media_type,
    };
  }

  async function addIncident() {
    if (
      !reporterEmail.trim() ||
      !streetNumber.trim() ||
      !streetName.trim() ||
      !postalCode.trim() ||
      !city.trim() ||
      !description.trim()
    ) {
      alert("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    if (!reporterEmail.includes("@")) {
      alert("Veuillez saisir une adresse email valide.");
      return;
    }

    if (!acceptTerms) {
      alert("Vous devez accepter les conditions d’utilisation.");
      return;
    }

    if (!captchaToken) {
      alert("Veuillez valider le captcha.");
      return;
    }

    const videoLink = videoUrl.trim();
    if (videoLink) {
      try {
        const url = new URL(videoLink);
        if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
      } catch {
        alert("Saisissez un lien vidéo commençant par https:// ou http://.");
        return;
      }
    }

    const fullAddress = `${streetNumber} ${streetName} ${postalCode} ${city}`;

    const { latitude, longitude, officialAddress } = await getAddressInfo(
      fullAddress
    );

    let uploadedMedia = {
      media_url: null as string | null,
      media_type: null as string | null,
    };

    try {
      uploadedMedia = await uploadMedia();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erreur upload média");
      return;
    }

    const newIncident = {
      reporter_email: reporterEmail.trim().toLowerCase(),
      type,
      incident_date: incidentDate || null,
      video_url: videoLink || null,
      incident_time: incidentTime || null,
      address: officialAddress,
      description: description.trim(),
      latitude,
      longitude,
      captcha_token: captchaToken,
      media_url: uploadedMedia.media_url,
      media_type: uploadedMedia.media_type,
    };

    const response = await fetch(`${API_URL}/incidents`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(newIncident),
    });

    const result = await response.json();

    if (result.error) {
      alert(result.error);
      return;
    }

    if (!response.ok) {
      alert("Le signalement n’a pas pu être enregistré. Vérifiez les champs saisis.");
      return;
    }

    alert("Signalement envoyé pour validation.");

    setSelectedPosition([latitude, longitude]);
    setReporterEmail("");
    setStreetNumber("");
    setStreetName("");
    setPostalCode("");
    setCity("");
    setDescription("");
    setType("Vol simple");
    setIncidentDate("");
    setVideoUrl("");
    setIncidentTime("");
    setMediaFile(null);
    setCaptchaToken("");
    setAcceptTerms(false);
    setShowForm(false);

    await loadIncidents();
  }

  async function subscribeToAlerts() {
    if (subscribing) return;
    setSubscriptionMessage("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(subscriberEmail.trim()) || !subscriberStreet.trim() || !/^\d{5}$/.test(subscriberPostcode) || !subscriberCity.trim()) {
      setSubscriptionMessage("Veuillez renseigner un email valide, la rue, un code postal à 5 chiffres et la ville.");
      return;
    }
    setSubscribing(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const geocode = await fetch(
        `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(subscriberAddress.trim())}&limit=1`,
        { signal: controller.signal }
      );
      if (!geocode.ok) throw new Error("La recherche d’adresse est indisponible. Réessayez dans quelques instants.");
      const data = await geocode.json();
      const feature = data.features?.[0];
      const coordinates = feature?.geometry?.coordinates;
      if (!coordinates || !Number.isFinite(coordinates[0]) || !Number.isFinite(coordinates[1])) {
        throw new Error("Adresse introuvable. Précisez la rue, le code postal et la commune.");
      }
      const response = await fetch(`${API_URL}/subscribers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          email: subscriberEmail.trim(),
          radius_km: subscriberRadius,
          address: feature.properties?.label || subscriberAddress.trim(),
          latitude: coordinates[1],
          longitude: coordinates[0],
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.error || result?.detail) {
        const detail = result?.error || result?.detail;
        throw new Error(typeof detail === "string" ? detail : "L’inscription n’a pas pu être enregistrée. Réessayez dans quelques instants.");
      }
      if (!result) throw new Error("Réponse du serveur invalide. Impossible de confirmer l’inscription.");
      router.push("/alertes/demande-enregistree");
      setSubscriberEmail("");
      setSubscriberNumber("");
      setSubscriberStreet("");
      setSubscriberPostcode("");
      setSubscriberCity("");
    } catch (error) {
      setSubscriptionMessage(error instanceof Error && error.name === "AbortError"
        ? "Le service met trop de temps à répondre. Réessayez dans quelques instants."
        : error instanceof TypeError
          ? "Connexion au service impossible. Réessayez dans quelques instants."
          : error instanceof Error ? error.message : "L’inscription a échoué. Veuillez réessayer.");
    } finally {
      window.clearTimeout(timeout);
      setSubscribing(false);
    }
  }

  function renderMedia(incident: Incident) {
    if (!incident.media_url) return null;

    const fullUrl = `${API_URL}${incident.media_url}`;

    if (incident.media_type === "video") {
      return (
        <video
          controls
          className="mt-3 h-20 w-24 rounded border border-gray-700 object-cover"
        >
          <source src={fullUrl} />
        </video>
      );
    }

    return (
      <img
        src={fullUrl}
        alt="Média incident"
        className="mt-3 h-20 w-24 rounded border border-gray-700 object-cover"
      />
    );
  }

  return (
    <main className="min-h-screen w-full bg-black text-white flex flex-col md:h-screen md:overflow-hidden">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setTurnstileLoaded(true)}
      />

      <header className="order-2 md:order-none bg-gradient-to-r from-black via-[#111] to-black border-b border-gray-800 px-4 py-4 z-[2000] relative md:shrink-0 md:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:justify-between">
          <div className="w-full md:w-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              <span className="text-blue-500">Mapping</span>
              <span className="text-white">Crime</span>
              <span className="text-red-500">France</span>
            </h1>

            <hr className="border-white my-3 w-full" />

            <p className="text-white text-base md:text-lg">
              Cartographie des crimes et délits en France
            </p>
            <Link href="/application" className="mt-2 inline-flex rounded-lg border border-blue-500/60 px-3 py-1.5 text-sm font-medium text-blue-200 hover:bg-blue-950">
              Application mobile et notifications
            </Link>

            <div className="flex flex-col sm:flex-row gap-3 mt-3 md:hidden">
              <button
                onClick={() => setShowForm(true)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-lg"
              >
                Déclarer un délit ou un crime
              </button>

              <button
                onClick={() => setShowAlertForm(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-lg"
              >
                Inscription pour recevoir des alertes autour de chez vous
              </button>
            </div>
          </div>

          <div className="order-last grid w-full grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 md:items-end xl:grid-cols-[1.5fr_1fr_1fr_1.45fr_1fr_1fr_1.2fr]">
            <div>
              <label className="block text-sm font-semibold mb-2">Recherche</label>
              <input
                placeholder="Ville, village ou secteur..."
                value={searchSector}
                onChange={(e) => setSearchSector(e.target.value)}
                className="w-full h-11 px-4 rounded-lg bg-[#111] border border-gray-700 text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Date début</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full h-11 px-4 rounded-lg bg-[#111] border border-gray-700 text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Date fin</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full h-11 px-4 rounded-lg bg-[#111] border border-gray-700 text-white"
              />
            </div>

            <div>
              <label htmlFor="search-type" className="mb-2 block text-sm font-semibold">Type de délit</label>
              <select id="search-type" value={searchType} onChange={(event) => setSearchType(event.target.value)}
                className="h-11 w-full min-w-0 rounded-lg border border-gray-700 bg-[#111] px-3 text-white">
                <option value="">Tous les types</option>
                {categories.map(({ type, label }) => <option key={type} value={type}>{label}</option>)}
              </select>
            </div>

            <button
              onClick={searchIncidents}
              className="h-11 bg-green-600 hover:bg-green-700 rounded-lg font-bold"
            >
              Rechercher
            </button>

            <button
              onClick={resetSearch}
              className="h-11 bg-gray-700 hover:bg-gray-600 rounded-lg font-bold"
            >
              Réinitialiser
            </button>

            <div>
              <label className="block text-sm font-semibold mb-2">Affichage carte</label>
              <select
                value={mapStyle}
                onChange={(e) => setMapStyle(e.target.value as "street" | "satellite")}
                className="w-full h-11 px-4 rounded-lg bg-[#111] border border-gray-700 text-white"
              >
                <option value="street">Carte classique</option>
                <option value="satellite">Satellite</option>
              </select>
            </div>
          </div>

          <div className="hidden md:flex flex-wrap gap-3">
            <button
              onClick={() => setShowForm(true)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-lg whitespace-nowrap"
            >
              Déclarer un délit ou un crime
            </button>

            <button
              onClick={() => setShowAlertForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-lg whitespace-nowrap"
            >
              Inscription pour recevoir des alertes autour de chez vous
            </button>
          </div>
        </div>
      </header>

      <div className="contents md:flex md:min-h-0 md:flex-1 md:flex-row">
        <aside className="order-3 md:order-1 w-full md:w-[410px] bg-black border-t md:border-t-0 md:border-r border-gray-800 p-4 max-h-[320px] md:max-h-none overflow-y-auto z-[1000]">
          <section className="mb-4 rounded-lg border border-gray-700 p-3">
            <button type="button" aria-expanded={showNotices} aria-controls="search-notices"
              className="w-full rounded-md bg-violet-800 px-3 py-2 text-left font-bold"
              onClick={() => setShowNotices((open) => !open)}>
              Toutes catégories
            </button>
            <div id="search-notices" hidden={!showNotices} className="mt-3 space-y-3 text-sm">
              {searchError && <p role="status" className="text-amber-200">Les signalements citoyens sont momentanément indisponibles.</p>}
              {categories.filter(({ type }) => !appliedSearch.type || type === appliedSearch.type).map(({ type, label }) => {
                const categoryIncidents = filteredIncidents.filter((incident) => incident.type === type);
                const expanded = openCategory === type;
                const count = categoryIncidents.length + (type === missingPersonType ? notices.length : 0);
                return (
                  <div key={type} className="rounded-md border border-gray-800">
                    <button type="button" aria-expanded={expanded}
                      className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-gray-900"
                      onClick={() => setOpenCategory(expanded ? "" : type)}>
                      <span>{label}</span>
                      <span className="text-gray-400" aria-hidden="true">{expanded ? "−" : "+"}</span>
                    </button>
                    {expanded && (
                      <div className="space-y-2 px-2 pb-2">
                        {count === 0 && (!searchError || type === missingPersonType) && <p className="px-1 text-gray-300">Aucun avis ou signalement trouvé.</p>}
                        {categoryIncidents.map((incident) => (
                          <button
                            key={incident.id}
                            onClick={() =>
                              setSelectedPosition([incident.latitude, incident.longitude])
                            }
                            className="w-full text-left bg-[#111] p-3 rounded-lg border border-gray-800 hover:border-red-500 transition"
                          >
                            <div className="flex gap-3">
                              <div className="h-12 w-12 rounded-lg bg-red-600 flex items-center justify-center font-bold shrink-0">
                                !
                              </div>

                              <div className="flex-1">
                                <div className="text-red-400 font-bold text-lg">
                                  {incident.type}
                                </div>

                                {incident.incident_date && <div>Date : {incident.incident_date.split("-").reverse().join("/")}</div>}
                                {incident.incident_time && (
                                  <div className="text-xs text-gray-400 mt-1">
                                    Horaire : {incident.incident_time}
                                  </div>
                                )}

                                <div className="text-gray-300 text-sm mt-1">
                                  {incident.address}
                                </div>

                                <div className="text-sm mt-2 leading-relaxed">
                                  {incident.description}
                                </div>

                                {renderMedia(incident)}
                                    {incident.video_url && <span className="mt-2 block text-sm text-gray-300">Lien vidéo disponible sur la carte</span>}
                              </div>
                            </div>
                          </button>
                        ))}
                        {type === missingPersonType && (
                          <div className="space-y-2">
                            <p className="text-gray-300">Consultez l’avis d’origine pour connaître l’état de la recherche.</p>
                            {notices.map((notice) => (
                              <article key={notice.slug} className="space-y-1 rounded-md bg-gray-900 p-3">
                                <NoticeDetails notice={notice} />
                                {notice.center && <button type="button" className="block text-violet-300 underline" onClick={() => {
                                  if (!map || !notice.center) return;
                                  map.getContainer().scrollIntoView({ block: "nearest" });
                                  map.flyTo(notice.center, 12);
                                }}>Voir sur la carte</button>}
                              </article>
                            ))}
                            <p className="flex flex-wrap gap-3">
                              <a className="underline" target="_blank" rel="noopener noreferrer" href="https://www.arpd.fr/fr/recherche-disparition-accueil">Avis de l’ARPD</a>
                              <a className="underline" target="_blank" rel="noopener noreferrer" href="https://www.116000enfantsdisparus.fr/avis-de-recherche/">116 000 Enfants Disparus</a>
                            </p>

                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </aside>

        <section id="carte" className="order-1 md:order-2 relative h-[75svh] min-h-[320px] shrink-0 md:h-full md:min-h-0 md:flex-1">
          <MapContainer
            key={mapStyle}
            ref={setMap as any}
            center={[46.603354, 1.888334]}
            zoom={6}
            maxZoom={20}
            className="h-full w-full"
          >
            {mapStyle === "street" ? (
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            ) : (
              <TileLayer
                attribution="Tiles © Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            )}

            {icons &&
              filteredIncidents.filter((incident) => !mapCategory || incident.type === mapCategory).map((incident) => (
                <Marker
                  key={incident.id}
                  ref={incident.id === linkedId ? setLinkedMarker : undefined}
                  position={[incident.latitude, incident.longitude]}
                  {...markerAppearance(incident, icons)}
                >
                  <Popup>
                    <strong>{incident.type}</strong>
                    <br />
                    {incident.incident_date && <div>Date : {incident.incident_date.split("-").reverse().join("/")}</div>}
                    {incident.video_url && /^https?:\/\//i.test(incident.video_url) && (
                      <div><a href={incident.video_url} target="_blank" rel="noopener noreferrer">Voir la vidéo</a></div>
                    )}
                    {incident.incident_time && (
                      <>
                        Horaire : {incident.incident_time}
                        <br />
                      </>
                    )}
                    {incident.address}
                    <br />
                    {incident.description}
                    {incident.source_url && <div><a href={incident.source_url} target="_blank" rel="noopener noreferrer">Source publique</a></div>}
                    {incident.media_url && (
                      <>
                        <br />
                        Média joint disponible
                      </>
                    )}
                  </Popup>
                </Marker>
              ))}
            {icons && (!mapCategory || mapCategory === missingPersonType) && notices.map((notice) => notice.center && (
              <Marker key={notice.slug} position={notice.center} icon={icons["Disparition inquiétante"]}>
                <Popup><NoticeDetails notice={notice} /></Popup>
              </Marker>
            ))}
            {subscriberCommunes.map((commune) => subscriberIcons[commune.code] && (
              <Marker key={`subscribers-${commune.code}`} position={[commune.latitude, commune.longitude]} icon={subscriberIcons[commune.code]}>
                <Popup><strong>{commune.name}</strong><p>{commune.count} abonné{commune.count > 1 ? "s" : ""} confirmé{commune.count > 1 ? "s" : ""} aux alertes</p><p>Repère au centre de la commune.</p></Popup>
              </Marker>
            ))}
          </MapContainer>
          <DepartmentStatistics map={map} />

          {/* Légende desktop */}
<div className="hidden md:block absolute top-6 right-6 z-[1000] bg-black/90 border border-gray-700 rounded-xl p-3 shadow-xl w-[220px]">
  <h3 className="font-bold mb-3 text-base">Légende</h3>
  <RecentIncidentLegend />
  <p className="text-xs mb-3">🔵 Nombre d’abonnés confirmés aux alertes par commune</p>
  <div className="space-y-2 text-xs">
    {icons && (
      legendCategories.map(({ type, label }) => <LegendItem key={type} icon={icons[type]} label={label} />)
    )}
  </div>
</div>

{/* Bouton légende mobile */}
<div className="md:hidden absolute top-3 right-3 z-[1000]">
  <button
    onClick={() => setShowLegend(true)}
    className="bg-black/90 border border-gray-700 text-white px-4 py-2 rounded-xl shadow-lg font-bold text-sm"
  >
    📍 Légende
  </button>
</div>

{/* Popup légende mobile */}
{showLegend && (
  <div className="fixed inset-0 bg-black/70 z-[3000] flex items-center justify-center p-4">
    <div className="bg-gray-950 border border-gray-700 text-white rounded-2xl p-5 w-full max-w-sm max-h-[80vh] overflow-y-auto shadow-2xl">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Légende</h3>
      <RecentIncidentLegend />
        <button onClick={() => setShowLegend(false)} className="text-2xl">
          ✕
        </button>
      </div>

      <div className="space-y-3 text-sm">
        {icons && (
          legendCategories.map(({ type, label }) => <LegendItem key={type} icon={icons[type]} label={label} />)
        )}
      </div>
    </div>
  </div>
)}
        </section>
      </div>


      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-[3000] flex items-center justify-center p-3 md:p-6">
          <div className="bg-gray-950 border border-gray-700 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 md:p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl md:text-2xl font-bold text-red-500">
                Déclaration citoyenne
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="bg-gray-800 hover:bg-gray-700 px-3 py-1 rounded"
              >
                Fermer
              </button>
            </div>

            <label className="block mb-2">Email de contact *</label>
            <input
              type="email"
              placeholder="votre@email.fr"
              value={reporterEmail}
              onChange={(e) => setReporterEmail(e.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-2"
            />

            <p className="text-xs text-gray-400 mb-4">
              Votre email restera confidentiel et ne sera jamais affiché
              publiquement.
            </p>

            <label className="block mb-2">Type d’incident</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4"
            >

              {reportTypes.map((type) => <option key={type}>{type}</option>)}
            </select>

            <label htmlFor="incident-date" className="block mb-2">Date de l’incident</label>
            <input id="incident-date" type="date" value={incidentDate}
              onChange={(event) => setIncidentDate(event.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4" />

            <label htmlFor="incident-time" className="block mb-2">Horaire de l’incident</label>
            <input
              id="incident-time"
              type="time"
              value={incidentTime}
              onChange={(e) => setIncidentTime(e.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                placeholder="Numéro"
                value={streetNumber}
                onChange={(e) => setStreetNumber(e.target.value)}
                className="p-3 rounded bg-black border border-gray-700"
              />

              <input
                placeholder="Rue"
                value={streetName}
                onChange={(e) => setStreetName(e.target.value)}
                className="p-3 rounded bg-black border border-gray-700"
              />

              <input
                placeholder="Code postal"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="p-3 rounded bg-black border border-gray-700"
              />

              <input
                placeholder="Ville"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="p-3 rounded bg-black border border-gray-700"
              />
            </div>

            <textarea
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mt-4 mb-4"
            />

            <input
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4"
            />

            <label htmlFor="incident-video-url" className="block mb-2">Lien vers une vidéo (facultatif)</label>
            <input id="incident-video-url" type="url" value={videoUrl}
              placeholder="https://..."
              onChange={(event) => setVideoUrl(event.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4" />

            {mediaFile && (
              <div className="text-sm text-gray-300 mb-4">
                Média sélectionné : {mediaFile.name}
              </div>
            )}

            <div className="mt-4 mb-4 text-sm text-white">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-1"
                />

                <span className="leading-relaxed text-gray-300">
                  Je certifie que les informations déclarées sont exactes à ma
                  connaissance, ne sont ni mensongères ni diffamatoires, et
                  j’accepte les{" "}
                  <a
                    href="/cgu"
                    target="_blank"
                    className="text-red-400 underline hover:text-red-300"
                  >
                    Conditions Générales d’Utilisation
                  </a>
                  .
                </span>
              </label>
            </div>

            <div ref={captchaRef} className="mb-4 min-h-[70px]" />

            <button
              onClick={addIncident}
              className="w-full bg-green-600 hover:bg-green-700 p-3 rounded-lg font-bold"
            >
              Envoyer le signalement
            </button>
          </div>
        </div>
      )}

      {showAlertForm && (
        <div className="fixed inset-0 bg-black/70 z-[3000] flex items-center justify-center p-3 md:p-6">
          <div className="bg-gray-950 border border-gray-700 rounded-xl w-full max-w-lg p-4 md:p-6 max-h-[90dvh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl md:text-2xl font-bold text-blue-500">
                Alertes incidents
              </h2>

              <button
                onClick={() => setShowAlertForm(false)}
                className="bg-gray-800 hover:bg-gray-700 px-3 py-1 rounded"
              >
                Fermer
              </button>
            </div>

            <p className="text-sm text-gray-300 mb-4">
              Recevez une alerte si un incident validé est signalé dans un rayon
              de 1 à 10 km autour de votre adresse, selon votre choix.
            </p>

            <input
              type="email"
              placeholder="votre@email.fr"
              value={subscriberEmail}
              onChange={(e) => setSubscriberEmail(e.target.value)}
              className="w-full p-3 rounded bg-black border border-gray-700 mb-4"
            />

            <label className="block mb-3">Numéro de rue
              <input value={subscriberNumber} onChange={(e) => setSubscriberNumber(e.target.value)} autoComplete="address-line2" placeholder="Ex. 12 bis" className="w-full p-3 rounded bg-black border border-gray-700 mt-1" />
            </label>
            <label className="block mb-3">Rue
              <input value={subscriberStreet} onChange={(e) => setSubscriberStreet(e.target.value)} autoComplete="address-line1" placeholder="Nom de la rue" className="w-full p-3 rounded bg-black border border-gray-700 mt-1" />
            </label>
            <label className="block mb-3">Code postal
              <input value={subscriberPostcode} onChange={(e) => { setSubscriberPostcode(e.target.value.replace(/\D/g, "").slice(0, 5)); setSubscriberCity(""); setSubscriberCities([]); }} inputMode="numeric" maxLength={5} autoComplete="postal-code" placeholder="Ex. 05000" className="w-full p-3 rounded bg-black border border-gray-700 mt-1" />
            </label>
            <label className="block mb-3">Ville
              {subscriberCities.length > 1 ? (
                <select value={subscriberCity} onChange={(e) => setSubscriberCity(e.target.value)} autoComplete="address-level2" className="w-full p-3 rounded bg-black border border-gray-700 mt-1">
                  <option value="">Choisissez votre ville</option>
                  {subscriberCities.map((city) => <option key={city} value={city}>{city}</option>)}
                </select>
              ) : (
                <input value={subscriberCity} onChange={(e) => setSubscriberCity(e.target.value)} autoComplete="address-level2" placeholder="Votre ville" className="w-full p-3 rounded bg-black border border-gray-700 mt-1" />
              )}
            </label>
            <p role="status" className="text-sm text-gray-300 mb-3">{cityLookupMessage}</p>
            <label className="block mb-4">Rayon d’alerte
              <select value={subscriberRadius} onChange={(e) => setSubscriberRadius(Number(e.target.value))} className="w-full p-3 rounded bg-black border border-gray-700 mt-1">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((radius) => <option key={radius} value={radius}>{radius} km</option>)}
              </select>
            </label>

            <button
              onClick={subscribeToAlerts}
              disabled={subscribing}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 p-3 rounded-lg font-bold"
            >
              {subscribing ? "Inscription en cours…" : "M’inscrire aux alertes"}
            </button>
            <p role="status" aria-live="polite" className="mt-3 text-sm text-white">{subscriptionMessage}</p>
          </div>
        </div>
      )}
    </main>
  );
}

function RecentIncidentLegend() {
  return (
    <div className="mb-3 flex items-center gap-2 text-xs">
      <svg aria-hidden="true" viewBox="0 0 76 36" className="recent-crime-marker w-12 shrink-0">
        <path
          d="M9 2h58a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H46l-8 8-8-8H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7Z"
          fill="#45515f"
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      <span>Fait de moins de deux jours</span>
    </div>
  );
}

function LegendItem({ icon, label }: { icon: any; label: string }) {
  if (!icon) return null;

  return (
    <div className="flex items-center gap-2 md:gap-3">
      <img
        src={icon.options.iconUrl}
        alt={label}
        className="h-auto w-12 shrink-0 object-contain"
      />
      <span>{label}</span>
    </div>
  );
}
