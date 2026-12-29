"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, FileText, Image as IconeImage, Pencil, Plus, Trash2 } from "lucide-react";
import type { Client, DocumentFichier, FichierJoint, LigneDocument } from "@/lib/types";
import { calculerTotaux, ligneHT } from "@/lib/calculs";
import { dateFr, euros, nomClient, taille } from "@/lib/format";
import { CATEGORIES_DOCUMENT, TAUX_TVA, UNITES } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { telecharger } from "@/lib/telecharger";
import { ZoneDepot } from "@/components/ui/fichiers";
import { Photo } from "@/components/ui/photo";
import { clientVide, ligneVide } from "./actions";
import { usePro } from "./donnees";
import { Champ, Choix, Fenetre, Nombre, Saisie, Texte } from "./ui";

/* ------------------------------------------------------------- Clients */
export function FenetreClient({ initial, onFermer, onOk }: { initial?: Partial<Client>; onFermer: () => void; onOk?: (c: Client) => void }) {
  const { enregistrer, dire, db } = usePro();
  const [c, setC] = useState(() => clientVide(initial));
  const [occupe, setOccupe] = useState(false);
  const m = (k: keyof Client) => (v: string) => setC((x) => ({ ...x, [k]: v }));
  const existe = db.clients.some((x) => x.id === c.id);
  return (
    <Fenetre titre={existe ? "Modifier le client" : "Nouveau client"} onFermer={onFermer}>
      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault();
        if (!c.nom.trim() && !c.societe.trim()) return dire("Indiquez au moins un nom ou une société.", true);
        setOccupe(true);
        const r = await enregistrer("clients", c, existe ? "Client modifié." : "Client ajouté.");
        setOccupe(false);
        if (r) { onOk?.(r); onFermer(); }
      }}>
        <Champ label="Type de client" className="sm:col-span-2"><Choix valeur={c.type} onValeur={m("type")} options={[["particulier", "Particulier"], ["professionnel", "Professionnel"]]} /></Champ>
        {c.type === "professionnel" && <><Champ label="Société"><Saisie valeur={c.societe} onValeur={m("societe")} /></Champ><Champ label="SIRET"><Saisie valeur={c.siret} onValeur={m("siret")} inputMode="numeric" /></Champ></>}
        <Champ label="Prénom"><Saisie valeur={c.prenom} onValeur={m("prenom")} /></Champ>
        <Champ label="Nom"><Saisie valeur={c.nom} onValeur={m("nom")} /></Champ>
        <Champ label="Téléphone"><Saisie type="tel" valeur={c.telephone} onValeur={m("telephone")} /></Champ>
        <Champ label="E-mail"><Saisie type="email" valeur={c.email} onValeur={m("email")} /></Champ>
        <Champ label="Adresse" className="sm:col-span-2"><Saisie valeur={c.adresse} onValeur={m("adresse")} /></Champ>
        <Champ label="Code postal"><Saisie valeur={c.code_postal} onValeur={m("code_postal")} inputMode="numeric" /></Champ>
        <Champ label="Ville"><Saisie valeur={c.ville} onValeur={m("ville")} /></Champ>
        <Champ label="Notes personnelles" className="sm:col-span-2"><Texte valeur={c.notes} onValeur={m("notes")} /></Champ>
        <button className="btn btn-orange sm:col-span-2" disabled={occupe}>Enregistrer le client</button>
      </form>
    </Fenetre>
  );
}

