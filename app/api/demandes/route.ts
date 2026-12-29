import { MODE_DEMO, NB_MAX_FICHIERS_DEMANDE } from "@/lib/config";
import { schemaDemande } from "@/lib/demande-schema";
import { decouperAdresse } from "@/lib/format";
import { tropDEnvois } from "@/lib/limite";
import { clientConnecte, clientService } from "@/lib/supabase/server";
import { z } from "zod";

const erreur = (message: string, status: number) => Response.json({ erreur: message }, { status });

export async function POST(req: Request) {
  if (MODE_DEMO) return erreur("Le site est en démonstration : la base de données n'est pas encore reliée.", 503);
  const corps = await req.json().catch(() => null);
  const r = schemaDemande.extend({ dossier: z.uuid().nullable().default(null) }).safeParse(corps);
  if (!r.success) return erreur(r.error.issues[0]?.message ?? "Formulaire incomplet.", 400);
  const { site_web, dossier, ...demande } = r.data;
  // Champ piège rempli : c'est un robot. On répond « ok » sans rien enregistrer.
  if (site_web) return Response.json({ ok: true });
  const moi = await clientConnecte();
  if (!moi) return erreur("Connectez-vous à votre compte client pour envoyer une demande.", 401);
  try {
    const sb = clientService();
    if (await tropDEnvois(sb, req, "demande", 5)) return erreur("Trop d'envois. Réessayez dans une heure ou appelez-nous.", 429);
    let fichiers: object[] = [];
    if (dossier) {
      // On relit le contenu réel du dossier plutôt que de croire le navigateur.
      const { data } = await sb.storage.from("prive").list(`demandes/${dossier}`, { limit: NB_MAX_FICHIERS_DEMANDE });
      fichiers = (data ?? []).map((f) => ({
        path: `demandes/${dossier}/${f.name}`,
        nom: f.name.replace(/^\d+-/, ""),
        taille: f.metadata?.size ?? 0,
        mime: f.metadata?.mimetype ?? "",
      }));
    }
    const { error } = await sb.from("demandes").insert({ ...demande, email: moi.email, client_id: moi.client_id, fichiers });
    if (error) throw error;
    // La fiche client se complète avec la première demande, sans jamais écraser ce qui existe.
    const { data: fiche } = await sb.from("clients").select("telephone, adresse, ville").eq("id", moi.client_id).single();
    if (fiche) {
      const plus = { ...(!fiche.telephone && { telephone: demande.telephone }), ...(!fiche.adresse && !fiche.ville && decouperAdresse(demande.adresse)) };
      if (Object.keys(plus).length) await sb.from("clients").update(plus).eq("id", moi.client_id);
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("Demande de devis non enregistrée", e);
    return erreur("L'envoi a échoué. Réessayez ou appelez-nous.", 500);
  }
}
