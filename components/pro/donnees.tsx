"use client";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { NOMS_TABLES, type Base, type NomTable, type Tables } from "@/lib/types";
import { magasin, type Parametres, type Session } from "@/lib/store";
import { Marque } from "@/components/ui/logo";
import { Fenetre } from "./ui";

type Question = { titre: string; texte?: string; oui?: string; danger?: boolean };
type Pro = {
  db: Base;
  parametres: Parametres;
  session: NonNullable<Session>;
  enregistrer<T extends NomTable>(t: T, x: Tables[T], message?: string): Promise<Tables[T] | null>;
  supprimer(t: NomTable, id: string, message?: string): Promise<boolean>;
  enregistrerParametres<K extends keyof Parametres>(k: K, v: Parametres[K]): Promise<boolean>;
  relire(...t: (NomTable | "parametres")[]): Promise<void>;
  /** Exécute une action et affiche l'erreur en clair si elle échoue. */
  essayer<R>(f: () => Promise<R>, message?: string): Promise<R | null>;
  dire(message: string, erreur?: boolean): void;
  demander(q: Question): Promise<boolean>;
  /** Signale une saisie non enregistrée : quitter la page demandera confirmation. */
  nonEnregistre: React.RefObject<boolean>;
  aller(url: string): Promise<void>;
};
const Contexte = createContext<Pro | null>(null);
export function usePro() {
  const c = useContext(Contexte);
  if (!c) throw new Error("usePro doit être utilisé dans l'espace pro");
  return c;
}