export function ChoixClient({ valeur, onValeur, disabled }: { valeur: string | null; onValeur: (id: string | null, c?: Client) => void; disabled?: boolean }) {
  const { db } = usePro();
  const [nouveau, setNouveau] = useState(false);
  const liste = [...db.clients].sort((a, b) => nomClient(a).localeCompare(nomClient(b), "fr"));
  return (
    <Champ label="Client">
      {(id) => (
        <>
          <div className="flex gap-2">
            <Choix id={id} disabled={disabled} valeur={valeur ?? ""} onValeur={(v) => onValeur(v || null, db.clients.find((c) => c.id === v))} options={[["", "Choisir un client"], ...liste.map((c) => [c.id, `${nomClient(c)}${c.ville ? ` (${c.ville})` : ""}`] as const)]} />
            {!disabled && <button type="button" className="btn btn-clair btn-petit shrink-0" onClick={() => setNouveau(true)}><Plus className="size-5" aria-hidden />Nouveau</button>}
          </div>
          {nouveau && <FenetreClient onFermer={() => setNouveau(false)} onOk={(c) => onValeur(c.id, c)} />}
        </>
      )}
    </Champ>
  );
}
export function ChoixChantier({ valeur, onValeur, clientId }: { valeur: string | null; onValeur: (id: string | null) => void; clientId?: string | null }) {
  const { db } = usePro();
  const liste = db.chantiers.filter((c) => !clientId || c.client_id === clientId || c.id === valeur);
  return <Champ label="Chantier"><Choix valeur={valeur ?? ""} onValeur={(v) => onValeur(v || null)} options={[["", "Aucun chantier"], ...liste.map((c) => [c.id, c.nom] as const)]} /></Champ>;
}

