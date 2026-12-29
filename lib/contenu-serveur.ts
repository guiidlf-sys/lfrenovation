import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { MODE_DEMO, SUPABASE_CLE, SUPABASE_URL } from "./config";
import { CONTENU_DEFAUT, PARAMETRES_SITE } from "./contenu-defaut";
import type { ContenuSite } from "./types";

/** Contenu public du site, lu avec la clé anonyme (donc soumis aux règles RLS). */
export const contenuSite = cache(async (): Promise<ContenuSite> => {
  if (MODE_DEMO) return CONTENU_DEFAUT;
  const sb = createClient(SUPABASE_URL, SUPABASE_CLE, { auth: { persistSession: false } });
  const [p, pr, re] = await Promise.all([
    sb.from("parametres").select("data").eq("id", "site").maybeSingle(),
    sb.from("prestations").select("*").eq("actif", true).order("ordre"),
    sb.from("realisations").select("*").eq("publie", true).order("ordre"),
  ]);
  const err = p.error ?? pr.error ?? re.error;
  if (err) throw new Error(`Contenu du site illisible : ${err.message}`);
  const site = p.data?.data ?? {};
  return {
    parametres: { ...PARAMETRES_SITE, ...site, legal: { ...PARAMETRES_SITE.legal, ...site.legal } },
    prestations: pr.data ?? [],
    realisations: re.data ?? [],
  };
});
