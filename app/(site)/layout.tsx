import { CadreSite } from "@/components/site/cadre";
import { ContenuProvider } from "@/components/site/contenu";
import { URL_SITE } from "@/lib/config";
import { contenuSite } from "@/lib/contenu-serveur";
import { EMAIL_PROVISOIRE, TELEPHONE_PROVISOIRE } from "@/lib/contenu-defaut";

export const revalidate = 3600;

export default async function LayoutSite({ children }: { children: React.ReactNode }) {
  const contenu = await contenuSite();
  const p = contenu.parametres;
  // Fiche entreprise lue par Google. Les coordonnées provisoires n'y figurent pas.
  const fiche = {
    "@context": "https://schema.org",
    "@type": "GeneralContractor",
    name: p.nom,
    url: URL_SITE,
    image: `${URL_SITE}/partage.jpg`,
    description: p.presentation,
    ...(p.telephone !== TELEPHONE_PROVISOIRE && { telephone: p.telephone }),
    ...(p.email !== EMAIL_PROVISOIRE && { email: p.email }),
    address: { "@type": "PostalAddress", ...(p.adresse && { streetAddress: p.adresse }), postalCode: p.code_postal, addressLocality: p.ville, addressRegion: "Seine-et-Marne", addressCountry: "FR" },
    geo: { "@type": "GeoCoordinates", latitude: 48.8789, longitude: 2.5907 },
    areaServed: ["Chelles", "Seine-et-Marne", "Île-de-France"].map((name) => ({ "@type": "AdministrativeArea", name })),
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Prestations", itemListElement: contenu.prestations.map((x) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: x.titre, url: `${URL_SITE}/prestations/${x.slug}` } })) },
  };
  return (
    <ContenuProvider initial={contenu}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(fiche).replace(/</g, "\\u003c") }} />
      <CadreSite>{children}</CadreSite>
    </ContenuProvider>
  );
}
