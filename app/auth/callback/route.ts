import { NextResponse, type NextRequest } from "next/server";
import { MODE_DEMO } from "@/lib/config";
import { clientServeur } from "@/lib/supabase/server";

/** Retour des liens reçus par e-mail : confirmation d'un compte client ou mot de passe oublié. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const inscription = req.nextUrl.searchParams.get("suite") === "espace";
  if (!MODE_DEMO && code) {
    const { error } = await (await clientServeur()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(inscription ? "/espace" : "/connexion/nouveau-mot-de-passe", req.url));
  }
  // Lien d'inscription ouvert sur un autre appareil : l'adresse est confirmée, il reste à se connecter.
  return NextResponse.redirect(new URL(inscription ? "/compte?lien=confirme" : "/connexion?lien=expire", req.url));
}
