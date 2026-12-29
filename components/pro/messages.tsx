"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import type { Message } from "@/lib/types";
import { correspond, dateFr, nomClient } from "@/lib/format";
import { magasin } from "@/lib/store";
import { Discussion } from "@/components/ui/discussion";
import { usePro } from "./donnees";
import { Fenetre, Lien, Recherche, Tete, Vide } from "./ui";

export function PageMessages() {
  const { db, relire, essayer } = usePro();
  const router = useRouter();
  const id = useSearchParams().get("client");
  const [rech, setRech] = useState("");
  const [choisir, setChoisir] = useState(false);
  const fils = useMemo(() => {
    const m = new Map<string, Message[]>();
    for (const x of [...db.messages].sort((a, b) => a.created_at.localeCompare(b.created_at))) m.set(x.client_id, [...(m.get(x.client_id) ?? []), x]);
    return m;
  }, [db.messages]);
  const nonLus = (l: Message[] = []) => l.filter((x) => x.auteur === "client" && !x.lu_at);
  const liste = [...fils].map(([k, l]) => ({ c: db.clients.find((x) => x.id === k), l })).filter((x) => x.c && correspond(rech, nomClient(x.c), x.c.nom, x.l.at(-1)!.texte)).sort((a, b) => b.l.at(-1)!.created_at.localeCompare(a.l.at(-1)!.created_at));
  const client = db.clients.find((c) => c.id === id);
  const messages = (id && fils.get(id)) || [];
  const compte = db.comptes_clients.some((k) => k.client_id === id);

  // Ouvrir une conversation marque ses messages comme lus.
  const aLire = nonLus(messages).map((x) => x.id).join();
  useEffect(() => {
    if (!aLire) return;
    const lu_at = new Date().toISOString();
    const lire = async () => { for (const x of nonLus(messages)) await magasin.enregistrer("messages", { ...x, lu_at }); await relire("messages"); };
    void essayer(lire);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aLire]);

  const envoyer = async (texte: string, fichiers: File[]) => {
    const joints = await Promise.all(fichiers.map((f) => magasin.televerser("prive", `messages/${id}`, f)));
    await magasin.enregistrer("messages", { id: crypto.randomUUID(), client_id: id!, auteur: "entreprise", texte, fichiers: joints, lu_at: null, created_at: new Date().toISOString() });
    await relire("messages");
  };
  const [filtre, setFiltre] = useState("");
  return (
    <>
      <div className={client ? "max-lg:hidden" : ""}><Tete titre="Messages"><button className="btn btn-orange" onClick={() => setChoisir(true)}><Plus className="size-5" aria-hidden />Nouveau message</button></Tete></div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_1fr]">
        <div className={client ? "max-lg:hidden" : ""}>
          <div className="mb-3 flex"><Recherche valeur={rech} onValeur={setRech} placeholder="Nom du client" /></div>
          {liste.length ? (
            <ul className="carte divide-y divide-gris-200 overflow-hidden">
              {liste.map(({ c, l }) => { const n = nonLus(l).length; const d = l.at(-1)!; return (
                <li key={c!.id}><Lien href={`/pro/messages?client=${c!.id}`} aria-current={c!.id === id ? "true" : undefined} className="flex items-center gap-3 px-4 py-3.5 hover:bg-orange-50 aria-[current]:bg-orange-50">
                  <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><strong className="truncate">{nomClient(c)}</strong><span className="shrink-0 text-[15px] text-gris-600">{dateFr(d.created_at).slice(0, 5)}</span></span><span className={`block truncate ${n ? "font-semibold" : "text-gris-600"}`}>{d.auteur === "entreprise" && "Vous : "}{d.texte || "Pièce jointe"}</span></span>
                  {n > 0 && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-orange-600 text-sm font-semibold text-white">{n}<span className="sr-only"> non lus</span></span>}
                </Lien></li>); })}
            </ul>
          ) : <Vide titre={rech ? "Aucune conversation ne correspond" : "Pas encore de message"} texte={rech ? undefined : "Les messages envoyés par vos clients depuis leur espace arrivent ici."} />}
        </div>
        {client ? (
          <section className="carte min-w-0 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-gris-200 px-3 py-2.5 md:px-5">
              <Lien href="/pro/messages" className="grid size-11 place-items-center rounded-lg hover:bg-gris-100 lg:hidden" aria-label="Toutes les conversations"><ArrowLeft /></Lien>
              <h2 className="min-w-0 flex-1 truncate text-xl">{nomClient(client)}</h2>
              <Lien href={`/pro/clients/${client.id}`} className="btn btn-clair btn-petit">Fiche client</Lien>
            </div>
            {!compte && <p className="bg-orange-100 px-5 py-3 text-[15px]">Ce client n&apos;a pas encore de compte. Il verra vos messages quand il en créera un avec l&apos;adresse {client.email || "e-mail inscrite sur sa fiche (à compléter)"}.</p>}
            <Discussion key={client.id} className="h-[calc(100dvh-17rem)] min-h-96 lg:h-[calc(100dvh-15rem)]" messages={messages} moi="entreprise" vide={`Écrivez votre premier message à ${nomClient(client)}.`} onEnvoyer={envoyer} />
          </section>
        ) : <div className="carte hidden place-items-center p-10 text-center text-lg text-gris-600 lg:grid">Choisissez une conversation pour la lire.</div>}
      </div>
      {choisir && (
        <Fenetre titre="Écrire à un client" etroite onFermer={() => setChoisir(false)}>
          <div className="mb-3 flex"><Recherche valeur={filtre} onValeur={setFiltre} placeholder="Nom du client" /></div>
          <ul className="divide-y divide-gris-200">{db.clients.filter((c) => correspond(filtre, nomClient(c), c.nom, c.ville)).sort((a, b) => nomClient(a).localeCompare(nomClient(b), "fr")).slice(0, 30).map((c) => <li key={c.id}><button type="button" className="flex min-h-13 w-full items-center justify-between gap-3 text-left font-semibold hover:text-orange-700" onClick={() => { setChoisir(false); router.push(`/pro/messages?client=${c.id}`); }}>{nomClient(c)}<span className="font-normal text-gris-600">{db.comptes_clients.some((k) => k.client_id === c.id) ? "A un compte" : "Sans compte"}</span></button></li>)}</ul>
        </Fenetre>
      )}
    </>
  );
}
