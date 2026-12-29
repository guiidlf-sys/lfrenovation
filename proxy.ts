import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { MODE_DEMO, SUPABASE_CLE, SUPABASE_URL } from "@/lib/config";

/** Renouvelle la session et renvoie les visiteurs non connectés vers la page de connexion. */
export async function proxy(req: NextRequest) {
  if (MODE_DEMO) return NextResponse.next();
  let reponse = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE_URL, SUPABASE_CLE, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (liste) => {
        liste.forEach(({ name, value }) => req.cookies.set(name, value));
        reponse = NextResponse.next({ request: req });
        liste.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  const { pathname } = req.nextUrl;
  if (!data.user && pathname.startsWith("/pro")) return NextResponse.redirect(new URL("/compte?mode=connexion", req.url));
  if (!data.user && pathname.startsWith("/espace")) return NextResponse.redirect(new URL("/compte?mode=connexion", req.url));
  return reponse;
}
export const config = { matcher: ["/pro/:path*", "/connexion/:path*", "/espace/:path*", "/compte/:path*"] };
