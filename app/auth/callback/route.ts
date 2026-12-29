import { NextResponse, type NextRequest } from "next/server";
import { MODE_DEMO } from "@/lib/config";
import { clientServeur } from "@/lib/supabase/server";

/** Retour des liens reçus par e-mail : confirmation d'un compte client ou mot de passe oublié. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const inscription = req.nextUrl.searchParams.get("suite") === "espace";
  // Nos modèles d'e-mails envoient `token_hash` : le lien marche alors sur n'importe quel appareil.
  // `code`, le format d'origine de Supabase, ne marche que dans le navigateur qui a fait la demande.
  const jeton = req.nextUrl.searchParams.get("token_hash");
  if (!MODE_DEMO && (jeton || code)) {
    const { auth } = await clientServeur();
    const { error } = jeton ? await auth.verifyOtp({ token_hash: jeton, type: inscription ? "email" : "recovery" }) : await auth.exchangeCodeForSession(code!);
    if (!error) return NextResponse.redirect(new URL(inscription ? "/espace" : "/connexion/nouveau-mot-de-passe", req.url));
  }
  // Lien d'inscription ouvert sur un autre appareil : l'adresse est confirmée, il reste à se connecter.
  return NextResponse.redirect(new URL(inscription ? "/compte?lien=confirme" : "/connexion?lien=expire", req.url));
}
