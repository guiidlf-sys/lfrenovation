"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, FileText, FolderOpen, HardHat, Inbox, LayoutDashboard, LogOut, Menu, MessageCircle, Plus, Receipt, Settings, Smartphone, Users, type LucideIcon } from "lucide-react";
import { MODE_DEMO } from "@/lib/config";
import { magasin } from "@/lib/store";
import { LogoComplet } from "@/components/ui/logo";
import { useAdresse } from "@/components/ui/photo";
import { ProProvider, usePro } from "./donnees";
import { Fenetre, Lien } from "./ui";

const MENU: [string, string, LucideIcon][] = [
  ["/pro", "Tableau de bord", LayoutDashboard],
  ["/pro/devis", "Devis", FileText],
  ["/pro/factures", "Factures", Receipt],
  ["/pro/clients", "Clients", Users],
  ["/pro/chantiers", "Chantiers", HardHat],
  ["/pro/calendrier", "Calendrier", CalendarDays],
  ["/pro/demandes", "Demandes reçues", Inbox],
  ["/pro/messages", "Messages", MessageCircle],
  ["/pro/documents", "Documents", FolderOpen],
  ["/pro/parametres", "Paramètres", Settings],
];
const RAPIDE: [string, string, LucideIcon][] = [
  ["/pro/devis/nouveau", "Nouveau devis", FileText],
  ["/pro/devis/nouveau?feuille=1", "Devis vierge à remplir", FileText],
  ["/pro/devis/nouveau?importer=1", "Ajouter un devis existant (PDF ou photo)", FolderOpen],
  ["/pro/factures/nouveau", "Nouvelle facture", Receipt],
  ["/pro/clients?nouveau=1", "Nouveau client", Users],
  ["/pro/chantiers?nouveau=1", "Nouveau chantier", HardHat],
  ["/pro/calendrier?nouveau=1", "Nouveau rendez-vous", CalendarDays],
];

type Installer = Event & { prompt(): Promise<void> };
/** Bouton « installer l'application », ou mode d'emploi sur iPhone. */
export function BoutonInstaller({ className }: { className: string }) {
  const [evt, setEvt] = useState<Installer | null>(null);
  const [aide, setAide] = useState(false);
  const [installee, setInstallee] = useState(true);
  useEffect(() => {
    setInstallee(matchMedia("(display-mode: standalone)").matches);
    const f = (e: Event) => { e.preventDefault(); setEvt(e as Installer); };
    addEventListener("beforeinstallprompt", f);
    return () => removeEventListener("beforeinstallprompt", f);
  }, []);
  if (installee) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => (evt ? void evt.prompt() : setAide(true))}><Smartphone className="size-5 shrink-0" aria-hidden />Installer sur l&apos;écran d&apos;accueil</button>
      {aide && (
        <Fenetre titre="Installer l'application" etroite onFermer={() => setAide(false)}>
          <dl className="space-y-4 text-lg text-nuit-900">
            <div><dt className="font-bold">Sur iPhone ou iPad (Safari)</dt><dd className="text-gris-700">Touchez le bouton Partager, puis « Sur l&apos;écran d&apos;accueil ».</dd></div>
            <div><dt className="font-bold">Sur Android (Chrome)</dt><dd className="text-gris-700">Touchez les trois points en haut à droite, puis « Installer l&apos;application ».</dd></div>
            <div><dt className="font-bold">Sur ordinateur</dt><dd className="text-gris-700">Cliquez sur l&apos;icône d&apos;installation à droite de la barre d&apos;adresse.</dd></div>
          </dl>
        </Fenetre>
      )}
    </>
  );
}

