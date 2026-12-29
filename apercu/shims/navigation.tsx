/** Remplace next/navigation dans l'aperçu : la page courante est gardée en mémoire et dans l'historique. */
import { useMemo, useSyncExternalStore } from "react";

let url = (history.state as { lf?: string } | null)?.lf ?? "/";
const abonnes = new Set<() => void>();
const poser = (u: string, haut: boolean) => {
  const [chemin, ancre] = u.split("#");
  url = chemin || url;
  abonnes.forEach((f) => f());
  if (haut) requestAnimationFrame(() => (ancre ? document.getElementById(ancre)?.scrollIntoView() : scrollTo({ top: 0, behavior: "instant" })));
};
addEventListener("popstate", (e) => poser((e.state as { lf?: string } | null)?.lf ?? "/", false));
const historique = (m: "pushState" | "replaceState", u: string) => { try { history[m]({ lf: u.split("#")[0] || url }, ""); } catch { /* historique indisponible */ } };
const router = {
  push(u: string) { historique("pushState", u); poser(u, true); },
  replace(u: string) { historique("replaceState", u); poser(u, u.split("?")[0] !== url.split("?")[0]); },
  back() { history.back(); },
  refresh() {},
  prefetch() {},
};
export const useRouter = () => router;
export const useUrl = () => useSyncExternalStore((f) => (abonnes.add(f), () => void abonnes.delete(f)), () => url);
export const usePathname = () => useUrl().split("?")[0];
export function useSearchParams() {
  const q = useUrl().split("?")[1] ?? "";
  return useMemo(() => new URLSearchParams(q), [q]);
}
export function useParams<T>() {
  const p = usePathname().split("/");
  return { id: p[3], slug: p[2] } as T;
}
