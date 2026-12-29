"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, Mail, MapPin, Menu, Phone, UserRound, X } from "lucide-react";
import { MODE_DEMO } from "@/lib/config";
import { telLien } from "@/lib/format";
import { LogoTexte, Marque } from "@/components/ui/logo";
import { useAdresse } from "@/components/ui/photo";
import { useSession } from "@/components/client/compte";
import { useContenu } from "./contenu";

const LIENS = [
  ["/", "Accueil"],
  ["/prestations", "Prestations"],
  ["/realisations", "Réalisations"],
  ["/a-propos", "L'entreprise"],
  ["/contact", "Contact"],
] as const;

export function Logo({ clair = false }: { clair?: boolean }) {
  const { parametres: p } = useContenu();
  const perso = useAdresse("public", p.logo);
  if (p.logo)
    return perso ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={perso} alt={p.nom} className={`h-11 w-auto max-w-44 object-contain ${clair ? "rounded bg-white p-1" : ""}`} />
    ) : <span className="h-11" />;
  return (
    <span className="flex items-center gap-2.5">
      <Marque clair={clair} className="h-10 w-auto" />
      <LogoTexte nom={p.nom} clair={clair} />
    </span>
  );
}

function Entete() {
  const { parametres: p } = useContenu();
  const chemin = usePathname();
  const [menu, setMenu] = useState(false);
  const compte = useSession() ? (["/espace", "Mon espace"] as const) : (["/compte", "Mon compte"] as const);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    const f = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    addEventListener("keydown", f);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", f);
    };
  }, [menu]);
  const actif = (h: string) => (h === "/" ? chemin === "/" : chemin.startsWith(h));
  return (
    <header className="sticky top-0 z-40 border-b border-gris-200 bg-white/95 backdrop-blur">
      <div className="cadre flex h-[4.5rem] items-center gap-6">
        <Link href="/" aria-label={`${p.nom}, retour à l'accueil`} className="mr-auto">
          <Logo />
        </Link>
        <nav aria-label="Menu principal" className="hidden items-center gap-1 lg:flex">
          {LIENS.slice(1).map(([h, t]) => (
            <Link key={h} href={h} aria-current={actif(h) ? "page" : undefined}
              className="relative px-3 py-3 font-medium text-gris-700 transition after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-orange-500 after:transition after:duration-300 hover:text-nuit-900 hover:after:scale-x-100 aria-[current]:text-nuit-900 aria-[current]:after:scale-x-100">
              {t}
            </Link>
          ))}
        </nav>
        <Link href="/pro" className="hidden min-h-11 items-center gap-2 px-1 text-[15px] font-medium text-gris-600 hover:text-nuit-900 xl:inline-flex">
          <Lock className="size-4" aria-hidden /> Espace pro
        </Link>
        <Link href={compte[0]} className="btn btn-clair btn-petit max-sm:hidden"><UserRound className="size-5" aria-hidden />{compte[1]}</Link>
        <Link href={compte[0]} className="-mr-4 grid size-12 place-items-center rounded-lg hover:bg-gris-100 sm:hidden" aria-label={compte[1]}><UserRound /></Link>
        <Link href="/contact" className="btn btn-orange btn-petit hidden md:inline-flex">Demander un devis</Link>
        <button type="button" onClick={() => setMenu(true)} className="-mr-2 grid size-12 place-items-center rounded-lg hover:bg-gris-100 lg:hidden" aria-label="Ouvrir le menu" aria-expanded={menu}>
          <Menu />
        </button>
      </div>
      {menu && (
        <div className="fixed inset-0 z-50 h-dvh overflow-y-auto bg-nuit-900 text-white lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="cadre flex h-[4.5rem] items-center justify-between">
            <Logo clair />
            <button type="button" autoFocus onClick={() => setMenu(false)} className="-mr-2 grid size-12 place-items-center rounded-lg hover:bg-white/10" aria-label="Fermer le menu"><X /></button>
          </div>
          <nav className="cadre pt-4" aria-label="Menu principal">
            {LIENS.map(([h, t]) => (
              <Link key={h} href={h} onClick={() => setMenu(false)} className="titre block border-b border-white/15 py-4 text-2xl">{t}</Link>
            ))}
            <div className="grid gap-3 py-8">
              <Link href="/contact" onClick={() => setMenu(false)} className="btn btn-orange">Demander un devis</Link>
              <Link href={compte[0]} onClick={() => setMenu(false)} className="btn btn-verre"><UserRound className="size-5" aria-hidden />{compte[1]}</Link>
              <a href={telLien(p.telephone)} className="btn btn-verre"><Phone className="size-5" aria-hidden />{p.telephone}</a>
              <Link href="/pro" onClick={() => setMenu(false)} className="btn text-nuit-300 hover:text-white"><Lock className="size-4" aria-hidden />Espace pro</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Pied() {
  const { parametres: p, prestations } = useContenu();
  return (
    <footer className="bg-nuit-950 text-nuit-300">
      <div className="cadre grid grid-cols-1 gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_1.6fr_1fr_1fr]">
        <div>
          <Logo clair />
          <p className="mt-4 max-w-xs">{p.slogan}. Interventions dans toute l&apos;Île-de-France.</p>
        </div>
        <nav aria-label="Prestations">
          <p className="titre mb-3 text-white">Prestations</p>
          <ul className="gap-x-6 sm:columns-2">
            {prestations.map((x) => (
              <li key={x.id} className="break-inside-avoid py-1"><Link href={`/prestations/${x.slug}`} className="hover:text-white hover:underline">{x.titre}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Entreprise">
          <p className="titre mb-3 text-white">{p.nom}</p>
          <ul>
            {[["/realisations", "Réalisations"], ["/a-propos", "L'entreprise"], ["/contact", "Demander un devis"], ["/compte", "Mon compte client"], ["/pro", "Espace pro"]].map(([h, t]) => (
              <li key={h} className="py-1"><Link href={h} className="hover:text-white hover:underline">{t}</Link></li>
            ))}
          </ul>
        </nav>
        <address className="not-italic">
          <p className="titre mb-3 text-white">Contact</p>
          <a className="flex items-center gap-2 py-1.5 hover:text-white" href={telLien(p.telephone)}><Phone className="size-4" aria-hidden />{p.telephone}</a>
          <a className="flex items-center gap-2 py-1.5 break-all hover:text-white" href={`mailto:${p.email}`}><Mail className="size-4 shrink-0" aria-hidden />{p.email}</a>
          <p className="flex items-start gap-2 py-1.5"><MapPin className="mt-1 size-4 shrink-0" aria-hidden /><span>{p.adresse && <>{p.adresse}<br /></>}{p.code_postal} {p.ville}</span></p>
        </address>
      </div>
      <div className="border-t border-white/10">
        <div className="cadre flex flex-wrap gap-x-6 gap-y-2 py-6 text-[15px]">
          <span className="mr-auto">© {new Date().getFullYear()} {p.nom}</span>
          <Link href="/mentions-legales" className="hover:text-white hover:underline">Mentions légales</Link>
          <Link href="/confidentialite" className="hover:text-white hover:underline">Confidentialité</Link>
          <Link href="/credits-photos" className="hover:text-white hover:underline">Crédits photos</Link>
        </div>
      </div>
    </footer>
  );
}

export function CadreSite({ children }: { children: React.ReactNode }) {
  const { parametres: p } = useContenu();
  // L'espace client a sa propre barre de navigation en bas de l'écran.
  const application = usePathname().startsWith("/espace");
  return (
    <>
      <a href="#contenu" className="btn btn-nuit fixed left-3 top-3 z-50 -translate-y-24 focus:translate-y-0">Aller au contenu</a>
      {MODE_DEMO && (
        <p className="bg-nuit-900 px-4 py-2 text-center text-sm text-white">
          Version de démonstration : les coordonnées sont provisoires et les photos sont des illustrations.
        </p>
      )}
      <Entete />
      <main id="contenu">{children}</main>
      {!application && <Pied />}
      {/* Sur téléphone, les deux actions utiles restent sous le pouce. */}
      {!application && <div className="sticky bottom-0 z-30 grid grid-cols-[auto_1fr] gap-2 border-t border-gris-200 bg-white/95 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom),var(--badge,0px))] backdrop-blur md:hidden">
        <a href={telLien(p.telephone)} className="btn btn-clair btn-petit" aria-label={`Appeler le ${p.telephone}`}><Phone className="size-5" aria-hidden />Appeler</a>
        <Link href="/contact" className="btn btn-orange btn-petit">Demander un devis</Link>
      </div>}
    </>
  );
}