/* ------------------------------------------------------------- Lignes de devis et de facture */
export function EditeurLignes({ lignes, onLignes, lecture = false }: { lignes: LigneDocument[]; onLignes: (l: LigneDocument[]) => void; lecture?: boolean }) {
  const { parametres: { facturation: f } } = usePro();
  const tva = f.regime_tva === "normal" ? f.tva_defaut : 0;
  // Un document qui contient déjà de la TVA continue de la montrer : ses totaux doivent rester justes.
  const regime = lignes.some((l) => l.tva > 0) ? "normal" : f.regime_tva;
  const sansTva = regime !== "normal";
  const maj = (id: string, x: Partial<LigneDocument>) => onLignes(lignes.map((l) => (l.id === id ? { ...l, ...x } : l)));
  const bouger = (i: number, d: number) => {
    const l = [...lignes];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    onLignes(l);
  };
  const t = calculerTotaux(lignes);
  if (lecture)
    return (
      <>
        <ul className="divide-y divide-gris-200 border-y border-gris-200">
          {lignes.map((l) => l.type === "titre" ? <li key={l.id} className="titre bg-gris-50 px-2 py-2.5">{l.designation}</li> : (
            <li key={l.id} className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 px-2 py-3">
              <span className="min-w-0 whitespace-pre-line">{l.designation}</span>
              <span className="chiffres row-start-2 text-[15px] text-gris-600">{String(l.quantite).replace(".", ",")} {l.unite} × {euros(l.prix)}{!sansTva && `, TVA ${String(l.tva).replace(".", ",")} %`}</span>
              <span className="chiffres w-28 text-right font-semibold">{euros(ligneHT(l))}</span>
            </li>
          ))}
        </ul>
        <Totaux t={t} regime={regime} />
      </>
    );
  const bouton = "grid size-11 place-items-center rounded-lg text-gris-600 hover:bg-gris-100 hover:text-nuit-900 disabled:opacity-30";
  return (
    <>
      <ol className="space-y-3">
        {lignes.map((l, i) => (
          <li key={l.id} className="rounded-xl border border-gris-200 bg-white p-3 md:p-4">
            {l.type === "titre" ? (
              <Champ label="Titre de section"><Saisie valeur={l.designation} onValeur={(v) => maj(l.id, { designation: v })} className="font-bold" /></Champ>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-12">
                <Champ label="Description" className="col-span-2 md:col-span-12"><Texte rows={2} valeur={l.designation} onValeur={(v) => maj(l.id, { designation: v })} placeholder="Par exemple : fourniture et pose de carrelage" /></Champ>
                <Champ label="Quantité" className="md:col-span-3"><Nombre decimales={3} valeur={l.quantite} onValeur={(v) => maj(l.id, { quantite: v })} /></Champ>
                <Champ label="Unité" className="md:col-span-3"><Choix valeur={l.unite} onValeur={(v) => maj(l.id, { unite: v })} options={[...new Set([...UNITES, l.unite])].map((u) => [u, u] as const)} /></Champ>
                <Champ label="Prix HT" className="md:col-span-3"><Nombre suffixe="€" valeur={l.prix} onValeur={(v) => maj(l.id, { prix: v })} /></Champ>
                {!sansTva && <Champ label="TVA" className="md:col-span-3"><Choix valeur={String(l.tva)} onValeur={(v) => maj(l.id, { tva: Number(v) })} options={[...new Set([...TAUX_TVA, l.tva])].map((x) => [String(x), `${String(x).replace(".", ",")} %`] as const)} /></Champ>}
              </div>
            )}
            <div className="mt-2 flex items-center">
              <button type="button" className={bouton} disabled={!i} onClick={() => bouger(i, -1)} aria-label="Monter la ligne"><ArrowUp className="size-5" /></button>
              <button type="button" className={bouton} disabled={i === lignes.length - 1} onClick={() => bouger(i, 1)} aria-label="Descendre la ligne"><ArrowDown className="size-5" /></button>
              <button type="button" className={bouton} onClick={() => onLignes([...lignes.slice(0, i + 1), { ...l, id: crypto.randomUUID() }, ...lignes.slice(i + 1)])} aria-label="Dupliquer la ligne"><Copy className="size-5" /></button>
              <button type="button" className={bouton} onClick={() => onLignes(lignes.filter((x) => x.id !== l.id))} aria-label="Supprimer la ligne"><Trash2 className="size-5" /></button>
              {l.type === "ligne" && <span className="chiffres ml-auto text-lg font-bold">{euros(ligneHT(l))} <span className="text-[15px] font-normal text-gris-600">HT</span></span>}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-nuit btn-petit" onClick={() => onLignes([...lignes, ligneVide(lignes.findLast((l) => l.type === "ligne")?.tva ?? tva)])}><Plus className="size-5" aria-hidden />Ajouter une ligne</button>
        <button type="button" className="btn btn-clair btn-petit" onClick={() => onLignes([...lignes, ligneVide(tva, "titre")])}>Ajouter un titre</button>
        <button type="button" className="btn btn-clair btn-petit" onClick={() => onLignes([...lignes, { ...ligneVide(lignes.findLast((l) => l.type === "ligne")?.tva ?? tva), designation: "Remise commerciale", quantite: -1, unite: "forfait" }])}>Ajouter une remise</button>
      </div>
      <Totaux t={t} regime={regime} />
    </>
  );
}
export function Totaux({ t, regime }: { t: ReturnType<typeof calculerTotaux>; regime: "normal" | "franchise" | "attente" }) {
  return (
    <dl className="chiffres mt-6 ml-auto max-w-sm space-y-2 text-lg" aria-live="polite">
      <div className="flex justify-between"><dt>Total HT</dt><dd>{euros(t.total_ht)}</dd></div>
      {regime === "normal" && t.parTaux.map((x) => <div key={x.taux} className="flex justify-between text-gris-600"><dt>TVA {String(x.taux).replace(".", ",")} %</dt><dd>{euros(x.montant)}</dd></div>)}
      <div className="flex justify-between rounded-lg bg-nuit-900 px-4 py-3 text-xl font-bold text-white"><dt>{regime === "normal" ? "Total TTC" : "Total"}</dt><dd>{euros(t.total_ttc)}</dd></div>
      {regime === "attente" && <p className="text-[15px] text-orange-700">TVA non précisée. Choisissez le régime dans Paramètres avant d'envoyer ce document à un client.</p>}
    </dl>
  );
}

/* ------------------------------------------------------------- Fichiers */
export function LigneFichier({ f, children }: { f: FichierJoint; children?: React.ReactNode }) {
  const { essayer } = usePro();
  const [vue, setVue] = useState(false);
  const image = f.mime.startsWith("image/") && f.mime !== "image/heic";
  return (
    <div className="flex items-center gap-3 py-2">
      {image ? <button type="button" onClick={() => setVue(true)} className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-gris-100" aria-label={`Voir ${f.nom}`}><Photo seau="prive" src={f.path} alt="" /></button>
        : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-gris-100 text-nuit-700">{f.mime.startsWith("image/") ? <IconeImage aria-hidden /> : <FileText aria-hidden />}</span>}
      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.nom}</span><span className="text-[15px] text-gris-600">{taille(f.taille)}</span></span>
      <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label={`Télécharger ${f.nom}`} onClick={() => void essayer(async () => telecharger(await magasin.lireFichier("prive", f.path), f.nom))}><Download className="size-5" /></button>
      {children}
      {vue && <Fenetre titre={f.nom} onFermer={() => setVue(false)}><div className="relative h-[70dvh]"><Photo seau="prive" src={f.path} alt={f.nom} className="object-contain" /></div></Fenetre>}
    </div>
  );
}

export function GestionDocuments({ documents, clientId = null, chantierId = null, categorie }: { documents: DocumentFichier[]; clientId?: string | null; chantierId?: string | null; categorie?: string }) {
  const { enregistrer, supprimer, demander, essayer, db, dire } = usePro();
  const [occupe, setOccupe] = useState(false);
  const [edite, setEdite] = useState<DocumentFichier | null>(null);
  const deposer = async (fichiers: File[]) => {
    setOccupe(true);
    let n = 0;
    for (const f of fichiers) {
      const j = await essayer(() => magasin.televerser("prive", "documents", f));
      if (j && (await enregistrer("documents", { id: crypto.randomUUID(), nom: j.nom, path: j.path, mime: j.mime, taille: j.taille, categorie: categorie ?? (j.mime.startsWith("image/") ? "Photos" : "Autres"), client_id: clientId, chantier_id: chantierId, created_at: new Date().toISOString() }))) n++;
    }
    setOccupe(false);
    if (n) dire(n > 1 ? `${n} documents ajoutés.` : "Document ajouté.");
  };
  return (
    <>
      <ZoneDepot onFichiers={deposer} occupe={occupe} titre="Déposer des documents ou prendre une photo" />
      <ul className="mt-4 divide-y divide-gris-200">
        {[...documents].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((d) => (
          <li key={d.id}>
            <LigneFichier f={d}>
              <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label={`Renommer ou classer ${d.nom}`} onClick={() => setEdite(d)}><Pencil className="size-5" /></button>
              <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label={`Supprimer ${d.nom}`} onClick={async () => {
                if (!(await demander({ titre: "Supprimer ce document ?", texte: d.nom, oui: "Supprimer", danger: true }))) return;
                if (await supprimer("documents", d.id, "Document supprimé.")) await magasin.effacerFichier("prive", d.path);
              }}><Trash2 className="size-5" /></button>
            </LigneFichier>
            <p className="-mt-1 pb-2 pl-15 text-[15px] text-gris-600">{[d.categorie, dateFr(d.created_at), d.client_id && nomClient(db.clients.find((c) => c.id === d.client_id)), d.chantier_id && db.chantiers.find((c) => c.id === d.chantier_id)?.nom].filter(Boolean).join(", ")}</p>
          </li>
        ))}
      </ul>
      {edite && (
        <Fenetre titre="Classer le document" etroite onFermer={() => setEdite(null)}>
          <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (edite.nom.trim() && (await enregistrer("documents", edite, "Document modifié."))) setEdite(null); }}>
            <Champ label="Nom"><Saisie valeur={edite.nom} onValeur={(v) => setEdite({ ...edite, nom: v })} required /></Champ>
            <Champ label="Catégorie"><Choix valeur={edite.categorie} onValeur={(v) => setEdite({ ...edite, categorie: v })} options={CATEGORIES_DOCUMENT.map((c) => [c, c] as const)} /></Champ>
            <ChoixClient valeur={edite.client_id} onValeur={(v) => setEdite({ ...edite, client_id: v })} />
            <ChoixChantier valeur={edite.chantier_id} onValeur={(v) => setEdite({ ...edite, chantier_id: v })} />
            <button className="btn btn-orange">Enregistrer</button>
          </form>
        </Fenetre>
      )}
    </>
  );
}
