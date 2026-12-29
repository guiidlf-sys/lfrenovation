"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Download, Loader2, Plus, Printer, Send, TriangleAlert } from "lucide-react";
import type { Devis, LigneDocument } from "@/lib/types";
import { calculerTotaux, ligneHT } from "@/lib/calculs";
import { euros } from "@/lib/format";
import { magasin } from "@/lib/store";
import { Marque } from "@/components/ui/logo";
import { adresseClient, ligneVide, useActions } from "./actions";
import { usePro } from "./donnees";
import { ChoixClient, Totaux } from "./partages";
import { Champ, Lien, Nombre, Saisie, Tete, Texte } from "./ui";

const RANGS = 10;
const remplie = (l: LigneDocument) => !!l.designation.trim() || !!l.prix;

/** Le devis vierge à l'écran : la même feuille que sur papier, enregistrée au fil de la saisie. */
export function FeuilleDevis() {
  const { db, parametres: { site, facturation }, enregistrer, essayer, demander, nonEnregistre } = usePro();
  const a = useActions();
  const normal = facturation.regime_tva === "normal";
  const tva = normal ? facturation.tva_defaut : 0;
  const [d, setD] = useState<Devis>(() => a.nouveauDevis({ lignes: Array.from({ length: RANGS }, () => ligneVide(tva)) }));
  const [etat, setEtat] = useState<"vierge" | "attente" | "ok" | "echec">("vierge");
  const [numero, setNumero] = useState<string | null>(null);
  const attribue = useRef<string | null>(null);
  const version = useRef(0);
  const statut = useRef(d.statut);
  const cours = useRef<Promise<Devis | null>>(Promise.resolve(null));
  const m = (x: Partial<Devis>) => { version.current++; setEtat("attente"); setD((y) => ({ ...y, ...x })); };
  const ligne = (id: string, x: Partial<LigneDocument>) => m({ lignes: d.lignes.map((l) => (l.id === id ? { ...l, ...x } : l)) });
  const datesOk = !d.date_validite || d.date_validite >= d.date_emission;
  const t = calculerTotaux(d.lignes);

  /** Un seul enregistrement à la fois, pour que le devis ne reçoive qu'un numéro. */
  const sauver = () => {
    const v = version.current;
    cours.current = cours.current.catch(() => null).then(async () => {
      const lignes = d.lignes.filter(remplie);
      const { total_ht, total_tva, total_ttc } = calculerTotaux(lignes);
      const n = attribue.current ?? (await essayer(() => magasin.numeroDevis(d.date_emission)));
      attribue.current = n;
      const ok = n ? await enregistrer("devis", { ...d, statut: statut.current, numero: n, lignes: lignes.length ? lignes : d.lignes.slice(0, 1), total_ht, total_tva, total_ttc }) : null;
      if (ok) setNumero(ok.numero);
      if (v === version.current) setEtat(ok ? "ok" : "echec");
      return ok;
    });
    return cours.current;
  };
  useEffect(() => {
    nonEnregistre.current = etat === "attente" || etat === "echec";
    if (etat !== "attente" || !datesOk) return;
    const x = setTimeout(() => void sauver(), 900);
    return () => clearTimeout(x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, etat]);
  useEffect(() => () => { nonEnregistre.current = false; }, [nonEnregistre]);

  const pdf = async () => { const x = await sauver(); if (x) await a.telechargerPdf({ genre: "devis", doc: x }); };
  const envoyer = async () => {
    const x = await sauver();
    if (x && (await a.envoyer({ genre: "devis", doc: x })) && (await demander({ titre: "Marquer le devis comme envoyé ?", texte: "Il apparaîtra dans vos devis sans réponse.", oui: "Oui, il est envoyé" }))) {
      if (await enregistrer("devis", { ...x, statut: "envoye" }, "Devis marqué « Envoyé ».")) statut.current = "envoye";
    }
  };
  const vierge = () => a.telechargerPdf({ genre: "devis", vierge: true, doc: a.nouveauDevis({ lignes: Array.from({ length: RANGS }, () => ligneVide(0)) }) });
  const pret = etat !== "vierge" && datesOk;
  const case_ = "!rounded-none !border-transparent !bg-transparent hover:!bg-orange-50 focus:!bg-white";

  return (
    <>
      <Tete titre="Devis vierge" retour={["/pro/devis", "Tous les devis"]}>
        <button className="btn btn-clair" onClick={() => void vierge()}><Printer className="size-5" aria-hidden />Copie papier</button>
        <button className="btn btn-clair" disabled={!pret} onClick={() => void pdf()}><Download className="size-5" aria-hidden />PDF</button>
        <button className="btn btn-orange" disabled={!pret} onClick={() => void envoyer()}><Send className="size-5" aria-hidden />Envoyer</button>
      </Tete>
      <p role="status" className="mb-4 flex min-h-7 flex-wrap items-center gap-2 font-semibold">
        {!datesOk ? <><TriangleAlert className="size-5 text-[#96182a]" aria-hidden />La date de validité doit suivre la date du devis.</>
          : etat === "vierge" ? <span className="font-normal text-gris-700">Remplissez la feuille : elle s&apos;enregistre toute seule.</span>
          : etat === "attente" ? <><Loader2 className="size-5 animate-spin" aria-hidden />Enregistrement…</>
          : etat === "ok" ? <><Check className="size-5 text-[#14613a]" aria-hidden />Enregistré dans vos devis, n° {numero}. <Lien href={`/pro/devis/${d.id}`} className="underline">Ouvrir la fiche</Lien></>
          : <><TriangleAlert className="size-5 text-[#96182a]" aria-hidden />Pas encore enregistré. <button className="underline" onClick={() => void sauver()}>Réessayer</button></>}
      </p>
      <div className="mx-auto max-w-4xl border border-gris-300 bg-white p-4 shadow-haut md:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <div className="mb-3 grid w-56 place-items-center bg-[#1d232e] py-1.5"><Marque className="h-12 w-auto" /></div>
            <p className="titre text-2xl uppercase">{site.nom}</p>
            <p className="text-[15px] leading-relaxed">{site.legal.forme_juridique && <>{site.legal.forme_juridique}<br /></>}{site.adresse}<br />{site.code_postal} {site.ville}<br />Tél. : {site.telephone}{site.legal.siret && <><br />SIRET : N° {site.legal.siret}</>}</p>
          </div>
          <div className="grid content-start gap-3">
            <p className="bg-[#bfbfbf] px-3 py-2 text-center text-lg font-bold">DEVIS{numero && ` : ${numero}`}</p>
            <ChoixClient valeur={d.client_id} onValeur={(id, c) => m({ client_id: id, adresse_chantier: d.adresse_chantier && d.adresse_chantier !== adresseClient(db.clients.find((k) => k.id === d.client_id)) ? d.adresse_chantier : adresseClient(c) })} />
            <Champ label="Objet"><Saisie valeur={d.objet} onValeur={(objet) => m({ objet })} /></Champ>
            <Champ label="Adresse du chantier"><Saisie valeur={d.adresse_chantier} onValeur={(adresse_chantier) => m({ adresse_chantier })} /></Champ>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 bg-[#bfbfbf] p-3 sm:grid-cols-2">
          <Champ label="Date"><Saisie type="date" valeur={d.date_emission} onValeur={(v) => v && m({ date_emission: v })} /></Champ>
          <Champ label="Valable jusqu'au"><Saisie type="date" valeur={d.date_validite ?? ""} onValeur={(v) => m({ date_validite: v || null })} /></Champ>
        </div>
        <div className="mt-5 border-2 border-nuit-900">
          <div aria-hidden className="hidden grid-cols-[4rem_1fr_5rem_8rem_9rem] divide-x divide-nuit-900 border-b-2 border-nuit-900 bg-[#bfbfbf] text-center text-[15px] font-bold md:grid">
            {["N°", "DESCRIPTION", "QTÉ", "PRIX UNITAIRE", normal ? "TOTAL HT" : "TOTAL HT/TTC"].map((x) => <span key={x} className="py-2.5">{x}</span>)}
          </div>
          <ol>
            {d.lignes.map((l, i) => (
              <li key={l.id} className="grid grid-cols-[2.5rem_1fr_1.3fr_1.3fr] border-b border-nuit-900 last:border-b-0 md:grid-cols-[4rem_1fr_5rem_8rem_9rem] md:divide-x md:divide-nuit-900">
                <span className="chiffres row-span-2 grid place-items-center border-r border-nuit-900 font-semibold md:row-span-1 md:border-r-0">{i + 1}</span>
                <span className="col-span-3 md:col-span-1"><Texte rows={1} className={`champ field-sizing-content resize-none ${case_}`} aria-label={`Description, ligne ${i + 1}`} valeur={l.designation} onValeur={(designation) => ligne(l.id, { designation })} placeholder="Description" /></span>
                <Nombre decimales={3} className={`text-center ${case_}`} aria-label={`Quantité, ligne ${i + 1}`} placeholder="Qté" valeur={remplie(l) ? l.quantite : 0} onValeur={(quantite) => ligne(l.id, { quantite })} />
                <Nombre suffixe="€" className={`text-right ${case_}`} aria-label={`Prix unitaire, ligne ${i + 1}`} placeholder="Prix" valeur={l.prix} onValeur={(prix) => ligne(l.id, { prix, quantite: l.quantite || 1 })} />
                <Nombre suffixe="€" className={`text-right font-semibold ${case_}`} aria-label={`Total, ligne ${i + 1}`} placeholder="Total" valeur={ligneHT(l)} onValeur={(prix) => ligne(l.id, { prix, quantite: 1 })} />
              </li>
            ))}
          </ol>
          {!normal && <p className="chiffres flex items-center justify-between gap-4 border-t-2 border-nuit-900 px-3 py-3 text-xl font-bold"><span className="text-base">TOTAL HT/TTC</span>{t.total_ttc ? euros(t.total_ttc) : ""}</p>}
        </div>
        {normal && <Totaux t={t} regime="normal" />}
        <button type="button" className="btn btn-clair btn-petit mt-4" onClick={() => setD({ ...d, lignes: [...d.lignes, ligneVide(tva)] })}><Plus className="size-5" aria-hidden />Ajouter une ligne</button>
        <p className="mt-4 text-[15px] text-gris-600">Vous pouvez écrire seulement le total : le prix unitaire suit. Les conditions, la gestion des déchets et la case « Bon pour accord » s&apos;ajoutent au PDF.</p>
      </div>
    </>
  );
}
