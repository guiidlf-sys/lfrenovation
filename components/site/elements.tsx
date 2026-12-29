"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, MoveHorizontal, X } from "lucide-react";
import carte from "@/lib/carte-idf.json";
import type { PhotoRealisation } from "@/lib/types";
import { Photo } from "@/components/ui/photo";

/** Avant/après : un vrai curseur (souris, doigt et clavier) posé sur les deux images. */
export function Comparateur({ avant, apres, alt }: { avant: string; apres: string; alt: string }) {
  const [x, setX] = useState(50);
  return (
    <div className="relative aspect-[4/3] w-full touch-pan-y select-none overflow-hidden rounded-xl bg-gris-100 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-orange-500">
      <Photo src={apres} alt={`Après : ${alt}`} sizes="(min-width: 1024px) 60vw, 100vw" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
        <Photo src={avant} alt={`Avant : ${alt}`} sizes="(min-width: 1024px) 60vw, 100vw" />
      </div>
      <span className="absolute left-3 top-3 rounded bg-nuit-900 px-2.5 py-1 text-sm font-semibold text-white transition-opacity" style={{ opacity: x > 16 ? 1 : 0 }}>Avant</span>
      <span className="absolute right-3 top-3 rounded bg-orange-600 px-2.5 py-1 text-sm font-semibold text-white transition-opacity" style={{ opacity: x < 84 ? 1 : 0 }}>Après</span>
      <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_rgb(0_0_0/0.4)]" style={{ left: `${x}%` }}>
        <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-nuit-900 shadow-haut"><MoveHorizontal /></span>
      </div>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))}
        aria-label={`Comparer avant et après : ${alt}`} aria-valuetext={`${x} % de la photo d'avant`}
        className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
    </div>
  );
}

/** Photos en plein écran : flèches, clavier et glissement du doigt. */
export function Visionneuse({ photos, depart, onClose }: { photos: PhotoRealisation[]; depart: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(depart);
  const toucher = useRef(0);
  const aller = useCallback((d: number) => setI((n) => (n + d + photos.length) % photos.length), [photos.length]);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      d?.close();
    };
  }, []);
  const p = photos[i];
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Photos en plein écran"
      onKeyDown={(e) => { if (e.key === "ArrowRight") aller(1); if (e.key === "ArrowLeft") aller(-1); }}
      onTouchStart={(e) => { toucher.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - toucher.current; if (Math.abs(d) > 50) aller(d < 0 ? 1 : -1); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-nuit-950 text-white backdrop:bg-nuit-950">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between p-3">
          <span className="chiffres px-2">{i + 1} / {photos.length}</span>
          <button type="button" autoFocus onClick={onClose} className="btn btn-petit hover:bg-white/10"><X aria-hidden />Fermer</button>
        </div>
        <div className="relative min-h-0 flex-1"><Photo src={p.src} alt={p.legende} className="object-contain" /></div>
        <div className="flex items-center justify-between gap-3 p-3">
          <button type="button" onClick={() => aller(-1)} className="grid size-12 place-items-center rounded-lg hover:bg-white/10" aria-label="Photo précédente"><ChevronLeft /></button>
          <p className="text-center" aria-live="polite">{p.legende}</p>
          <button type="button" onClick={() => aller(1)} className="grid size-12 place-items-center rounded-lg hover:bg-white/10" aria-label="Photo suivante"><ChevronRight /></button>
        </div>
      </div>
    </dialog>
  );
}

const ETIQUETTES: Record<string, [number, number]> = { "77": [470, 300], "78": [165, 235], "91": [280, 330], "95": [235, 108] };
/** Carte dessinée dans la page : pas de traceur ni de cookie, et lisible hors connexion. */
export function CarteZone({ sombre = false }: { sombre?: boolean }) {
  const [survol, setSurvol] = useState("77");
  const nom = carte.find((d) => d.code === survol)?.nom;
  return (
    <figure>
      <svg viewBox="70 36 548 444" className="h-auto w-full" role="img" aria-label="Carte de l'Île-de-France. Chelles se trouve à l'ouest de la Seine-et-Marne, à l'est de Paris.">
        {carte.map((d) => (
          <path key={d.code} d={d.d} onPointerEnter={() => setSurvol(d.code)}
            className={`transition-colors duration-300 ${survol === d.code ? "fill-orange-500" : sombre ? "fill-nuit-700" : "fill-nuit-300"} ${sombre ? "stroke-nuit-900" : "stroke-white"}`} strokeWidth="2" />
        ))}
        {Object.entries(ETIQUETTES).map(([c, [x, y]]) => (
          <text key={c} x={x} y={y} textAnchor="middle" className={`titre pointer-events-none text-[20px] ${sombre || survol === c ? "fill-white" : "fill-nuit-900"}`}>{c}</text>
        ))}
        <circle cx="362" cy="180" r="15" className="fill-none stroke-white" strokeWidth="2.5" />
        <circle cx="362" cy="180" r="6.5" className="fill-white" />
        <text x="384" y="187" className="titre pointer-events-none fill-white text-[22px]" stroke={sombre ? "#142b4f" : "#a33e08"} strokeWidth="5" paintOrder="stroke">Chelles</text>
      </svg>
      <figcaption className={`mt-3 ${sombre ? "text-nuit-300" : "text-gris-600"}`} aria-live="polite">
        Nous intervenons en <strong className={sombre ? "text-white" : "text-nuit-900"}>{nom} ({survol})</strong> et dans les huit départements d&apos;Île-de-France.
      </figcaption>
    </figure>
  );
}

export function LienFleche({ href, children, clair = false }: { href: string; children: React.ReactNode; clair?: boolean }) {
  return (
    <Link href={href} className={`group inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-orange-500 decoration-2 underline-offset-[6px] ${clair ? "text-white" : "text-nuit-900"}`}>
      {children}<ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}

export function TetePage({ titre, texte, children }: { titre: string; texte?: string; children?: React.ReactNode }) {
  return (
    <div className="pente bg-nuit-900 pb-[7vw] text-white">
      <div className="cadre pt-14 pb-6 md:pt-20">
        <h1 className="max-w-3xl text-4xl leading-[1.05] md:text-6xl">{titre}</h1>
        {texte && <p className="mt-5 max-w-2xl text-lg text-nuit-300">{texte}</p>}
        {children}
      </div>
    </div>
  );
}

export function AppelDevis({ titre = "Parlons de votre projet.", travaux }: { titre?: string; travaux?: string }) {
  return (
    <section className="cadre py-20 md:py-28">
      <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-orange-600 p-8 text-white md:flex-row md:items-center md:p-12">
        <div>
          <h2 className="text-3xl md:text-4xl">{titre}</h2>
          <p className="mt-3 max-w-xl text-lg">Décrivez vos travaux et joignez quelques photos : nous vous rappelons pour convenir d&apos;une visite.</p>
        </div>
        <Link href={travaux ? `/contact?travaux=${travaux}` : "/contact"} className="btn shrink-0 bg-white text-nuit-900 hover:bg-nuit-900 hover:text-white">Demander un devis</Link>
      </div>
    </section>
  );
}
