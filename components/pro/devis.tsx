"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Copy, Download, Lock, Plus, Receipt, Send, Trash2, Upload } from "lucide-react";
import type { Devis, StatutDevis } from "@/lib/types";
import { calculerTotaux, statutDevis } from "@/lib/calculs";
import { aujourdhui, correspond, dateFr, euros, nomClient } from "@/lib/format";
import { csvDevis, blobCsv } from "@/lib/csv";
import { STATUTS_DEVIS, TAUX_TVA, TYPES_FACTURE } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { telecharger } from "@/lib/telecharger";
import { ZoneDepot } from "@/components/ui/fichiers";
import { adresseClient, ligneVide, useActions } from "./actions";
import { usePro } from "./donnees";
import { ChoixChantier, ChoixClient, EditeurLignes, LigneFichier } from "./partages";
import { BarreEnregistrer, Bloc, Champ, Choix, Etiquette, Fenetre, Filtres, Lien, Nombre, Recherche, Saisie, Tete, Texte, Vide } from "./ui";

type Filtre = "tous" | "attente" | StatutDevis;
const TRIS = [["date-", "Plus récents"], ["date+", "Plus anciens"], ["montant-", "Montant décroissant"], ["montant+", "Montant croissant"], ["client+", "Client de A à Z"], ["numero-", "Numéro"], ["statut+", "Statut"]] as const;

