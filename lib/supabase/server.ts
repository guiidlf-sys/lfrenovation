import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_CLE, SUPABASE_URL } from "../config";

/** Client agissant au nom de l'utilisateur connecté : les règles RLS s'appliquent. */
export async function clientServeur() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_CLE, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (liste) => {
        try {
          liste.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Depuis un composant serveur les cookies sont en lecture seule : proxy.ts s'en charge.
        }
      },
    },
  });
}

export async function utilisateur() {
  return (await (await clientServeur()).auth.getUser()).data.user;
}

/** Vérifie côté serveur que la session est valide et que le compte est administrateur. */
export async function adminConnecte() {
  const sb = await clientServeur();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: admin } = await sb.rpc("est_admin");
  return admin === true ? data.user : null;
}

/** Client connecté et sa fiche (ouverte au besoin). Null pour un visiteur ou pour le compte de l'entreprise. */
export async function clientConnecte() {
  const sb = await clientServeur();
  const { data } = await sb.auth.getUser();
  if (!data.user?.email) return null;
  const { data: client_id, error } = await sb.rpc("ouvrir_compte");
  if (error) throw error;
  return client_id ? { email: data.user.email, client_id: client_id as string } : null;
}

/** Client à pleins pouvoirs, réservé aux routes serveur du formulaire public. */
export function clientService() {
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!cle) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante");
  return createClient(SUPABASE_URL, cle, { auth: { persistSession: false, autoRefreshToken: false } });
}
