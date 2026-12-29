import "server-only";
import { createServerClient } from "@supabase/ssr";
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