export function ProProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session>(null);
  const [db, setDb] = useState<Base | null>(null);
  const [parametres, setParametres] = useState<Parametres | null>(null);
  const [erreur, setErreur] = useState("");
  const [avis, setAvis] = useState<{ texte: string; erreur: boolean; n: number } | null>(null);
  const [question, setQuestion] = useState<(Question & { ok: (r: boolean) => void }) | null>(null);
  const nonEnregistre = useRef(false);
  const file = useRef(new Map<string, Promise<unknown>>());

  const dire = useCallback((texte: string, err = false) => setAvis({ texte, erreur: err, n: Date.now() }), []);
  useEffect(() => {
    if (!avis) return;
    const t = setTimeout(() => setAvis(null), avis.erreur ? 9000 : 4000);
    return () => clearTimeout(t);
  }, [avis]);

  const relire = useCallback(async (...noms: (NomTable | "parametres")[]) => {
    const tables = noms.filter((n): n is NomTable => n !== "parametres");
    const [lots, p] = await Promise.all([Promise.all(tables.map((t) => magasin.lister(t))), noms.includes("parametres") ? magasin.parametres() : null]);
    if (p) setParametres(p);
    if (tables.length) setDb((d) => ({ ...(d as Base), ...Object.fromEntries(tables.map((t, i) => [t, lots[i]])) }));
  }, []);

  const charger = useCallback(async () => {
    setErreur("");
    try {
      const s = await magasin.session();
      if (!s) return router.replace("/compte?mode=connexion");
      await relire(...NOMS_TABLES, "parametres");
      setSession(s);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Chargement impossible.");
    }
  }, [relire, router]);

  useEffect(() => {
    void charger();
    const attente = new Set<NomTable | "parametres">();
    let t: ReturnType<typeof setTimeout>;
    const arret = magasin.ecouter((n) => {
      attente.add(n);
      clearTimeout(t);
      t = setTimeout(() => { const l = [...attente]; attente.clear(); relire(...l).catch(() => undefined); }, 400);
    });
    // Au retour sur l'application (téléphone sorti de la poche), on relit tout.
    let dernier = Date.now();
    const retour = () => {
      if (document.hidden) dernier = Date.now();
      else if (Date.now() - dernier > 60_000) relire(...NOMS_TABLES, "parametres").catch(() => undefined);
    };
    const quitter = (e: BeforeUnloadEvent) => { if (nonEnregistre.current) e.preventDefault(); };
    document.addEventListener("visibilitychange", retour);
    addEventListener("beforeunload", quitter);
    return () => {
      arret();
      clearTimeout(t);
      document.removeEventListener("visibilitychange", retour);
      removeEventListener("beforeunload", quitter);
    };
  }, [charger, relire]);

  const outils = useMemo(() => {
    const essayer: Pro["essayer"] = async (f, message) => {
      try {
        const r = await f();
        if (message) dire(message);
        return r;
      } catch (e) {
        dire(e instanceof Error ? e.message : "L'opération a échoué.", true);
        return null;
      }
    };
    const demander: Pro["demander"] = (q) => new Promise((ok) => setQuestion({ ...q, ok }));
    return {
      essayer,
      dire,
      demander,
      relire,
      nonEnregistre,
      enregistrer: ((t, x, message) =>
        essayer(async () => {
          const poser = (r: { id: string }, ajouter: boolean) =>
            setDb((d) => {
              const liste = d![t] as { id: string }[];
              if (liste.some((y) => y.id === r.id)) return { ...d!, [t]: liste.map((y) => (y.id === r.id ? r : y)) };
              return ajouter ? { ...d!, [t]: [...liste, r] } : d;
            });
          // Affichage immédiat ; en cas de refus, la version enregistrée est relue.
          if (t !== "factures") poser(x, false);
          // Les enregistrements d'un même élément partent l'un après l'autre, et seule la dernière réponse s'affiche.
          const cle = `${t}:${x.id}`;
          const envoi = (file.current.get(cle) ?? Promise.resolve()).catch(() => undefined).then(() => magasin.enregistrer(t, x));
          file.current.set(cle, envoi);
          try {
            const r = await envoi;
            if (file.current.get(cle) === envoi) { file.current.delete(cle); poser(r, true); }
            return r;
          } catch (e) {
            await relire(t).catch(() => undefined);
            throw e;
          }
        }, message)) as Pro["enregistrer"],
      supprimer: (async (t, id, message) =>
        (await essayer(async () => {
          await magasin.supprimer(t, id);
          // Les liens vers l'élément supprimé sont retirés dans les autres rubriques.
          await relire(...(t === "clients" || t === "chantiers" || t === "devis" ? NOMS_TABLES : [t]));
          return true;
        }, message)) ?? false) as Pro["supprimer"],
      enregistrerParametres: (async (k, v) =>
        (await essayer(async () => {
          await magasin.enregistrerParametres(k, v);
          setParametres((p) => ({ ...p!, [k]: v }));
          return true;
        }, "Modifications enregistrées.")) ?? false) as Pro["enregistrerParametres"],
      aller: async (url: string) => {
        if (nonEnregistre.current && !(await demander({ titre: "Quitter sans enregistrer ?", texte: "Vos dernières modifications seront perdues.", oui: "Quitter sans enregistrer", danger: true }))) return;
        nonEnregistre.current = false;
        router.push(url);
      },
    };
  }, [dire, relire, router]);

  const valeur = useMemo(() => (db && parametres && session ? { db, parametres, session, ...outils } : null), [db, parametres, session, outils]);

  return (
    <>
      {valeur ? (
        <Contexte.Provider value={valeur}>{children}</Contexte.Provider>
      ) : (
        <div className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
          <Marque className={`h-12 ${erreur ? "" : "animate-pulse"}`} />
          {erreur ? (<><p role="alert" className="text-lg font-semibold">{erreur}</p><button className="btn btn-orange" onClick={() => void charger()}>Réessayer</button></>) : <p role="status">Chargement de vos données…</p>}
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(6rem+var(--badge,0px))] z-[80] flex justify-center lg:bottom-6">
        {avis && (
          <p key={avis.n} role={avis.erreur ? "alert" : "status"} className={`max-w-lg rounded-lg px-5 py-3.5 font-semibold text-white shadow-haut ${avis.erreur ? "bg-[#8f1623]" : "bg-nuit-900"}`}>{avis.texte}</p>
        )}
      </div>
      {question && (
        <Fenetre titre={question.titre} etroite onFermer={() => { question.ok(false); setQuestion(null); }}>
          {question.texte && <p className="text-lg text-gris-700">{question.texte}</p>}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button className="btn btn-clair" onClick={() => { question.ok(false); setQuestion(null); }}>Annuler</button>
            <button className={`btn ${question.danger ? "btn-rouge" : "btn-orange"}`} onClick={() => { question.ok(true); setQuestion(null); }}>{question.oui ?? "Confirmer"}</button>
          </div>
        </Fenetre>
      )}
    </>
  );
}
