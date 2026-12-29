import { revalidatePath } from "next/cache";
import { MODE_DEMO } from "@/lib/config";
import { adminConnecte } from "@/lib/supabase/server";

/** Rafraîchit le site public après une modification depuis l'espace pro. */
export async function POST() {
  if (MODE_DEMO) return Response.json({ ok: true });
  if (!(await adminConnecte())) return Response.json({ erreur: "Accès refusé" }, { status: 403 });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