function Coque({ children }: { children: React.ReactNode }) {
  const chemin = usePathname();
  const router = useRouter();
  const { db, parametres, session, demander, nonEnregistre } = usePro();
  const [menu, setMenu] = useState(false);
  const [creer, setCreer] = useState(false);
  const logo = useAdresse("public", parametres.site.logo);
  const nouvelles = db.demandes.filter((d) => d.statut === "nouvelle").length;
  const nonLus = db.messages.filter((m) => m.auteur === "client" && !m.lu_at).length;
  const pastille = (h: string) => (h === "/pro/demandes" ? nouvelles : h === "/pro/messages" ? nonLus : 0);
  const actif = (h: string) => (h === "/pro" ? chemin === "/pro" : chemin.startsWith(h));
  const sortir = async () => {
    if (!(await demander({ titre: "Se déconnecter ?", texte: nonEnregistre.current ? "Vos modifications non enregistrées seront perdues." : undefined, oui: "Se déconnecter" }))) return;
    nonEnregistre.current = false;
    await magasin.deconnexion();
    router.replace("/compte?mode=connexion");
  };
  const liens = (surMobile = false) => (
    <>
      {MENU.map(([h, t, I]) => (
        <Lien key={h} href={h} onClick={() => setMenu(false)} aria-current={actif(h) ? "page" : undefined}
          className={`flex min-h-12 items-center gap-3 rounded-lg px-3.5 font-semibold transition ${surMobile ? "text-lg text-nuit-900 hover:bg-gris-100 aria-[current]:bg-orange-50 aria-[current]:text-orange-700" : "text-nuit-300 hover:bg-white/8 hover:text-white aria-[current]:bg-orange-600 aria-[current]:text-white"}`}>
          <I className="size-5 shrink-0" aria-hidden />{t}
          {pastille(h) > 0 && <span className="chiffres ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-orange-100 px-1.5 text-sm text-orange-700">{pastille(h)}<span className="sr-only"> à lire</span></span>}
        </Lien>
      ))}
      <button type="button" onClick={() => { setMenu(false); void sortir(); }} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3.5 font-semibold transition ${surMobile ? "text-lg hover:bg-gris-100" : "text-nuit-300 hover:bg-white/8 hover:text-white"}`}><LogOut className="size-5" aria-hidden />Déconnexion</button>
    </>
  );
  const bas = "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold text-gris-600 aria-[current]:text-orange-700";
  return (
    <div className="min-h-dvh bg-gris-50 lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-nuit-900 p-4 lg:flex">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2 pt-2" aria-label="Voir le site public">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt="" className="h-11 rounded bg-white object-contain p-1" /> : <LogoComplet clair nom={parametres.site.nom} />}
        </Link>
        <button type="button" onClick={() => setCreer(true)} className="btn mb-5 bg-white text-nuit-900 hover:bg-orange-100"><Plus className="size-5" aria-hidden />Créer</button>
        <nav className="grid gap-1" aria-label="Espace professionnel">{liens()}</nav>
        <div className="mt-auto pt-6 text-[15px] text-nuit-300">
          <BoutonInstaller className="mb-2 flex min-h-11 items-center gap-3 px-3.5 text-left font-semibold hover:text-white" />
          <p className="truncate px-3.5">{session.email}</p>
        </div>
      </aside>
      <div className="min-w-0">
        {MODE_DEMO && <p className="bg-orange-100 px-4 py-2 text-center text-[15px] text-nuit-900"><strong>Démonstration.</strong> Clients, devis et montants sont fictifs et restent dans ce navigateur.</p>}
        <main className="mx-auto max-w-7xl px-4 pt-5 pb-32 md:px-8 md:pt-8 lg:pb-12">{children}</main>
      </div>
      <nav aria-label="Raccourcis" className="barre-basse fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gris-200 bg-white px-1 pb-[max(env(safe-area-inset-bottom),var(--badge,0px))] lg:hidden">
        <Lien href="/pro" aria-current={actif("/pro") ? "page" : undefined} className={bas}><LayoutDashboard aria-hidden />Accueil</Lien>
        <Lien href="/pro/devis" aria-current={actif("/pro/devis") ? "page" : undefined} className={bas}><FileText aria-hidden />Devis</Lien>
        <button type="button" onClick={() => setCreer(true)} className={bas}><span className="-mt-6 grid size-14 place-items-center rounded-2xl bg-orange-600 text-white shadow-doux"><Plus className="size-7" aria-hidden /></span>Créer</button>
        <Lien href="/pro/calendrier" aria-current={actif("/pro/calendrier") ? "page" : undefined} className={bas}><CalendarDays aria-hidden />Calendrier</Lien>
        <button type="button" onClick={() => setMenu(true)} className={`${bas} relative`}><Menu aria-hidden />Menu{nouvelles + nonLus > 0 && <span className="absolute top-1.5 right-4 size-3 rounded-full border-2 border-white bg-orange-600" />}</button>
      </nav>
      {menu && <Fenetre titre="Menu" etroite onFermer={() => setMenu(false)}><nav className="-mx-2 grid gap-1">{liens(true)}<Link href="/" className="flex min-h-12 items-center px-3.5 text-lg font-semibold underline">Voir le site public</Link><BoutonInstaller className="flex min-h-12 items-center gap-3 px-3.5 text-lg font-semibold" /></nav></Fenetre>}
      {creer && (
        <Fenetre titre="Que voulez-vous créer ?" etroite onFermer={() => setCreer(false)}>
          <div className="grid gap-2">
            {RAPIDE.map(([h, t, I]) => <Lien key={h} href={h} onClick={() => setCreer(false)} className="flex min-h-14 items-center gap-4 rounded-lg border border-gris-200 px-4 text-lg font-semibold hover:border-nuit-900 hover:bg-gris-50"><I className="size-6 shrink-0 text-orange-600" aria-hidden />{t}</Lien>)}
          </div>
        </Fenetre>
      )}
    </div>
  );
}
export function CadrePro({ children }: { children: React.ReactNode }) {
  return <ProProvider><Coque>{children}</Coque></ProProvider>;
}
