import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PagePrestation } from "@/components/site/pages";
import { contenuSite } from "@/lib/contenu-serveur";

type Props = { params: Promise<{ slug: string }> };
const trouver = async (slug: string) => (await contenuSite()).prestations.find((p) => p.slug === slug);

export async function generateStaticParams() {
  return (await contenuSite()).prestations.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await trouver(slug);
  if (!p) return {};
  return { title: `${p.titre} à Chelles (77)`, description: `${p.resume} Devis à Chelles, en Seine-et-Marne et en Île-de-France.`, alternates: { canonical: `/prestations/${slug}` }, openGraph: { images: [p.photo || "/partage.jpg"] } };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const p = await trouver(slug);
  if (!p) notFound();
  return <PagePrestation slug={slug} secours={p} />;
}