export function ListeDevis() {
  const { db } = usePro();
  const a = useActions();
  const q = useSearchParams().get("statut") as Filtre | null;
  const [filtre, setFiltre] = useState<Filtre>(q ?? "tous");
  const [rech, setRech] = useState("");
  const [tri, setTri] = useState<string>("date-");
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const lignes = useMemo(() => db.devis.map((d) => ({ d, statut: statutDevis(d), client: nomClient(db.clients.find((c) => c.id === d.client_id)) })), [db.devis, db.clients]);
  const passe = (s: StatutDevis, f: Filtre) => f === "tous" || (f === "attente" ? s === "envoye" || s === "en_attente" : s === f);
  const vus = useMemo(() => {
    const ordre = Object.keys(STATUTS_DEVIS);
    const sens = tri.endsWith("-") ? -1 : 1;
    const cle = tri.slice(0, -1);
    return lignes
      .filter((x) => passe(x.statut, filtre) && (!du || x.d.date_emission >= du) && (!au || x.d.date_emission <= au) && correspond(rech, x.d.numero, x.client, x.d.objet, x.d.adresse_chantier, String(x.d.total_ttc).replace(".", ",")))
      .sort((x, y) => sens * (cle === "montant" ? x.d.total_ttc - y.d.total_ttc : cle === "client" ? x.client.localeCompare(y.client, "fr") : cle === "numero" ? (x.d.numero ?? "").localeCompare(y.d.numero ?? "", "fr", { numeric: true }) : cle === "statut" ? ordre.indexOf(x.statut) - ordre.indexOf(y.statut) : x.d.date_emission.localeCompare(y.d.date_emission) || x.d.created_at.localeCompare(y.d.created_at)));
  }, [lignes, filtre, rech, tri, du, au]);
  const n = (f: Filtre) => lignes.filter((x) => passe(x.statut, f)).length;
  return (
    <>
      <Tete titre="Devis">
        <button className="btn btn-clair" onClick={() => void a.telechargerPdf({ genre: "devis", vierge: true, doc: a.nouveauDevis({ lignes: Array.from({ length: 10 }, () => ligneVide(0)) }) })}><Download className="size-5" aria-hidden />Devis vierge</button>
        <Lien href="/pro/devis/nouveau?importer=1" className="btn btn-clair"><Upload className="size-5" aria-hidden />Ajouter un PDF</Lien>
        <Lien href="/pro/devis/nouveau" className="btn btn-orange"><Plus className="size-5" aria-hidden />Nouveau devis</Lien>
      </Tete>
      <Filtres label="Filtrer par statut" valeur={filtre} onValeur={setFiltre} options={[{ v: "tous", t: "Tous", n: n("tous") }, { v: "attente", t: "Sans réponse", n: n("attente") }, ...(Object.keys(STATUTS_DEVIS) as StatutDevis[]).map((s) => ({ v: s as Filtre, t: STATUTS_DEVIS[s].label, n: n(s) }))]} />
      <div className="my-4 flex flex-wrap gap-3">
        <Recherche valeur={rech} onValeur={setRech} placeholder="Client, numéro, travaux, montant" />
        <Choix aria-label="Trier les devis" className="!w-auto flex-1 sm:flex-none" valeur={tri} onValeur={setTri} options={TRIS} />
        <details className="w-full lg:w-auto"><summary className="inline-flex min-h-12 items-center px-1 font-semibold underline">Filtrer par date</summary>
          <div className="mt-2 flex flex-wrap gap-3"><Champ label="Du"><Saisie type="date" valeur={du} onValeur={setDu} /></Champ><Champ label="Au"><Saisie type="date" valeur={au} onValeur={setAu} /></Champ></div></details>
      </div>
      {vus.length ? (
        <>
          <ul className="carte divide-y divide-gris-200 overflow-hidden">
            {vus.map(({ d, statut, client }) => (
              <li key={d.id}>
                <Lien href={`/pro/devis/${d.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition hover:bg-orange-50 md:grid-cols-[1.3fr_2fr_auto_8rem_8.5rem] md:px-5">
                  <strong className="md:truncate">{client}</strong>
                  <strong className="chiffres text-right md:order-4">{euros(d.total_ttc)}</strong>
                  <span className="col-span-2 truncate text-gris-700 md:col-span-1">{d.objet || "Sans objet"}</span>
                  <span className="md:order-5"><Etiquette ton={STATUTS_DEVIS[statut].ton}>{STATUTS_DEVIS[statut].label}</Etiquette></span>
                  <span className="chiffres text-right text-[15px] text-gris-600 md:order-3">{d.numero}<br className="hidden md:block" /><span className="ml-2 md:ml-0">{dateFr(d.date_emission)}</span></span>
                </Lien>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="chiffres text-gris-700">{vus.length} devis, <strong>{euros(vus.reduce((s, x) => s + x.d.total_ttc, 0))}</strong> TTC</p>
            <button className="btn btn-clair btn-petit" onClick={() => void telecharger(blobCsv(csvDevis(vus.map((x) => x.d), db.clients)), `devis-${aujourdhui()}.csv`)}><Download className="size-5" aria-hidden />Exporter pour Excel (CSV)</button>
          </div>
        </>
      ) : db.devis.length ? <Vide titre="Aucun devis ne correspond" texte="Essayez un autre mot ou retirez les filtres."><button className="btn btn-clair" onClick={() => { setFiltre("tous"); setRech(""); setDu(""); setAu(""); }}>Tout afficher</button></Vide>
        : <Vide titre="Votre premier devis" texte="Créez-le ici, ou ajoutez un devis que vous avez déjà en PDF ou en photo."><Lien href="/pro/devis/nouveau" className="btn btn-orange">Nouveau devis</Lien></Vide>}
    </>
  );
}

export function PageDevis() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const { db } = usePro();
  const a = useActions();
  const existant = db.devis.find((d) => d.id === id);
  if (id !== "nouveau" && !existant) return <Vide titre="Ce devis n'existe plus"><Lien href="/pro/devis" className="btn btn-nuit">Retour aux devis</Lien></Vide>;
  const client = db.clients.find((c) => c.id === params.get("client"));
  const demande = db.demandes.find((d) => d.id === params.get("demande"));
  const neuf = () => a.nouveauDevis({
    client_id: client?.id ?? null, adresse_chantier: demande?.adresse || adresseClient(client), objet: demande?.type_travaux ?? "", chantier_id: params.get("chantier"),
    ...(params.get("importer") && { source: "importe" as const, statut: "envoye" as const, conditions: "", lignes: [{ ...ligneVide(10), designation: "Travaux selon devis joint", unite: "forfait" }] }) });
  return <EditeurDevis key={existant?.id ?? `nouveau-${params}`} initial={existant} creer={neuf} />;
}

function EditeurDevis({ initial, creer }: { initial?: Devis; creer: () => Devis }) {
  const pro = usePro();
  const { db, enregistrer, supprimer, demander, essayer, dire, nonEnregistre } = pro;
  const a = useActions();
  const router = useRouter();
  const [d, setD] = useState<Devis>(() => initial ?? creer());
  const [occupe, setOccupe] = useState(false);
  const [facturer, setFacturer] = useState(false);
  const [envoiFichier, setEnvoiFichier] = useState(false);
  const base = initial ?? null;
  const modifie = !base || JSON.stringify(d) !== JSON.stringify(base);
  const m = <K extends keyof Devis>(k: K, v: Devis[K]) => setD((x) => ({ ...x, [k]: v }));
  const verrou = base?.statut === "accepte" && d.statut === "accepte";
  const statut = statutDevis(d);
  const importe = d.source === "importe";
  const factures = base ? db.factures.filter((f) => f.devis_id === base.id) : [];

  const sauver = async (x: Devis = d, message = "Devis enregistré.") => {
    if (importe && !x.fichier && !base) return dire("Ajoutez d'abord le PDF ou la photo du devis.", true), null;
    if (x.date_validite && x.date_validite < x.date_emission) return dire("La date de validité doit suivre la date du devis.", true), null;
    setOccupe(true);
    const r = await essayer(async () => {
      const numero = x.numero?.trim() || (await magasin.numeroDevis(x.date_emission));
      return { ...x, numero, ...calculTot(x) };
    });
    const ok = r && (await enregistrer("devis", r, message));
    setOccupe(false);
    if (!ok) return null;
    setD(ok);
    nonEnregistre.current = false;
    if (!base) router.replace(`/pro/devis/${ok.id}`);
    return ok;
  };
  /** Les actions portent toujours sur la version enregistrée. */
  const aJour = async () => (modifie ? sauver() : d);
  const changerStatut = (v: string) => {
    const s = v as StatutDevis;
    const x = { ...d, statut: s, date_reponse: s === "accepte" || s === "refuse" ? (d.date_reponse ?? aujourdhui()) : null };
    if (base) void sauver(x, `Devis marqué « ${STATUTS_DEVIS[s].label} ».`);
    else setD(x);
  };
  const premiere = d.lignes.find((l) => l.type === "ligne");

  return (
    <>
      <Tete titre={base ? `Devis ${d.numero}` : importe ? "Ajouter un devis existant" : "Nouveau devis"} retour={["/pro/devis", "Tous les devis"]} etiquette={base && <Etiquette ton={STATUTS_DEVIS[statut].ton}>{STATUTS_DEVIS[statut].label}</Etiquette>}>
        {base && <>
          <button className="btn btn-clair" onClick={async () => { const x = await aJour(); if (x) await a.telechargerPdf({ genre: "devis", doc: x }); }}><Download className="size-5" aria-hidden />PDF</button>
          <button className="btn btn-orange" onClick={async () => { const x = await aJour(); if (x && (await a.envoyer({ genre: "devis", doc: x })) && x.statut === "brouillon" && (await demander({ titre: "Marquer le devis comme envoyé ?", texte: "Il apparaîtra dans vos devis sans réponse.", oui: "Oui, il est envoyé" }))) await sauver({ ...x, statut: "envoye" }, "Devis marqué « Envoyé »."); }}><Send className="size-5" aria-hidden />Envoyer</button>
        </>}
      </Tete>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          {verrou && <p className="flex gap-3 rounded-xl bg-[#dcf3e4] p-4 text-[#14613a]"><Lock className="mt-0.5 size-5 shrink-0" aria-hidden /><span><strong>Devis accepté : son contenu est verrouillé.</strong> Pour des travaux en plus, dupliquez-le et faites signer le nouveau devis.</span></p>}
          {importe && (
            <Bloc titre="Document d'origine">
              {d.fichier ? <LigneFichier f={d.fichier}>{!verrou && <button type="button" className="grid size-11 place-items-center rounded-lg hover:bg-gris-100" aria-label="Retirer le fichier" onClick={() => m("fichier", null)}><Trash2 className="size-5" /></button>}</LigneFichier>
                : <ZoneDepot multiple={false} accept=".pdf,.jpg,.jpeg,.png,.webp,.heic" titre="Choisir le PDF ou photographier le devis" aide="PDF ou photo, 15 Mo maximum" occupe={envoiFichier} onFichiers={async ([f]) => { setEnvoiFichier(true); const j = await essayer(() => magasin.televerser("prive", "devis", f)); if (j) m("fichier", j); setEnvoiFichier(false); }} />}
            </Bloc>
          )}
          <Bloc titre="Client et chantier">
            {base && db.comptes_clients.some((k) => k.client_id === d.client_id) && <p className="mb-4 rounded-lg bg-gris-100 px-4 py-3">{d.statut === "brouillon" ? "Ce client a un compte. Il verra ce devis dans son espace dès que vous le marquerez « Envoyé »." : "Le client voit ce devis et son PDF dans son espace."}</p>}
            <fieldset disabled={verrou} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ChoixClient disabled={verrou} valeur={d.client_id} onValeur={(id, c) => setD((x) => ({ ...x, client_id: id, adresse_chantier: x.adresse_chantier && x.adresse_chantier !== adresseClient(db.clients.find((k) => k.id === x.client_id)) ? x.adresse_chantier : adresseClient(c) }))} />
              <ChoixChantier valeur={d.chantier_id} onValeur={(v) => m("chantier_id", v)} clientId={d.client_id} />
              <Champ label="Objet du devis"><Saisie valeur={d.objet} onValeur={(v) => m("objet", v)} placeholder="Par exemple : rénovation de la cuisine" /></Champ>
              <Champ label="Adresse du chantier"><Saisie valeur={d.adresse_chantier} onValeur={(v) => m("adresse_chantier", v)} /></Champ>
              <Champ label="Date du devis"><Saisie type="date" required valeur={d.date_emission} onValeur={(v) => v && m("date_emission", v)} /></Champ>
              <Champ label="Valable jusqu'au"><Saisie type="date" valeur={d.date_validite ?? ""} onValeur={(v) => m("date_validite", v || null)} /></Champ>
              {!importe && <><Champ label="Début des travaux prévu"><Saisie type="date" valeur={d.date_travaux ?? ""} onValeur={(v) => m("date_travaux", v || null)} /></Champ>
              <Champ label="Durée estimée"><Saisie valeur={d.duree_travaux} onValeur={(v) => m("duree_travaux", v)} placeholder="Par exemple : 3 semaines" /></Champ></>}
              <Champ label="Numéro" aide={base ? undefined : "Laissez vide : il sera attribué automatiquement."}><Saisie valeur={d.numero ?? ""} onValeur={(v) => m("numero", v || null)} placeholder="Automatique" /></Champ>
            </fieldset>
          </Bloc>
          {importe && premiere ? (
            <Bloc titre="Montant du devis">
              <fieldset disabled={verrou} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Champ label="Montant HT"><Nombre suffixe="€" valeur={premiere.prix} onValeur={(v) => m("lignes", d.lignes.map((l) => (l === premiere ? { ...l, prix: v } : l)))} /></Champ>
                <Champ label="TVA"><Choix valeur={String(premiere.tva)} onValeur={(v) => m("lignes", d.lignes.map((l) => (l === premiere ? { ...l, tva: Number(v) } : l)))} options={TAUX_TVA.map((x) => [String(x), `${String(x).replace(".", ",")} %`] as const)} /></Champ>
              </fieldset>
              <p className="chiffres mt-4 text-xl font-bold">Total TTC : {euros(calculerTotaux(d.lignes).total_ttc)}</p>
            </Bloc>
          ) : <Bloc titre="Travaux"><EditeurLignes lecture={verrou} lignes={d.lignes} onLignes={(l) => m("lignes", l)} /></Bloc>}
          <Bloc titre="Notes et conditions">
            <fieldset disabled={verrou} className="grid gap-4">
              <Champ label="Notes visibles sur le devis"><Texte valeur={d.notes} onValeur={(v) => m("notes", v)} /></Champ>
              <Champ label="Conditions"><Texte valeur={d.conditions} onValeur={(v) => m("conditions", v)} /></Champ>
            </fieldset>
          </Bloc>
          <BarreEnregistrer modifie={modifie} occupe={occupe} onEnregistrer={() => void sauver()} onAnnuler={base ? () => setD(base) : undefined} texte={base ? "Enregistrer" : "Enregistrer le devis"} />
        </div>
        <aside className="space-y-6">
          <Bloc titre="Statut">
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-1" role="group" aria-label="Statut du devis">
              {(Object.keys(STATUTS_DEVIS) as StatutDevis[]).map((s) => <button key={s} type="button" aria-pressed={statut === s} disabled={occupe} onClick={() => changerStatut(s)} className="flex min-h-12 items-center justify-start rounded-lg border border-gris-200 px-2 hover:border-nuit-900 aria-pressed:border-2 aria-pressed:border-nuit-900"><Etiquette ton={STATUTS_DEVIS[s].ton}>{STATUTS_DEVIS[s].label}</Etiquette></button>)}
            </div>
          </Bloc>
          {base && (
            <Bloc titre="Facturation">
              {factures.length > 0 && <ul className="mb-4 divide-y divide-gris-200">{factures.map((f) => <li key={f.id}><Lien href={`/pro/factures/${f.id}`} className="flex justify-between gap-2 py-2.5 hover:text-orange-700"><span>{f.numero ?? "Brouillon"}<span className="block text-[15px] text-gris-600">{TYPES_FACTURE[f.type]}</span></span><strong className="chiffres">{euros(f.total_ttc)}</strong></Lien></li>)}</ul>}
              {d.statut === "accepte" ? <button className="btn btn-nuit w-full" onClick={() => setFacturer(true)}><Receipt className="size-5" aria-hidden />Transformer en facture</button> : <p className="text-gris-600">Marquez le devis « Accepté » pour le transformer en facture.</p>}
            </Bloc>
          )}
          {base && (
            <div className="grid gap-2">
              <button className="btn btn-clair" onClick={async () => { const x = await aJour(); const c = x && (await a.dupliquerDevis(x)); if (c) router.push(`/pro/devis/${c.id}`); }}><Copy className="size-5" aria-hidden />Dupliquer</button>
              <button className="btn text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => {
                if (!(await demander({ titre: `Supprimer le devis ${base.numero} ?`, texte: "Il disparaîtra définitivement. Les factures déjà créées sont conservées.", oui: "Supprimer", danger: true }))) return;
                nonEnregistre.current = false;
                if (await supprimer("devis", base.id, "Devis supprimé.")) { if (base.fichier) await magasin.effacerFichier("prive", base.fichier.path).catch(() => undefined); router.push("/pro/devis"); }
              }}><Trash2 className="size-5" aria-hidden />Supprimer</button>
            </div>
          )}
        </aside>
      </div>
      {facturer && base && <FenetreFacturer devis={base} onFermer={() => setFacturer(false)} />}
    </>
  );
}
const calculTot = (x: Devis) => { const { total_ht, total_tva, total_ttc } = calculerTotaux(x.lignes); return { total_ht, total_tva, total_ttc }; };

function FenetreFacturer({ devis, onFermer }: { devis: Devis; onFermer: () => void }) {
  const { parametres } = usePro();
  const a = useActions();
  const router = useRouter();
  const [pct, setPct] = useState(parametres.facturation.acompte_defaut);
  const acomptes = a.facturesDe(devis).filter((f) => f.type === "acompte");
  const deja = acomptes.reduce((s, f) => s + f.total_ttc, 0);
  const faire = async (type: "facture" | "acompte") => {
    const f = await a.facturerDevis(devis, type, pct);
    if (f) router.push(`/pro/factures/${f.id}`);
  };
  return (
    <Fenetre titre="Transformer en facture" etroite onFermer={onFermer}>
      <p className="chiffres mb-5">Devis de <strong>{euros(devis.total_ttc)}</strong>{deja > 0 && <>, dont <strong>{euros(deja)}</strong> d&apos;acompte déjà facturé</>}.</p>
      <div className="grid gap-4">
        <div className="rounded-xl border border-gris-200 p-4">
          <h3 className="text-lg">Demander un acompte</h3>
          <div className="mt-3 flex items-end gap-3"><Champ label="Pourcentage" className="flex-1"><Nombre suffixe="%" valeur={pct} onValeur={setPct} /></Champ><button className="btn btn-nuit" disabled={pct <= 0 || pct > 100} onClick={() => void faire("acompte")}>Créer</button></div>
          <p className="chiffres mt-2 text-gris-600">Soit environ {euros((devis.total_ttc * pct) / 100)}</p>
        </div>
        <div className="rounded-xl border border-gris-200 p-4">
          <h3 className="text-lg">{acomptes.length ? "Facturer le solde" : "Facturer la totalité"}</h3>
          <p className="mt-1 text-gris-600">{acomptes.length ? "Les acomptes sont déduits automatiquement." : "Toutes les lignes du devis sont reprises."}</p>
          <button className="btn btn-orange mt-3 w-full" onClick={() => void faire("facture")}>Créer la facture de {euros(devis.total_ttc - deja)}</button>
        </div>
      </div>
      <p className="mt-4 text-[15px] text-gris-600">La facture est créée en brouillon : vous pourrez la vérifier avant de l&apos;émettre.</p>
    </Fenetre>
  );
}
