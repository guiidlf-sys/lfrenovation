import { MODE_DEMO } from "@/lib/config";
import { schemaFichiers } from "@/lib/demande-schema";
import { nomFichierSur } from "@/lib/format";
import { tropDEnvois } from "@/lib/limite";
import { clientConnecte, clientService } from "@/lib/supabase/server";

const erreur = (message: string, status: number) => Response.json({ erreur: message }, { status });

/** Délivre des autorisations d'envoi à usage unique : les fichiers vont directement au stockage privé. */
export async function POST(req: Request) {
  if (MODE_DEMO) return erreur("Le site est en démonstration.", 503);
  const r = schemaFichiers.safeParse(await req.json().catch(() => null));
  if (!r.success) return erreur(r.error.issues[0]?.message ?? "Fichiers refusés.", 400);
  if (!(await clientConnecte())) return erreur("Connectez-vous à votre compte client pour joindre des fichiers.", 401);
  try {
    const sb = clientService();
    if (await tropDEnvois(sb, req, "fichiers", 10)) return erreur("Trop d'envois. Réessayez dans une heure.", 429);
    const envois = await Promise.all(
      r.data.fichiers.map(async (f, i) => {
        const { data, error } = await sb.storage
          .from("prive")
          .createSignedUploadUrl(`demandes/${r.data.dossier}/${i + 1}-${nomFichierSur(f.nom)}`);
        if (error) throw error;
        return { path: data.path, token: data.token };
      }),
    );
    return Response.json({ envois });
  } catch (e) {
    console.error("Autorisation d'envoi refusée", e);
    return erreur("Les fichiers n'ont pas pu être envoyés.", 500);
  }
}
