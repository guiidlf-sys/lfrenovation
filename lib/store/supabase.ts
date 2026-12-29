import type { EspaceClient, FichierJoint, NomTable, Tables } from "../types";
import { NOMS_TABLES } from "../types";
import { PARAMETRES_FACTURATION, PARAMETRES_SITE } from "../contenu-defaut";
import { nomFichierSur } from "../format";
import { clientNavigateur as sb } from "../supabase/client";
import type { Magasin, MagasinClient, Parametres } from "./types";

const PAGE = 1000;
function verifier<T>(r: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (r.error) {
    const m = r.error.message;
    if (/failed to fetch|networkerror|load failed/i.test(m)) throw new Error("Pas de connexion internet. Réessayez dans un instant.");
    if (r.error.code === "42501") throw new Error("Accès refusé. Reconnectez-vous.");
    if (r.error.code === "23505") throw new Error("Cette valeur existe déjà (numéro ou adresse en double).");
    throw new Error(m);
  }
  return r.data as NonNullable<T>;
}

/** Le site public est mis en cache : on le rafraîchit après une modification de son contenu. */
const TABLES_SITE = new Set<string>(["prestations", "realisations"]);
const rafraichirSite = () => fetch("/api/revalider", { method: "POST" }).catch(() => undefined);

export const magasinSupabase: Magasin = {
  demo: false,
  async session() {
    const { data } = await sb().auth.getUser();
    return data.user ? { email: data.user.email ?? "", nom: "" } : null;
  },
  async connexion(email, password) {
    const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
    if (error)
      throw new Error(
        error.code === "invalid_credentials" ? "Adresse e-mail ou mot de passe incorrect."
        : error.status === 429 ? "Trop d'essais. Patientez quelques minutes."
        : "Connexion impossible pour le moment.",
      );
    const { data } = await sb().rpc("est_admin");
    if (data !== true) {
      await sb().auth.signOut();
      throw new Error("Ce compte n'a pas accès à l'espace professionnel. Si vous êtes client, passez par « Mon compte ».");
    }
  },
  async deconnexion() {
    await sb().auth.signOut();
  },
  async changerMotDePasse(actuel, nouveau) {
    const { data } = await sb().auth.getUser();
    const { error } = await sb().auth.signInWithPassword({ email: data.user?.email ?? "", password: actuel });
    if (error) throw new Error("Le mot de passe actuel est incorrect.");
    const r = await sb().auth.updateUser({ password: nouveau });
    if (r.error) throw new Error("Mot de passe refusé : choisissez-en un plus long et différent de l'ancien.");
    await sb().auth.signOut({ scope: "others" });
  },

  async lister<T extends NomTable>(table: T) {
    const tout: Tables[T][] = [];
    for (let de = 0; ; de += PAGE) {
      const lot = verifier(await sb().from(table).select("*").order("id").range(de, de + PAGE - 1)) as Tables[T][];
      tout.push(...lot);
      if (lot.length < PAGE) return tout;
    }
  },
  async enregistrer<T extends NomTable>(table: T, ligne: Tables[T]) {
    // Mise à jour, puis création si la ligne n'existe pas encore (un « upsert » déclencherait
    // à tort les verrous de création sur une facture déjà émise).
    const maj = verifier(await sb().from(table).update(ligne as never).eq("id", ligne.id).select()) as Tables[T][];
    const r = maj[0] ?? (verifier(await sb().from(table).insert(ligne as never).select().single()) as Tables[T]);
    if (TABLES_SITE.has(table)) await rafraichirSite();
    return r;
  },
  async supprimer(table, id) {
    verifier(await sb().from(table).delete().eq("id", id).select());
    if (TABLES_SITE.has(table)) await rafraichirSite();
  },

  async parametres() {
    const lignes = verifier(await sb().from("parametres").select("*")) as { id: keyof Parametres; data: object }[];
    const lire = (id: keyof Parametres) => lignes.find((l) => l.id === id)?.data ?? {};
    const site = lire("site") as Partial<Parametres["site"]>;
    return {
      site: { ...PARAMETRES_SITE, ...site, legal: { ...PARAMETRES_SITE.legal, ...site.legal } },
      facturation: { ...PARAMETRES_FACTURATION, ...lire("facturation") },
    };
  },
  async enregistrerParametres(id, data) {
    verifier(await sb().from("parametres").upsert({ id, data, updated_at: new Date().toISOString() }).select());
    if (id === "site") await rafraichirSite();
  },

  async numeroDevis(jour) {
    return verifier(await sb().rpc("numero_devis", { jour })) as string;
  },
  async emettreFacture(facture) {
    return verifier(await sb().rpc("emettre_facture", { facture })) as Tables["factures"];
  },

  async televerser(seau, dossier, fichier) {
    const path = `${dossier}/${crypto.randomUUID()}-${nomFichierSur(fichier.name)}`;
    const { error } = await sb().storage.from(seau).upload(path, fichier, { contentType: fichier.type });
    if (error) throw new Error(`« ${fichier.name} » n'a pas pu être envoyé. Vérifiez le format et la taille (15 Mo maximum).`);
    const final = seau === "public" ? sb().storage.from(seau).getPublicUrl(path).data.publicUrl : path;
    return { path: final, nom: fichier.name, taille: fichier.size, mime: fichier.type } satisfies FichierJoint;
  },
  async adresse(seau, path) {
    if (seau === "public" || path.startsWith("/") || path.startsWith("http")) return path;
    const { data, error } = await sb().storage.from(seau).createSignedUrl(path, 3600);
    if (error) throw new Error("Fichier introuvable.");
    return data.signedUrl;
  },
  async effacerFichier(seau, path) {
    const cle = seau === "public" ? path.split("/object/public/public/")[1] : path;
    if (cle && !cle.startsWith("/")) await sb().storage.from(seau).remove([decodeURIComponent(cle)]);
  },
  async lireFichier(seau, path) {
    const r = await fetch(await magasinSupabase.adresse(seau, path));
    if (!r.ok) throw new Error("Fichier introuvable.");
    return r.blob();
  },

  async relierCompte(depuis, vers) {
    verifier(await sb().rpc("relier_compte", { depuis, vers }));
  },
  async envoyerDemande(demande, fichiers) {
    const poster = async (url: string, corps: unknown) => {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erreur ?? "L'envoi a échoué. Réessayez ou appelez-nous.");
      return j;
    };
    const dossier = crypto.randomUUID();
    if (fichiers.length) {
      const { envois } = await poster("/api/demandes/fichiers", {
        dossier,
        fichiers: fichiers.map((f) => ({ nom: f.name, type: f.type, taille: f.size })),
      });
      await Promise.all(
        fichiers.map(async (f, i) => {
          const { error } = await sb().storage.from("prive").uploadToSignedUrl(envois[i].path, envois[i].token, f, { contentType: f.type });
          if (error) throw new Error(`« ${f.name} » n'a pas pu être envoyé.`);
        }),
      );
    }
    await poster("/api/demandes", { ...demande, dossier: fichiers.length ? dossier : null });
  },
  ecouter(rappel) {
    const c = sb().channel("lf-sync");
    for (const table of [...NOMS_TABLES, "parametres"] as const)
      c.on("postgres_changes", { event: "*", schema: "public", table }, () => rappel(table));
    c.subscribe();
    return () => void sb().removeChannel(c);
  },
};

