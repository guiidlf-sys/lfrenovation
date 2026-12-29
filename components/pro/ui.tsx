"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { Etiquette, Fenetre } from "@/components/ui/fenetre";
import { usePro } from "./donnees";

export { Etiquette, Fenetre };

/** Lien interne qui prévient si une saisie n'est pas enregistrée. */
export function Lien({ href, onClick, ...p }: React.ComponentProps<typeof Link> & { href: string }) {
  const { nonEnregistre, aller } = usePro();
  return (
    <Link href={href} {...p} onClick={(e) => {
      onClick?.(e);
      if (nonEnregistre.current && !e.metaKey && !e.ctrlKey) { e.preventDefault(); void aller(href); }
    }} />
  );
}

export function Tete({ titre, retour, children, etiquette }: { titre: string; retour?: [string, string]; children?: React.ReactNode; etiquette?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {retour && <Lien href={retour[0]} className="mb-1 -ml-1 inline-flex min-h-11 items-center gap-2 px-1 font-semibold text-gris-600 hover:text-nuit-900"><ArrowLeft className="size-5" aria-hidden />{retour[1]}</Lien>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-[1.75rem] leading-tight md:text-4xl">{titre}</h1>
        {etiquette}
        {children && <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto [&>.btn]:flex-1 sm:[&>.btn]:flex-none">{children}</div>}
      </div>
    </div>
  );
}

export function Bloc({ titre, actions, children, className = "" }: { titre?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`carte p-4 md:p-6 ${className}`}>
      {titre && <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{titre}</h2>{actions}</div>}
      {children}
    </section>
  );
}

export function Champ({ label, aide, className = "", children }: { label: string; aide?: string; className?: string; children: React.ReactElement<{ id?: string; "aria-describedby"?: string }> | ((id: string) => React.ReactNode) }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {typeof children === "function" ? children(id) : <children.type {...children.props} id={id} aria-describedby={aide ? `${id}-aide` : undefined} />}
      {aide && <p id={`${id}-aide`} className="mt-1 text-[15px] text-gris-600">{aide}</p>}
    </div>
  );
}

type SaisieProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { valeur: string; onValeur: (v: string) => void };
export const Saisie = ({ valeur, onValeur, className = "", ...p }: SaisieProps) => <input className={`champ ${className}`} {...p} value={valeur} onChange={(e) => onValeur(e.target.value)} />;
export const Texte = ({ valeur, onValeur, ...p }: { valeur: string; onValeur: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) => (
  <textarea className="champ" rows={3} {...p} value={valeur} onChange={(e) => onValeur(e.target.value)} />
);
export const Choix = ({ valeur, onValeur, options, className = "", ...p }: { valeur: string; onValeur: (v: string) => void; options: readonly (readonly [string, string])[] } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange">) => (
  <select className={`champ ${className}`} {...p} value={valeur} onChange={(e) => onValeur(e.target.value)}>
    {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
  </select>
);

/** Champ numérique qui accepte la virgule française et n'efface pas la saisie en cours. */
export function Nombre({ valeur, onValeur, decimales = 2, suffixe, className = "", ...p }: { valeur: number; onValeur: (n: number) => void; decimales?: number; suffixe?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const ecrire = (n: number) => (n ? String(n).replace(".", ",") : "");
  const [texte, setTexte] = useState(ecrire(valeur));
  const lire = (s: string) => {
    const n = Number(s.replace(/[\s\u202f\u00a0€]/g, "").replace(",", "."));
    return Number.isFinite(n) ? Math.round(n * 10 ** decimales) / 10 ** decimales : 0;
  };
  useEffect(() => {
    setTexte((t) => (lire(t) === valeur ? t : ecrire(valeur)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valeur]);
  return (
    <span className="relative block">
      <input {...p} inputMode="decimal" className={`champ chiffres ${suffixe ? "pr-9" : ""} ${className}`} placeholder={p.placeholder ?? "0"} value={texte}
        onChange={(e) => { setTexte(e.target.value); onValeur(lire(e.target.value)); }} onBlur={() => setTexte(ecrire(lire(texte)))} />
      {suffixe && <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-gris-600" aria-hidden>{suffixe}</span>}
    </span>
  );
}

export function Recherche({ valeur, onValeur, placeholder }: { valeur: string; onValeur: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-0 flex-1 basis-64">
      <Search className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-gris-500" aria-hidden />
      <input type="search" className="champ pl-11" value={valeur} onChange={(e) => onValeur(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Filtres<T extends string>({ valeur, onValeur, options, label }: { valeur: T; onValeur: (v: T) => void; options: { v: T; t: string; n?: number }[]; label: string }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === valeur} onClick={() => onValeur(o.v)}
          className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3.5 font-semibold transition ${o.v === valeur ? "border-nuit-900 bg-nuit-900 text-white" : "border-gris-300 bg-white hover:border-nuit-900"}`}>
          {o.t}{o.n !== undefined && <span className={`chiffres text-[15px] ${o.v === valeur ? "text-nuit-300" : "text-gris-600"}`}>{o.n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Vide({ titre, texte, children }: { titre: string; texte?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-gris-300 px-6 py-12 text-center">
      <p className="titre text-xl">{titre}</p>
      {texte && <p className="mx-auto mt-1 max-w-md text-gris-600">{texte}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function Onglets<T extends string>({ valeur, onValeur, options }: { valeur: T; onValeur: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <div role="tablist" className="-mx-4 mb-6 flex overflow-x-auto border-b border-gris-300 px-4 md:mx-0 md:px-0">
      {options.map(([v, t]) => (
        <button key={v} role="tab" aria-selected={v === valeur} onClick={() => onValeur(v)}
          className="min-h-12 shrink-0 border-b-[3px] border-transparent px-4 font-semibold text-gris-600 hover:text-nuit-900 aria-selected:border-orange-600 aria-selected:text-nuit-900">{t}</button>
      ))}
    </div>
  );
}

/** Barre d'enregistrement toujours visible pendant une saisie. */
export function BarreEnregistrer({ modifie, occupe, onEnregistrer, onAnnuler, texte = "Enregistrer" }: { modifie: boolean; occupe?: boolean; onEnregistrer: () => void; onAnnuler?: () => void; texte?: string }) {
  const { nonEnregistre } = usePro();
  useEffect(() => {
    nonEnregistre.current = modifie;
    return () => { nonEnregistre.current = false; };
  }, [modifie, nonEnregistre]);
  if (!modifie) return null;
  return (
    <div className="sticky bottom-[calc(4.75rem+max(env(safe-area-inset-bottom),var(--badge,0px)))] z-30 mt-6 flex items-center gap-3 rounded-xl bg-nuit-900 p-3 pl-5 text-white shadow-haut lg:bottom-[max(1rem,var(--badge,0px))]">
      <span className="mr-auto hidden font-semibold sm:block">Modifications non enregistrées</span>
      {onAnnuler && <button type="button" className="btn btn-petit hover:bg-white/10" onClick={onAnnuler}>Annuler</button>}
      <button type="button" className="btn btn-orange btn-petit flex-1 sm:flex-none" disabled={occupe} onClick={onEnregistrer}>{occupe ? "Enregistrement…" : texte}</button>
    </div>
  );
}
