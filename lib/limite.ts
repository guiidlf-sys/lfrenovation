import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Vrai si cette adresse a dépassé le nombre d'envois autorisés sur une heure. */
export async function tropDEnvois(sb: SupabaseClient, req: Request, action: string, max: number) {
  const ip = (process.env.SUR_NETLIFY && req.headers.get("x-nf-client-connection-ip")) || (req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "inconnue");
  const empreinte = createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY}|${action}|${ip}`).digest("hex");
  const hier = new Date(Date.now() - 864e5).toISOString();
  await sb.from("envois_demandes").delete().lt("created_at", hier);
  const { error } = await sb.from("envois_demandes").insert({ empreinte });
  if (error) throw error;
  const { count } = await sb
    .from("envois_demandes")
    .select("*", { count: "exact", head: true })
    .eq("empreinte", empreinte)
    .gte("created_at", new Date(Date.now() - 36e5).toISOString());
  return (count ?? 0) > max;
}