const erreurConnexion = (e: { code?: string; status?: number }) =>
  e.code === "invalid_credentials" ? "Adresse e-mail ou mot de passe incorrect."
  : e.code === "email_not_confirmed" ? "Confirmez d'abord votre adresse avec le lien reçu par e-mail."
  : e.status === 429 ? "Trop d'essais. Patientez quelques minutes."
  : "Connexion impossible pour le moment.";

export const espaceSupabase: MagasinClient = {
  async session() {
    const { data } = await sb().auth.getSession();
    return data.session?.user.email ?? null;
  },
  async inscrire({ email, motDePasse, ...data }) {
    const r = await sb().auth.signUp({
      email: email.trim(), password: motDePasse,
      options: { data, emailRedirectTo: `${location.origin}/auth/callback?suite=espace` },
    });
    if (r.error)
      throw new Error(
        r.error.code === "user_already_exists" ? "Un compte existe déjà avec cette adresse. Connectez-vous."
        : r.error.code === "weak_password" ? "Choisissez un mot de passe plus long, avec des lettres et des chiffres."
        : r.error.status === 429 ? "Trop d'essais. Patientez quelques minutes."
        : "Le compte n'a pas pu être créé. Réessayez ou appelez-nous.",
      );
    return r.data.session ? "ouvert" : "email";
  },
  async connecter(email, password) {
    const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(erreurConnexion(error));
    const { data } = await sb().rpc("est_admin");
    return data === true ? "pro" : "client";
  },
  async deconnecter() {
    await sb().auth.signOut();
  },
  async charger() {
    const { data } = await sb().auth.getSession();
    if (!data.session) return null;
    const e = verifier(await sb().rpc("mon_espace")) as EspaceClient | null;
    const reglages: Partial<EspaceClient["facturation"]> = e?.facturation ?? {};
    return e && { ...e, facturation: { ...PARAMETRES_FACTURATION, ...reglages, iban: reglages.iban ?? "", bic: reglages.bic ?? "" } };
  },
  async envoyerMessage(texte, fichiers) {
    const client = verifier(await sb().rpc("mon_client_id")) as string;
    const joints = await Promise.all(fichiers.map((f) => magasinSupabase.televerser("prive", `messages/${client}`, f)));
    verifier(await sb().rpc("envoyer_message", { texte, fichiers: joints }));
  },
  async marquerLus() {
    verifier(await sb().rpc("marquer_messages_lus"));
  },
  async demanderRdv(debut, fin, motif) {
    verifier(await sb().rpc("demander_rdv", { debut, fin, motif }));
  },
  async annulerRdv(rdv) {
    verifier(await sb().rpc("annuler_demande_rdv", { rdv }));
  },
  async terminerVisite() {
    verifier(await sb().rpc("terminer_visite"));
  },
  ecouter(rappel) {
    // Les messages arrivent tout de suite ; le reste est relu régulièrement tant que la page est visible.
    const c = sb().channel("lf-espace").on("postgres_changes", { event: "*", schema: "public", table: "messages" }, rappel);
    c.subscribe();
    const t = setInterval(() => document.hidden || rappel(), 20_000);
    const retour = () => document.hidden || rappel();
    document.addEventListener("visibilitychange", retour);
    return () => {
      void sb().removeChannel(c);
      clearInterval(t);
      document.removeEventListener("visibilitychange", retour);
    };
  },
};
