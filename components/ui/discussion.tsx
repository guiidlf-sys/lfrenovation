"use client";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, FileText, Paperclip, SendHorizontal, X } from "lucide-react";
import type { FichierJoint, Message } from "@/lib/types";
import { ACCEPT_FICHIERS, TAILLE_MAX_FICHIER, TYPES_FICHIERS } from "@/lib/config";
import { dateLongue, heureFr, taille, versISO, versISOHeure } from "@/lib/format";
import { magasin } from "@/lib/store";
import { telecharger } from "@/lib/telecharger";
import { alleger } from "./fichiers";
import { Fenetre } from "./fenetre";
import { Photo } from "./photo";

function Joint({ f }: { f: FichierJoint }) {
  const [vue, setVue] = useState(false);
  const [erreur, setErreur] = useState("");
  const image = f.mime.startsWith("image/") && f.mime !== "image/heic";
  const ouvrir = async () => {
    try { await telecharger(await magasin.lireFichier("prive", f.path), f.nom); } catch (e) { setErreur(e instanceof Error ? e.message : "Fichier introuvable."); }
  };
  return (
    <>
      {image ? (
        <button type="button" onClick={() => setVue(true)} className="relative block h-44 w-56 max-w-full overflow-hidden rounded-lg bg-gris-200" aria-label={`Agrandir ${f.nom}`}><Photo seau="prive" src={f.path} alt={f.nom} /></button>
      ) : (
        <button type="button" onClick={() => void ouvrir()} className="flex min-h-12 max-w-full items-center gap-3 rounded-lg bg-white px-3 py-2 text-left text-nuit-900"><FileText className="size-6 shrink-0 text-orange-600" aria-hidden /><span className="min-w-0"><span className="block truncate font-semibold">{f.nom}</span><span className="text-[15px] text-gris-600">{taille(f.taille)}</span></span></button>
      )}
      {erreur && <span role="alert" className="block text-[15px]">{erreur}</span>}
      {vue && <Fenetre titre={f.nom} onFermer={() => setVue(false)}><div className="relative h-[65dvh]"><Photo seau="prive" src={f.path} alt={f.nom} className="object-contain" /></div><button type="button" className="btn btn-clair mt-4" onClick={() => void ouvrir()}>Télécharger</button></Fenetre>}
    </>
  );
}

/** Fil de messages et zone d'écriture, identiques dans l'espace client et dans l'espace pro. */
export function Discussion({ messages, moi, vide, brouillon = "", onEnvoyer, className = "" }: {
  messages: Message[]; moi: Message["auteur"]; vide: string; brouillon?: string; onEnvoyer: (texte: string, fichiers: File[]) => Promise<void>; className?: string;
}) {
  const [texte, setTexte] = useState(brouillon);
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const fil = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (brouillon) { setTexte(brouillon); zone.current?.focus(); } }, [brouillon]);
  useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight }); }, [messages.length]);

  const envoyer = async () => {
    if (occupe || (!texte.trim() && !fichiers.length)) return;
    setOccupe(true);
    setErreur("");
    try {
      await onEnvoyer(texte.trim(), fichiers);
      setTexte("");
      setFichiers([]);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le message n'est pas parti. Réessayez.");
    }
    setOccupe(false);
    zone.current?.focus();
  };
  const joindre = async (liste: FileList | null) => {
    const bons: File[] = [];
    setErreur("");
    for (const f of Array.from(liste ?? [])) {
      const x = await alleger(f);
      if (!TYPES_FICHIERS.includes(x.type)) setErreur(`« ${f.name} » : ce format n'est pas accepté.`);
      else if (x.size > TAILLE_MAX_FICHIER) setErreur(`« ${f.name} » dépasse 15 Mo.`);
      else bons.push(x);
    }
    setFichiers((a) => [...a, ...bons].slice(0, 8));
  };
  const jour = (m: Message) => versISO(new Date(m.created_at));
  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div ref={fil} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4 md:p-6" role="log" aria-label="Messages" tabIndex={0}>
        {!messages.length && <p className="mx-auto max-w-sm py-10 text-center text-lg text-gris-600">{vide}</p>}
        {messages.map((m, i) => {
          const mien = m.auteur === moi;
          return (
            <div key={m.id}>
              {(i === 0 || jour(messages[i - 1]) !== jour(m)) && <p className="py-3 text-center text-[15px] font-semibold text-gris-600 first-letter:uppercase">{dateLongue(jour(m))}</p>}
              <div className={`flex flex-col gap-1.5 ${mien ? "items-end" : "items-start"}`}>
                <span className="sr-only">{mien ? "Vous" : "Reçu"} :</span>
                {m.texte && <p className={`max-w-[85%] rounded-2xl px-4 py-2.5 whitespace-pre-line [overflow-wrap:anywhere] md:max-w-[70%] ${mien ? "rounded-br-sm bg-nuit-900 text-white" : "rounded-bl-sm bg-gris-100"}`}>{m.texte}</p>}
                {m.fichiers.map((f) => <Joint key={f.path} f={f} />)}
                <span className="flex items-center gap-1 text-[13px] text-gris-600">{heureFr(versISOHeure(new Date(m.created_at)))}{mien && m.lu_at && <><CheckCheck className="size-4 text-orange-600" aria-hidden />Lu</>}</span>
              </div>
            </div>
          );
        })}
      </div>
      <form className="border-t border-gris-200 p-3 md:p-4" onSubmit={(e) => { e.preventDefault(); void envoyer(); }}>
        {erreur && <p role="alert" className="mb-2 font-semibold text-[#b3202f]">{erreur}</p>}
        {fichiers.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{fichiers.map((f, i) => <li key={i} className="flex max-w-full items-center rounded-lg bg-gris-100 pl-3"><span className="truncate text-[15px] font-semibold">{f.name}</span><button type="button" className="grid size-11 shrink-0 place-items-center" aria-label={`Retirer ${f.name}`} onClick={() => setFichiers((a) => a.filter((_, k) => k !== i))}><X className="size-4" /></button></li>)}</ul>}
        <div className="flex items-end gap-2">
          <label className="grid size-12 shrink-0 place-items-center rounded-lg text-nuit-700 hover:bg-gris-100 has-focus-visible:outline-3 has-focus-visible:outline-orange-500"><Paperclip aria-hidden /><span className="sr-only">Joindre une photo ou un document</span>
            <input type="file" multiple accept={ACCEPT_FICHIERS} className="sr-only" onChange={(e) => { const el = e.currentTarget; void joindre(el.files).finally(() => { el.value = ""; }); }} /></label>
          <textarea ref={zone} rows={1} maxLength={4000} aria-label="Votre message" placeholder="Votre message" className="champ field-sizing-content max-h-40 resize-none" value={texte} onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void envoyer(); } }} />
          <button className="btn btn-orange !px-3.5 sm:!px-6" disabled={occupe || (!texte.trim() && !fichiers.length)}><SendHorizontal className="size-5" aria-hidden /><span className="sr-only sm:not-sr-only">{occupe ? "Envoi…" : "Envoyer"}</span></button>
        </div>
      </form>
    </div>
  );
}
