/** Aperçu autonome : les mêmes composants que le site Next.js, sans serveur, avec les données fictives. */
import { createRoot } from "react-dom/client";
import "./style.css";
import { CONTENU_DEFAUT } from "@/lib/contenu-defaut";
import { CadreSite } from "@/components/site/cadre";
import { ContenuProvider } from "@/components/site/contenu";
import { PageAccueil } from "@/components/site/accueil";
import { PageAPropos, PageConfidentialite, PageContact, PageCredits, PageMentions, PagePrestation, PagePrestations, PageRealisations } from "@/components/site/pages";
import { PageCompte } from "@/components/client/compte";
import { PageEspace } from "@/components/client/espace";
import { CadrePro } from "@/components/pro/cadre";
import { Calendrier } from "@/components/pro/calendrier";
import { FicheChantier, ListeChantiers } from "@/components/pro/chantiers";
import { FicheClient, ListeClients } from "@/components/pro/clients";
import { PageConnexion } from "@/components/pro/connexion";
import { DemandesRecues } from "@/components/pro/demandes";
import { ListeDevis, PageDevis } from "@/components/pro/devis";
import { PageDocuments } from "@/components/pro/documents";
import { ListeFactures, PageFacture } from "@/components/pro/factures";
import { PageMessages } from "@/components/pro/messages";
import { PageParametres } from "@/components/pro/parametres";
import { TableauDeBord } from "@/components/pro/tableau";
import Introuvable from "@/app/not-found";
import { usePathname } from "./shims/navigation";

type Telechargements = { save(f: { filename: string; data: Blob }): Promise<unknown> };
type Hote = { claude?: { use?: (n: string) => Promise<Telechargements | null> }; __lfTelecharger?: (b: Blob, nom: string) => Promise<void> };
const hote = globalThis as unknown as Hote;
if (hote.claude?.use)
  hote.__lfTelecharger = async (data, filename) => {
    const d = await hote.claude!.use!("downloads");
    if (!d) throw new Error("Le téléchargement n'est pas disponible dans cet aperçu.");
    await d.save({ filename, data });
  };

const SITE: Record<string, React.ReactNode> = {
  "/": <PageAccueil />, "/prestations": <PagePrestations />, "/realisations": <PageRealisations />, "/a-propos": <PageAPropos />, "/contact": <PageContact />,
  "/mentions-legales": <PageMentions />, "/confidentialite": <PageConfidentialite />, "/credits-photos": <PageCredits />, "/compte": <PageCompte />, "/espace": <PageEspace />,
};
const PRO: Record<string, [React.ReactNode, React.ReactNode?]> = {
  "": [<TableauDeBord key="t" />], devis: [<ListeDevis key="l" />, <PageDevis key="f" />], factures: [<ListeFactures key="l" />, <PageFacture key="f" />], clients: [<ListeClients key="l" />, <FicheClient key="f" />],
  chantiers: [<ListeChantiers key="l" />, <FicheChantier key="f" />], calendrier: [<Calendrier key="c" />], messages: [<PageMessages key="m" />], demandes: [<DemandesRecues key="d" />], documents: [<PageDocuments key="d" />], parametres: [<PageParametres key="p" />],
};

function App() {
  const chemin = usePathname();
  const [, racine, rubrique = "", id] = chemin.split("/");
  if (chemin === "/connexion") return <PageConnexion />;
  if (racine === "pro") {
    const p = PRO[rubrique]?.[id ? 1 : 0];
    return p ? <CadrePro><div key={chemin}>{p}</div></CadrePro> : <Introuvable />;
  }
  const secours = CONTENU_DEFAUT.prestations.find((p) => p.slug === rubrique);
  const page = racine === "prestations" && secours ? <PagePrestation key={chemin} slug={rubrique} secours={secours} /> : SITE[chemin];
  return page ? <ContenuProvider initial={CONTENU_DEFAUT}><CadreSite>{page}</CadreSite></ContenuProvider> : <Introuvable />;
}
createRoot(document.getElementById("app")!).render(<App />);
