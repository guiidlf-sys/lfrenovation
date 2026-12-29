"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Bell, Check, Download, Plus, Send, Trash2 } from "lucide-react";
import type { Facture } from "@/lib/types";
import { calculerTotaux, estDue, etatFacture, resteAPayer, totalPaye, type EtatFacture } from "@/lib/calculs";
import { aujourdhui, correspond, dateFr, euros, nomClient } from "@/lib/format";
import { blobCsv, csvFactures, csvPaiements } from "@/lib/csv";
import { ETATS_FACTURE, MOYENS_PAIEMENT, TYPES_FACTURE } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { telecharger } from "@/lib/telecharger";
import { adresseClient, useActions } from "./actions";
import { usePro } from "./donnees";
import { ChoixChantier, ChoixClient, EditeurLignes } from "./partages";
import { BarreEnregistrer, Bloc, Champ, Choix, Etiquette, Filtres, Lien, Nombre, Recherche, Saisie, Tete, Texte, Vide } from "./ui";

type Filtre = "toutes" | "dues" | EtatFacture;
export function ListeFactures() {
  const { db } = usePro();
  const [filtre, setFiltre] = useState<Filtre>((useSearchParams().get("etat") as Filtre) ?? "toutes");
  const [rech, setRech] = useState("");
  const [tri, setTri] = useState("date");
  const lignes = useMemo(() => db.factures.map((f) => ({ f, etat: etatFacture(f, db.paiements), client: nomClient(f.client_fige ?? db.clients.find((c) => c.id === f.client_id)), reste: resteAPayer(f, db.paiements) })), [db.factures, db.paiements, db.clients]);
  const passe = (x: (typeof lignes)[0], f: Filtre) => f === "toutes" || (f === "dues" ? estDue(x.f, db.paiements) : x.etat === f);
  const vues = lignes.filter((x) => passe(x, filtre) && correspond(rech, x.f.numero, x.client, x.f.objet, String(x.f.total_ttc).replace(".", ",")))
    .sort((a, b) => tri === "montant" ? b.f.total_ttc - a.f.total_ttc : tri === "client" ? a.client.localeCompare(b.client, "fr") : tri === "echeance" ? a.f.date_echeance.localeCompare(b.f.date_echeance) : Number(b.f.statut === "brouillon") - Number(a.f.statut === "brouillon") || b.f.date_emission.localeCompare(a.f.date_emission) || (b.f.numero ?? "").localeCompare(a.f.numero ?? ""));
  const n = (f: Filtre) => lignes.filter((x) => passe(x, f)).length;
  return (
    <>
      <Tete titre="Factures"><Lien href="/pro/factures/nouveau" className="btn btn-orange"><Plus className="size-5" aria-hidden />Nouvelle facture</Lien></Tete>
      <Filtres label="Filtrer par état" valeur={filtre} onValeur={setFiltre} options={[{ v: "toutes", t: "Toutes", n: n("toutes") }, { v: "dues", t: "Impayées", n: n("dues") }, ...(["en_retard", "partielle", "payee", "brouillon", "avoir", "annulee"] as const).map((e) => ({ v: e as Filtre, t: ETATS_FACTURE[e].label, n: n(e) }))]} />
      <div className="my-4 flex flex-wrap gap-3">
        <Recherche valeur={rech} onValeur={setRech} placeholder="Client, numéro, objet, montant" />
        <Choix aria-label="Trier les factures" className="!w-auto flex-1 sm:flex-none" valeur={tri} onValeur={setTri} options={[["date", "Plus récentes"], ["echeance", "Échéance la plus proche"], ["montant", "Montant décroissant"], ["client", "Client de A à Z"]]} />
      </div>
      {vues.length ? (
        <>
          <ul className="carte divide-y divide-gris-200 overflow-hidden">
            {vues.map(({ f, etat, client, reste }) => (
              <li key={f.id}><Lien href={`/pro/factures/${f.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition hover:bg-orange-50 md:grid-cols-[1.3fr_2fr_9rem_8rem_9.5rem] md:px-5">
                <strong className="md:truncate">{client}</strong>
                <span className="chiffres text-right md:order-4"><strong>{euros(f.total_ttc)}</strong>{etat === "partielle" && <span className="block text-[15px] text-gris-600">reste {euros(reste)}</span>}</span>
                <span className="col-span-2 truncate text-gris-700 md:col-span-1">{f.type !== "facture" && <span className="font-semibold">{TYPES_FACTURE[f.type]} : </span>}{f.objet || "Sans objet"}</span>
                <span className="md:order-5"><Etiquette ton={ETATS_FACTURE[etat].ton}>{ETATS_FACTURE[etat].label}</Etiquette></span>
                <span className="chiffres text-right text-[15px] text-gris-600 md:order-3">{f.numero ?? "Sans numéro"}<br className="hidden md:block" /><span className="ml-2 md:ml-0">{estDue(f, db.paiements) ? `échéance ${dateFr(f.date_echeance)}` : dateFr(f.date_emission)}</span></span>
              </Lien></li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="chiffres mr-auto text-gris-700">Reste à recevoir : <strong>{euros(vues.filter((x) => estDue(x.f, db.paiements)).reduce((s, x) => s + x.reste, 0))}</strong></p>
            <button className="btn btn-clair btn-petit" onClick={() => void telecharger(blobCsv(csvFactures(vues.map((x) => x.f), db.paiements, db.clients)), `factures-${aujourdhui()}.csv`)}><Download className="size-5" aria-hidden />Exporter les factures (CSV)</button>
            <button className="btn btn-clair btn-petit" onClick={() => void telecharger(blobCsv(csvPaiements(db.paiements, db.factures, db.clients)), `paiements-${aujourdhui()}.csv`)}><Download className="size-5" aria-hidden />Exporter les paiements (CSV)</button>
          </div>
        </>
      ) : <Vide titre={db.factures.length ? "Aucune facture ne correspond" : "Pas encore de facture"} texte={db.factures.length ? "Essayez un autre mot ou un autre filtre." : "Le plus simple : ouvrez un devis accepté et choisissez « Transformer en facture »."}><button className="btn btn-clair" onClick={() => { setFiltre("toutes"); setRech(""); }}>Tout afficher</button></Vide>}
    </>
  );
}

export function PageFacture() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const { db } = usePro();
  const a = useActions();
  const f = db.factures.find((x) => x.id === id);
  if (id !== "nouveau" && !f) return <Vide titre="Cette facture n'existe plus"><Lien href="/pro/factures" className="btn btn-nuit">Retour aux factures</Lien></Vide>;
  if (f && f.statut !== "brouillon") return <FactureEmise key={f.id} f={f} />;
  const c = db.clients.find((x) => x.id === params.get("client"));
  return <BrouillonFacture key={f?.id ?? "nouveau"} initial={f} creer={() => a.nouvelleFacture({ client_id: c?.id ?? null, adresse_chantier: adresseClient(c), chantier_id: params.get("chantier") })} />;
}

function BrouillonFacture({ initial, creer }: { initial?: Facture; creer: () => Facture }) {
  const { enregistrer, supprimer, demander, essayer, relire, dire, nonEnregistre, parametres } = usePro();
  const a = useActions();
  const router = useRouter();
  const [f, setF] = useState<Facture>(() => initial ?? creer());
  const [occupe, setOccupe] = useState(false);
  const modifie = !initial || JSON.stringify(f) !== JSON.stringify(initial);
  const m = <K extends keyof Facture>(k: K, v: Facture[K]) => setF((x) => ({ ...x, [k]: v }));
  const avoir = f.type === "avoir";
  const sauver = async () => {
    setOccupe(true);
    const { total_ht, total_tva, total_ttc } = calculerTotaux(f.lignes);
    const r = await enregistrer("factures", { ...f, total_ht, total_tva, total_ttc }, "Brouillon enregistré.");
    setOccupe(false);
    if (!r) return null;
    setF(r);
    nonEnregistre.current = false;
    if (!initial) router.replace(`/pro/factures/${r.id}`);
    return r;
  };
  const l = parametres.site.legal;
  const manque = [!l.siret && "SIRET", !parametres.site.adresse && "adresse de l'entreprise", !l.forme_juridique && "forme juridique", !l.assureur && "assurance décennale", parametres.facturation.regime_tva === "attente" && "régime de TVA"].filter(Boolean);
  const emettre = async () => {
    if (!f.client_id) return dire("Choisissez un client avant d'émettre la facture.", true);
    if (f.lignes.some((x) => !x.designation.trim())) return dire("Une ligne n'a pas de description.", true);
    const r = modifie ? await sauver() : f;
    if (!r) return;
    if (!(await demander({ titre: avoir ? "Émettre cet avoir ?" : "Émettre cette facture ?", texte: `Elle recevra son numéro définitif, à la date du jour, et ne pourra plus être modifiée ni supprimée.${manque.length ? ` Attention, il manque encore : ${manque.join(", ")} (Paramètres).` : ""}`, oui: "Émettre" }))) return;
    setOccupe(true);
    const e = await essayer(() => magasin.emettreFacture(r.id));
    if (e) { await relire("factures"); dire(`${TYPES_FACTURE[e.type]} ${e.numero} émise.`); }
    setOccupe(false);
  };
  return (
    <>
      <Tete titre={avoir ? "Avoir en brouillon" : f.type === "facture" ? "Facture en brouillon" : `${TYPES_FACTURE[f.type]} en brouillon`} retour={["/pro/factures", "Toutes les factures"]}>
        {initial && <button className="btn btn-clair" onClick={() => void a.telechargerPdf({ genre: "facture", doc: f })}><Download className="size-5" aria-hidden />Aperçu PDF</button>}
        <button className="btn btn-orange" disabled={occupe} onClick={() => void emettre()}><Check className="size-5" aria-hidden />Émettre</button>
      </Tete>
      <p className="mb-6 rounded-xl bg-gris-100 p-4 text-gris-700">Tant qu&apos;elle est en brouillon, vous pouvez tout changer. Le numéro est attribué au moment de l&apos;émission, pour que la suite des factures n&apos;ait jamais de trou.</p>
      <div className="space-y-6">
        <Bloc titre="Client et dates">
          <fieldset disabled={avoir} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ChoixClient disabled={avoir} valeur={f.client_id} onValeur={(id, c) => setF((x) => ({ ...x, client_id: id, adresse_chantier: x.adresse_chantier || adresseClient(c) }))} />
            <ChoixChantier valeur={f.chantier_id} onValeur={(v) => m("chantier_id", v)} clientId={f.client_id} />
            <Champ label="Objet"><Saisie valeur={f.objet} onValeur={(v) => m("objet", v)} /></Champ>
            <Champ label="Adresse du chantier"><Saisie valeur={f.adresse_chantier} onValeur={(v) => m("adresse_chantier", v)} /></Champ>
            <Champ label="Date de fin des travaux" aide="Date de la prestation, demandée sur les factures."><Saisie type="date" valeur={f.date_prestation ?? ""} onValeur={(v) => m("date_prestation", v || null)} /></Champ>
            {!avoir && <Champ label="À payer avant le"><Saisie type="date" min={f.date_emission} valeur={f.date_echeance} onValeur={(v) => v && m("date_echeance", v)} /></Champ>}
          </fieldset>
        </Bloc>
        <Bloc titre={avoir ? "Lignes annulées" : "Travaux facturés"}><EditeurLignes lecture={avoir} lignes={f.lignes} onLignes={(x) => m("lignes", x)} /></Bloc>
        <Bloc titre="Notes et conditions"><div className="grid gap-4"><Champ label="Notes visibles sur la facture"><Texte valeur={f.notes} onValeur={(v) => m("notes", v)} /></Champ><Champ label="Conditions de paiement"><Texte valeur={f.conditions} onValeur={(v) => m("conditions", v)} /></Champ></div></Bloc>
      </div>
      <BarreEnregistrer modifie={modifie} occupe={occupe} onEnregistrer={() => void sauver()} onAnnuler={initial ? () => setF(initial) : undefined} texte="Enregistrer le brouillon" />
      {initial && <button className="btn mt-6 text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (await demander({ titre: "Supprimer ce brouillon ?", oui: "Supprimer", danger: true })) { nonEnregistre.current = false; if (await supprimer("factures", initial.id, "Brouillon supprimé.")) router.push("/pro/factures"); } }}><Trash2 className="size-5" aria-hidden />Supprimer le brouillon</button>}
    </>
  );
}

function FactureEmise({ f }: { f: Facture }) {
  const { db, enregistrer, supprimer, demander } = usePro();
  const a = useActions();
  const router = useRouter();
  const etat = etatFacture(f, db.paiements);
  const reste = resteAPayer(f, db.paiements);
  const paye = totalPaye(db.paiements, f.id);
  const paiements = db.paiements.filter((p) => p.facture_id === f.id).sort((x, y) => x.date.localeCompare(y.date));
  const avoir = db.factures.find((x) => x.avoir_de === f.id);
  const origine = db.factures.find((x) => x.id === f.avoir_de);
  const devis = db.devis.find((d) => d.id === f.devis_id);
  const [p, setP] = useState({ montant: reste, date: aujourdhui(), moyen: "Virement", note: "" });
  const due = estDue(f, db.paiements);
  const remboursement = f.type === "avoir" && !!origine && totalPaye(db.paiements, origine.id) > 0 && reste < 0;
  const payer = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await enregistrer("paiements", { id: crypto.randomUUID(), facture_id: f.id, created_at: new Date().toISOString(), ...p, montant: remboursement ? -Math.abs(p.montant) : p.montant }, remboursement ? "Remboursement enregistré." : "Paiement enregistré.");
    if (r) setP((x) => ({ ...x, montant: Math.round((reste - r.montant) * 100) / 100, note: "" }));
  };
  return (
    <>
      <Tete titre={`${TYPES_FACTURE[f.type]} ${f.numero}`} retour={["/pro/factures", "Toutes les factures"]} etiquette={<Etiquette ton={ETATS_FACTURE[etat].ton}>{ETATS_FACTURE[etat].label}</Etiquette>}>
        <button className="btn btn-clair" onClick={() => void a.telechargerPdf({ genre: "facture", doc: f })}><Download className="size-5" aria-hidden />PDF</button>
        <button className="btn btn-orange" onClick={() => void a.envoyer({ genre: "facture", doc: f })}><Send className="size-5" aria-hidden />Envoyer</button>
      </Tete>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-6">
          <Bloc>
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <div><dt className="text-gris-600">Client</dt><dd className="font-semibold">{f.client_id ? <Lien href={`/pro/clients/${f.client_id}`} className="underline">{nomClient(f.client_fige)}</Lien> : nomClient(f.client_fige)}</dd></div>
              <div><dt className="text-gris-600">Objet</dt><dd className="font-semibold">{f.objet}</dd></div>
              <div><dt className="text-gris-600">Émise le</dt><dd className="font-semibold">{dateFr(f.date_emission)}</dd></div>
              {f.type !== "avoir" && <div><dt className="text-gris-600">Échéance</dt><dd className="font-semibold">{dateFr(f.date_echeance)}</dd></div>}
              {devis && <div><dt className="text-gris-600">Devis d&apos;origine</dt><dd><Lien href={`/pro/devis/${devis.id}`} className="font-semibold underline">{devis.numero}</Lien></dd></div>}
              {origine && <div><dt className="text-gris-600">Annule</dt><dd><Lien href={`/pro/factures/${origine.id}`} className="font-semibold underline">{origine.numero}</Lien></dd></div>}
              {avoir && <div><dt className="text-gris-600">Avoir</dt><dd><Lien href={`/pro/factures/${avoir.id}`} className="font-semibold underline">{avoir.numero ?? "Brouillon"}</Lien></dd></div>}
            </dl>
          </Bloc>
          <Bloc titre="Détail"><EditeurLignes lecture lignes={f.lignes} onLignes={() => undefined} />{(f.notes || f.conditions) && <p className="mt-6 whitespace-pre-line text-gris-700">{[f.notes, f.conditions].filter(Boolean).join("\n\n")}</p>}</Bloc>
        </div>
        <aside className="space-y-6">
          {(f.type !== "avoir" || remboursement || paiements.length > 0) && (
            <Bloc titre={f.type === "avoir" ? "Remboursement" : "Paiements"}>
              {f.statut !== "annulee" && <>
                <p className="chiffres titre text-3xl">{euros(Math.abs(reste))}</p>
                <p className="text-gris-600">{f.type === "avoir" ? "à rembourser" : "reste à recevoir"}</p>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-gris-200" role="img" aria-label={`${euros(paye)} réglés sur ${euros(f.total_ttc)}`}><div className="h-full rounded-full bg-[#1d8a50]" style={{ width: `${Math.min(100, (paye / f.total_ttc) * 100)}%` }} /></div>
              </>}
              {paiements.length > 0 && (
                <ul className="mt-4 divide-y divide-gris-200">
                  {paiements.map((x) => <li key={x.id} className="flex items-center gap-2 py-2"><span className="flex-1"><strong className="chiffres">{euros(x.montant)}</strong><span className="block text-[15px] text-gris-600">{dateFr(x.date)}, {x.moyen.toLowerCase()}{x.note && `, ${x.note}`}</span></span>
                    <button className="grid size-11 place-items-center rounded-lg hover:bg-gris-100" aria-label={`Supprimer le paiement de ${euros(x.montant)}`} onClick={async () => { if (await demander({ titre: "Supprimer ce paiement ?", texte: `${euros(x.montant)} du ${dateFr(x.date)}`, oui: "Supprimer", danger: true }) && await supprimer("paiements", x.id, "Paiement supprimé.")) setP((y) => ({ ...y, montant: Math.round((reste + x.montant) * 100) / 100 })); }}><Trash2 className="size-5" /></button></li>)}
                </ul>
              )}
              {(due || remboursement) && (
                <form className="mt-5 grid gap-4 border-t border-gris-200 pt-5" onSubmit={payer}>
                  <Champ label={remboursement ? "Montant remboursé" : "Montant reçu"} aide={remboursement ? undefined : "Changez le montant pour un paiement partiel."}><Nombre suffixe="€" valeur={Math.abs(p.montant)} onValeur={(v) => setP({ ...p, montant: v })} /></Champ>
                  <div className="grid grid-cols-2 gap-3"><Champ label="Date"><Saisie type="date" required valeur={p.date} onValeur={(v) => setP({ ...p, date: v })} /></Champ><Champ label="Moyen"><Choix valeur={p.moyen} onValeur={(v) => setP({ ...p, moyen: v })} options={MOYENS_PAIEMENT.map((x) => [x, x] as const)} /></Champ></div>
                  <Champ label="Note"><Saisie valeur={p.note} onValeur={(v) => setP({ ...p, note: v })} placeholder="N° de chèque par exemple" /></Champ>
                  <button className="btn btn-nuit">{remboursement ? "Enregistrer le remboursement" : "Enregistrer le paiement"}</button>
                </form>
              )}
            </Bloc>
          )}
          {due && (
            <Bloc titre="Rappel">
              <p className="mb-3 text-gris-600">{f.derniere_relance ? `Dernier rappel envoyé le ${dateFr(f.derniere_relance)}.` : "Aucun rappel envoyé."} Le message est déjà rédigé, vous n&apos;avez qu&apos;à l&apos;envoyer.</p>
              <button className="btn btn-clair w-full" onClick={async () => { if (await a.envoyer({ genre: "facture", doc: f }, true)) await enregistrer("factures", { ...f, derniere_relance: aujourdhui() }); }}><Bell className="size-5" aria-hidden />Envoyer un rappel</button>
            </Bloc>
          )}
          {f.type !== "avoir" && f.statut === "emise" && !avoir && (
            <button className="btn w-full text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (!(await demander({ titre: `Annuler la facture ${f.numero} ?`, texte: "Une facture émise ne se supprime pas : on l'annule avec un avoir du même montant.", oui: "Créer l'avoir" }))) return; const x = await a.creerAvoir(f); if (x) router.push(`/pro/factures/${x.id}`); }}>Annuler par un avoir</button>
          )}
        </aside>
      </div>
    </>
  );
}
