import type { AnchorHTMLAttributes } from "react";
import { useRouter } from "./navigation";
export default function Link({ href, onClick, prefetch: _p, scroll: _s, replace, ...reste }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; scroll?: boolean; replace?: boolean }) {
  const r = useRouter();
  return <a href="#" {...reste} onClick={(e) => { onClick?.(e); if (e.defaultPrevented) return; e.preventDefault(); (replace ? r.replace : r.push)(href); }} />;
}
