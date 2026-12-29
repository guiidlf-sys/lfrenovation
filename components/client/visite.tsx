"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Check, Download, FileText, MessageCircle, Pause, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { fichierPublic } from "@/lib/config";

/*
 * Petite vidéo de présentation, dessinée par le site lui-même : chaque image dépend seulement du temps
 * écoulé, donc on peut mettre en pause, avancer ou revenir comme dans une vraie vidéo. Aucun fichier à charger.
 */
const borner = (x: number) => Math.min(1, Math.max(0, x));
/** Avancement de 0 à 1 d'un mouvement commencé à `a` et qui dure `d` secondes, avec ralenti d'arrivée. */
const mv = (t: number, a: number, d = 0.5) => 1 - (1 - borner((t - a) / d)) ** 3;
const frappe = (s: string, t: number, a: number, d: number) => s.slice(0, Math.round(borner((t - a) / d) * s.length));
const entre = (a: number, b: number, k: number) => a + (b - a) * k;

type P = { t: number; prenom: string; photo: string; nom: string };
function Entre({ t, a, dy = 18, dx = 0, ech = 1, className = "", children }: { t: number; a: number; dy?: number; dx?: number; ech?: number; className?: string; children?: React.ReactNode }) {
  const k = mv(t, a);
  return <div className={className} style={{ opacity: k, transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px) scale(${entre(ech, 1, k)})` }}>{children}</div>;
}
/** Doigt qui se déplace d'un point à l'autre et appuie. */
function Doigt({ t, pas }: { t: number; pas: [number, number, number][] }) {
  let x = pas[0][1], y = pas[0][2], appui = 0;
  for (const [quand, px, py] of pas.slice(1)) {
    const k = mv(t, quand - 0.8, 0.8);
    x = entre(x, px, k); y = entre(y, py, k);
    if (t >= quand && t < quand + 0.35) appui = Math.sin(((t - quand) / 0.35) * Math.PI);
  }
  return <span className="absolute top-0 left-0 z-20 -mt-5 -ml-5 size-10 rounded-full border-2 border-white bg-orange-500/75 shadow-haut" style={{ opacity: mv(t, pas[0][0], 0.3) * (1 - mv(t, pas[pas.length - 1][0] + 0.7, 0.3)), transform: `translate(${x}px, ${y}px) scale(${1 - appui * 0.3})` }} />;
}
const Feuille = ({ titre, children }: { titre: string; children: React.ReactNode }) => (
  <div className="absolute inset-0 overflow-hidden rounded-2xl bg-white text-nuit-900 shadow-haut"><p className="titre border-b border-gris-200 px-5 py-3.5 text-lg">{titre}</p>{children}</div>
);

function Bienvenue({ t, nom }: P) {
  const trait = (a: number, d = 0.9) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - mv(t, a, d) });
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center">
      <svg viewBox="0 0 64 60" className="h-44" fill="none">
        <path d="M46 10.5V4h6.5v11.8" stroke="#fff" strokeWidth="5" {...trait(1.7, 0.5)} />
        <path d="M13.5 30v24.5H31" stroke="#fff" strokeWidth="7" {...trait(0.9)} />
        <path d="M38.5 58V33.5H54" stroke="#fff" strokeWidth="7" {...trait(1.1)} />
        <path d="M38.5 45H51" stroke="#fff" strokeWidth="7" {...trait(1.6, 0.4)} />
        <path d="M3 29 32 6l29 23" stroke="#e8641b" strokeWidth="7" {...trait(0.2)} />
      </svg>
      <Entre t={t} a={2.1} className="titre mt-7 text-3xl text-white">{nom}</Entre>
    </div>
  );
}
function Demande({ t, photo }: P) {
  const envoye = mv(t, 6.3);
  const champ = (l: string, v: string, h = "h-12") => <div><p className="mb-1 text-[15px] font-semibold">{l}</p><p className={`${h} rounded-lg border border-gris-300 px-3 py-2.5`}>{v}</p></div>;
  return (
    <>
      <Feuille titre="Demande de devis">
        <div className="grid gap-3 px-5 pt-4">
          {champ("Type de travaux", frappe("Salle de bains", t, 0.5, 1))}
          {champ("Votre projet", frappe("Remplacer la baignoire par une douche de plain-pied.", t, 1.8, 2.2), "h-[4.4rem]")}
          <div className="flex h-15 gap-2.5">
            {[3.9, 4.3].map((a, i) => <Entre key={a} t={t} a={a} dy={-50} ech={1.3} className="h-full w-20 overflow-hidden rounded-lg bg-gris-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i ? fichierPublic("/images/plomberie.jpg") : photo} alt="" className="h-full w-full object-cover" /></Entre>)}
          </div>
          <p className="btn btn-orange">Envoyer ma demande</p>
        </div>
      </Feuille>
      <div className="absolute inset-0 grid place-content-center justify-items-center rounded-2xl bg-nuit-700 text-white" style={{ clipPath: `circle(${envoye * 130}% at 50% 84%)` }}>
        <span className="grid size-20 place-items-center rounded-2xl bg-orange-600" style={{ transform: `scale(${mv(t, 6.6)})` }}><Check className="size-11" /></span>
        <p className="titre mt-5 text-2xl">Demande envoyée</p>
      </div>
      <Doigt t={t} pas={[[4.7, 300, 250], [5.8, 180, 332]]} />
    </>
  );
}
function Messages({ t, nom, photo }: P) {
  const bulle = (a: number, moi: boolean, x: React.ReactNode) => <Entre t={t} a={a} ech={0.9} className={`flex ${moi ? "justify-end" : ""}`}><div className={`max-w-[80%] overflow-hidden rounded-2xl ${moi ? "origin-bottom-right rounded-br-sm bg-nuit-900 text-white" : "origin-bottom-left rounded-bl-sm bg-gris-100"}`}>{x}</div></Entre>;
  const points = (a: number, b: number) => t > a && t < b && <div className="absolute left-0 flex gap-1.5 rounded-2xl bg-gris-100 px-4 py-3.5">{[0, 1, 2].map((i) => <i key={i} className="size-2 rounded-full bg-gris-500" style={{ transform: `translateY(${Math.sin((t * 1.6 - i * 0.18) * Math.PI * 2) * 3}px)` }} />)}</div>;
  const T = ({ children }: { children: React.ReactNode }) => <p className="px-4 py-2.5">{children}</p>;
  return (
    <Feuille titre={`Messages avec ${nom}`}>
      <div className="grid gap-2.5 p-5">
        {bulle(0.5, true, <T>Bonjour, la douche peut être de plain-pied&nbsp;?</T>)}
        <div className="relative">{points(1.7, 3)}{bulle(3, false, <T>Oui, sans problème. Vous avez une photo du sol&nbsp;?</T>)}</div>
        {bulle(4.7, true, /* eslint-disable-next-line @next/next/no-img-element */ <img src={photo} alt="" className="h-24 w-44 object-cover" />)}
        <div className="relative">{points(5.5, 6.5)}{bulle(6.5, false, <T>Merci, je prépare le devis.</T>)}</div>
      </div>
    </Feuille>
  );
}
function Calendrier({ t }: P) {
  const choisi = t > 1.9, creneau = t > 3.5, confirme = t > 6;
  return (
    <>
      <Feuille titre="Proposer un rendez-vous">
        <div className="p-5">
          <div className="grid grid-cols-7 text-center text-[15px]">
            {["L", "M", "M", "J", "V", "S", "D"].map((j, i) => <span key={i} className="pb-1 font-semibold text-gris-600">{j}</span>)}
            {Array.from({ length: 28 }, (_, i) => i + 1).map((j) => <span key={j} className={`grid h-9 place-items-center rounded-lg font-semibold ${j === 16 && choisi ? "bg-orange-600 text-white" : j % 7 === 0 ? "text-gris-300" : ""}`} style={{ opacity: mv(t, 0.2 + j * 0.02, 0.3), transform: j === 16 && choisi ? `scale(${entre(1.35, 1, mv(t, 1.9))})` : undefined }}>{j}</span>)}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">{["8 h à 10 h", "10 h à 12 h", "14 h à 16 h"].map((c, i) => <Entre key={c} t={t} a={2.2 + i * 0.12} className={`rounded-lg border py-2.5 text-center text-[15px] font-semibold ${i === 1 && creneau ? "border-orange-600 bg-orange-600 text-white" : "border-gris-300"}`}>{c}</Entre>)}</div>
          <Entre t={t} a={4.4} className={`mt-3 flex items-center gap-3 rounded-lg p-3 ${confirme ? "bg-[#dcf3e4] text-[#14613a]" : "bg-[#fff0cf] text-[#7a4c00]"}`}>
            {confirme ? <Check className="size-6" style={{ transform: `scale(${entre(2, 1, mv(t, 6))})` }} /> : <CalendarDays className="size-6" />}
            <span className="font-semibold">{confirme ? "Mardi 16, 10 h : confirmé" : "Mardi 16, 10 h : en attente"}</span>
          </Entre>
        </div>
      </Feuille>
      <Doigt t={t} pas={[[0.8, 300, 300], [1.9, 90, 199], [3.5, 180, 296]]} />
    </>
  );
}
function Devis({ t }: P) {
  const total = Math.round(5940 * mv(t, 2.6, 1.2));
  const facture = mv(t, 5.4, 0.8);
  const ligne = (a: number, l: string, p: string) => <Entre key={l} t={t} a={a} dx={-20} dy={0} className="flex justify-between border-b border-gris-200 py-2.5"><span>{l}</span><span className="chiffres font-semibold">{p}</span></Entre>;
  return (
    <>
      <div className="absolute inset-0" style={{ transform: `translateY(${(1 - mv(t, 0.1, 0.8)) * 420 - facture * 14}px) scale(${1 - facture * 0.06})` }}>
        <Feuille titre="Devis">
          <div className="px-5 py-2">
            {ligne(0.9, "Dépose et évacuation", "850 €")}{ligne(1.3, "Douche et plomberie", "2 900 €")}{ligne(1.7, "Carrelage et joints", "1 650 €")}
            <Entre t={t} a={2.1} className="flex justify-between py-2.5 text-gris-600"><span>TVA 10 %</span><span className="chiffres">540 €</span></Entre>
            <Entre t={t} a={2.5} className="titre flex justify-between py-2 text-2xl"><span>Total TTC</span><span className="chiffres">{total.toLocaleString("fr-FR")} €</span></Entre>
            <Entre t={t} a={3.3} className="btn btn-nuit mt-3 w-full"><Download className="size-5" />Télécharger le PDF</Entre>
          </div>
        </Feuille>
      </div>
      <Doigt t={t} pas={[[3.4, 320, 200], [4.5, 180, 343]]} />
      <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-gris-200 bg-white p-5 text-nuit-900 shadow-haut" style={{ transform: `translateY(${(1 - facture) * 240}px)`, opacity: facture > 0 ? 1 : 0 }}>
        <p className="titre text-lg">Facture d&apos;acompte</p><p className="chiffres mt-1 text-2xl font-semibold">1 782 €</p>
        <span className="absolute top-5 right-5 rounded-md bg-[#dcf3e4] px-3 py-1.5 font-semibold text-[#14613a]" style={{ opacity: mv(t, 6.7, 0.3), transform: `rotate(-6deg) scale(${entre(2.2, 1, mv(t, 6.7, 0.35))})` }}>Payée</span>
      </div>
    </>
  );
}
function Fin({ t }: P) {
  return (
    <div className="absolute inset-0 grid content-center gap-4 text-white">
      {([[FileText, "Demander un devis"], [MessageCircle, "Écrire et envoyer des photos"], [CalendarDays, "Proposer un rendez-vous"], [Download, "Retrouver devis et factures"]] as const).map(([I, x], i) => (
        <Entre key={x} t={t} a={0.3 + i * 0.35} dx={40} dy={0} className="flex items-center gap-4 text-xl font-semibold"><span className="grid size-14 shrink-0 place-items-center rounded-xl bg-orange-600"><I className="size-7" /></span>{x}</Entre>
      ))}
    </div>
  );
}

const SCENES: { d: number; court: string; titre: (p: string) => string; texte: string; V: (p: P) => React.ReactNode }[] = [
  { d: 4.5, court: "Bienvenue", titre: (p) => `Bienvenue${p ? ` ${p}` : ""}`, texte: "Votre espace réunit tout votre projet. Voici comment il fonctionne.", V: Bienvenue },
  { d: 8.5, court: "Demande", titre: () => "Demandez votre devis", texte: "Décrivez vos travaux et ajoutez quelques photos. Votre demande arrive directement chez nous.", V: Demande },
  { d: 8.5, court: "Messages", titre: () => "Écrivez-nous", texte: "Une question, une photo, une idée : la messagerie garde tous nos échanges.", V: Messages },
  { d: 8.5, court: "Rendez-vous", titre: () => "Proposez un rendez-vous", texte: "Choisissez un jour et un créneau. Nous confirmons, et la date s'affiche dans votre calendrier.", V: Calendrier },
  { d: 9, court: "Devis", titre: () => "Retrouvez vos devis et factures", texte: "Ils apparaissent ici dès que nous les envoyons, avec leur PDF à télécharger.", V: Devis },
  { d: 4.5, court: "À vous", titre: () => "À vous de jouer", texte: "Vous pourrez revoir cette vidéo quand vous voulez depuis votre espace.", V: Fin },
];
const DEBUTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((s, x) => s + x.d, 0));
const DUREE = SCENES.reduce((s, x) => s + x.d, 0);

export function VisiteGuidee({ prenom, nom, action, onFermer }: { prenom: string; nom: string; action: { texte: string; faire: () => void }; onFermer: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [t, setT] = useState(0);
  const [lecture, setLecture] = useState(false);
  const calme = useRef(false);
  useEffect(() => {
    const d = dlg.current!;
    d.showModal();
    // Animations réduites sur l'appareil : la vidéo ne démarre pas seule et s'affiche étape par étape.
    calme.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calme.current) setT(SCENES[0].d - 0.1);
    else setLecture(true);
    return () => d.close();
  }, []);
  useEffect(() => {
    if (!lecture) return;
    let id = 0, avant = performance.now();
    const image = (n: number) => {
      const dt = Math.min(0.1, (n - avant) / 1000);
      avant = n;
      setT((x) => Math.min(DUREE, x + dt));
      id = requestAnimationFrame(image);
    };
    id = requestAnimationFrame(image);
    return () => cancelAnimationFrame(id);
  }, [lecture]);
  const fini = t >= DUREE;
  useEffect(() => { if (fini) setLecture(false); }, [fini]);

  const i = Math.max(0, DEBUTS.findLastIndex((d) => t >= d));
  const s = SCENES[i];
  const aller = useCallback((n: number) => {
    const k = Math.min(SCENES.length - 1, n);
    setT(calme.current ? DEBUTS[k] + SCENES[k].d - (k === SCENES.length - 1 ? 0 : 0.1) : DEBUTS[k]);
    if (!calme.current) setLecture(true);
  }, []);
  const local = t - DEBUTS[i];
  const rond = "grid size-12 shrink-0 place-items-center rounded-full hover:bg-white/15";
  return (
    <dialog ref={dlg} aria-labelledby="visite-titre" onCancel={(e) => { e.preventDefault(); onFermer(); }}
      className="m-auto max-h-[100dvh] w-full max-w-5xl overflow-y-auto bg-nuit-900 p-0 text-white shadow-haut backdrop:bg-nuit-950/75 sm:w-[calc(100vw-2rem)] sm:rounded-2xl max-sm:h-dvh max-sm:max-w-none">
      <div className="flex min-h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5 md:pl-8">
        <p className="font-semibold text-nuit-300">Votre espace en vidéo</p>
        <button type="button" className="btn text-white hover:bg-white/15" onClick={onFermer}>{fini ? "Fermer" : "Passer"}<X className="size-5" aria-hidden /></button>
      </div>
      <div className="grid items-center gap-5 px-5 md:grid-cols-[1fr_22.5rem] md:gap-12 md:px-8 md:pb-4">
        <div className="md:order-first max-md:order-last max-md:min-h-32" aria-live="polite">
          <div key={i}>
            <h2 id="visite-titre" className="text-2xl md:text-5xl">{s.titre(prenom)}</h2>
            <p className="mt-2 text-lg text-nuit-300 md:mt-4 md:text-xl">{s.texte}</p>
          </div>
          {fini && <div className="mt-5 flex flex-wrap gap-3 md:mt-8"><button type="button" autoFocus className="btn btn-orange" onClick={action.faire}>{action.texte}</button><button type="button" className="btn btn-verre" onClick={onFermer}>Découvrir mon espace</button></div>}
        </div>
        <div className="relative mx-auto h-[25.5rem] w-[min(22.5rem,100%)] overflow-hidden rounded-2xl" aria-hidden="true">
          <div className="absolute inset-0" style={{ opacity: Math.min(1, local / 0.25, i === SCENES.length - 1 ? 1 : (s.d - local) / 0.25) }}>
            <s.V t={local} prenom={prenom} nom={nom} photo={fichierPublic("/images/real-sdb-avant.jpg")} />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 pt-3 pb-4 md:px-6">
        <button type="button" className={rond} aria-label={fini ? "Revoir la vidéo" : lecture ? "Mettre en pause" : "Lire la vidéo"} onClick={() => { if (fini) { setT(0); setLecture(true); } else setLecture(!lecture); }}>{fini ? <RotateCcw /> : lecture ? <Pause /> : <Play />}</button>
        <div className="flex flex-1 gap-1.5">
          {SCENES.map((x, n) => (
            <button key={x.court} type="button" onClick={() => aller(n)} aria-current={n === i ? "step" : undefined} aria-label={`Partie ${n + 1} : ${x.court}`} className="group min-h-12 flex-1" style={{ flexGrow: x.d }}>
              <span className="block h-1.5 overflow-hidden rounded-full bg-white/25 group-hover:bg-white/40"><span className="block h-full origin-left bg-orange-500" style={{ transform: `scaleX(${borner((t - DEBUTS[n]) / x.d)})` }} /></span>
              <span className={`mt-1.5 hidden text-[15px] md:block ${n === i ? "font-semibold text-white" : "text-nuit-300"}`}>{x.court}</span>
            </button>
          ))}
        </div>
        <button type="button" className={rond} disabled={i === SCENES.length - 1} aria-label="Partie suivante" onClick={() => aller(i + 1)}><SkipForward /></button>
      </div>
      </div>
    </dialog>
  );
}
