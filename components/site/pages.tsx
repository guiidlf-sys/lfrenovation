"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Clock, Mail, MapPin, Maximize2, Phone } from "lucide-react";
import credits from "@/lib/credits-photos.json";
import { ETAPES } from "@/lib/contenu-defaut";
import { telLien } from "@/lib/format";
import type { Prestation } from "@/lib/types";
import { FormulaireCompte, useSession } from "@/components/client/compte";
import { IconePrestation } from "@/components/ui/icones";
import { Photo } from "@/components/ui/photo";
import { useContenu } from "./contenu";
import { AppelDevis, CarteZone, Comparateur, TetePage, Visionneuse } from "./elements";
import { FormulaireDevis } from "./formulaire-devis";

export function PagePrestations() {
  const { prestations } = useContenu();
  return (
    <>
      <TetePage titre="Nos prestations" texte="Du gros œuvre à la dernière couche de peinture. Choisissez un métier pour voir ce que nous faisons et demander un devis adapté." />
      <ul className="cadre grid grid-cols-1 gap-x-6 gap-y-10 pt-14 sm:grid-cols-2 lg:grid-cols-3">
        {prestations.map((p) => (
          <li key={p.id} className="group relative flex flex-col">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-gris-100">
              <Photo src={p.photo} alt="" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute left-4 bottom-4 grid size-12 place-items-center rounded-lg bg-white text-orange-600 shadow-doux"><IconePrestation nom={p.icone} className="size-6" /></span>
            </div>
            <h2 className="mt-5 text-xl"><Link href={`/prestations/${p.slug}`} className="after:absolute after:inset-0">{p.titre}</Link></h2>
            <p className="mt-2 text-gris-700">{p.resume}</p>
            <Link href={`/contact?travaux=${p.slug}`} className="relative z-10 mt-2 inline-flex min-h-11 items-center self-start font-semibold text-orange-700 underline-offset-4 hover:underline">Demander un devis<span className="sr-only"> : {p.titre}</span></Link>
          </li>
        ))}
      </ul>
      <AppelDevis titre="Vous ne savez pas dans quelle case ranger vos travaux ?" />
    </>
  );
}

export function PagePrestation({ slug, secours }: { slug: string; secours?: Prestation }) {
  const { prestations, realisations } = useContenu();
  const p = prestations.find((x) => x.slug === slug) ?? secours;
  if (!p)
    return (
      <TetePage titre="Cette prestation n'est plus proposée"><Link href="/prestations" className="btn btn-orange mt-8">Voir toutes les prestations</Link></TetePage>
    );
  const autres = prestations.filter((x) => x.slug !== slug).slice(0, 14);
  const mot = p.titre.toLowerCase().split(" ")[0];
  const exemples = realisations.filter((r) => `${r.categorie} ${r.description}`.toLowerCase().includes(mot.slice(0, 6))).slice(0, 2);
  return (
    <>
      <TetePage titre={`${p.titre} à Chelles et en Île-de-France`} texte={p.resume}>
        <Link href={`/contact?travaux=${p.slug}`} className="btn btn-orange mt-8">Demander un devis pour ces travaux</Link>
      </TetePage>
      <div className="cadre grid grid-cols-1 gap-12 pt-14 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-gris-100 lg:aspect-auto lg:min-h-[30rem]">
          <Photo src={p.photo} alt={`${p.titre}, photo d'illustration`} priority sizes="(min-width: 1024px) 55vw, 100vw" />
        </div>
        <div>
          <IconePrestation nom={p.icone} className="size-10 text-orange-600" />
          <p className="mt-5 text-lg leading-relaxed text-gris-700">{p.description}</p>
          {p.points.length > 0 && (
            <>
              <h2 className="mt-10 text-2xl">Ce que nous réalisons</h2>
              <ul className="mt-4 divide-y divide-gris-200 border-y border-gris-200">
                {p.points.map((x) => <li key={x} className="flex gap-3 py-3.5"><Check className="mt-0.5 size-5 shrink-0 text-orange-600" aria-hidden />{x}</li>)}
              </ul>
            </>
          )}
        </div>
      </div>
      {exemples.length > 0 && (
        <section className="cadre pt-20">
          <h2 className="text-2xl md:text-3xl">Pour vous donner des idées</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {exemples.map((r) => (
              <Link key={r.id} href="/realisations" className="group relative block aspect-[16/10] overflow-hidden rounded-xl bg-nuit-900">
                <Photo src={r.photos[0]?.src} alt={r.titre} sizes="50vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <span className="titre absolute inset-x-0 bottom-0 bg-linear-to-t from-nuit-950/90 to-transparent p-5 pt-14 text-xl text-white">{r.titre}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <nav className="cadre pt-20" aria-label="Autres prestations">
        <h2 className="text-2xl">Nos autres métiers</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {autres.map((x) => <li key={x.id}><Link href={`/prestations/${x.slug}`} className="btn btn-clair btn-petit">{x.titre}</Link></li>)}
        </ul>
      </nav>
      <AppelDevis travaux={p.slug} titre={`Un projet de ${p.titre.toLowerCase()} ?`} />
    </>
  );
}

export function PageRealisations() {
  const { realisations } = useContenu();
  const [cat, setCat] = useState("Toutes");
  const [vue, setVue] = useState<{ id: string; i: number } | null>(null);
  const cats = useMemo(() => ["Toutes", ...new Set(realisations.map((r) => r.categorie).filter(Boolean))], [realisations]);
  const visibles = realisations.filter((r) => cat === "Toutes" || r.categorie === cat);
  const ouverte = vue && realisations.find((r) => r.id === vue.id);
  const illustre = realisations.some((r) => r.illustratif);
  return (
    <>
      <TetePage titre="Réalisations" texte="Parcourez les projets par type de travaux, comparez l'avant et l'après, et ouvrez les photos en plein écran." />
      <div className="cadre pt-12">
        {illustre && (
          <p className="mb-8 rounded-lg bg-gris-100 px-4 py-3 text-gris-700">Les projets marqués « Exemple » sont des photos d&apos;illustration. Ils seront remplacés au fur et à mesure par les chantiers de l&apos;entreprise.</p>
        )}
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2" role="group" aria-label="Filtrer par type de travaux">
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={c === cat} onClick={() => setCat(c)}
              className={`btn btn-petit shrink-0 border ${c === cat ? "border-nuit-900 bg-nuit-900 text-white" : "border-gris-300 bg-white hover:border-nuit-900"}`}>{c}</button>
          ))}
        </div>
        <p className="sr-only" role="status">{visibles.length} projets affichés</p>
        <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-16 lg:grid-cols-2">
          {visibles.map((r) => (
            <article key={r.id} className="monte">
              {r.avant && r.apres ? (
                <Comparateur avant={r.avant} apres={r.apres} alt={r.titre} />
              ) : (
                <button type="button" onClick={() => setVue({ id: r.id, i: 0 })} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-gris-100" aria-label={`Agrandir les photos : ${r.titre}`}>
                  <Photo src={r.photos[0]?.src} alt={r.photos[0]?.legende ?? r.titre} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute right-3 bottom-3 grid size-12 place-items-center rounded-lg bg-white text-nuit-900"><Maximize2 className="size-5" /></span>
                </button>
              )}
              {r.photos.length > 1 && (
                <ul className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {r.photos.map((p, i) => (
                    <li key={i}><button type="button" onClick={() => setVue({ id: r.id, i })} className="relative block h-20 w-28 overflow-hidden rounded-lg bg-gris-100 transition hover:opacity-80" aria-label={`Agrandir : ${p.legende || r.titre}`}><Photo src={p.src} alt="" sizes="112px" /></button></li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-2xl">{r.titre}</h2>
                {r.illustratif && <span className="rounded bg-gris-100 px-2 py-0.5 text-sm font-semibold text-gris-600">Exemple</span>}
              </div>
              <p className="mt-1 text-gris-600">{[r.categorie, r.ville, r.annee].filter(Boolean).join(", ")}</p>
              <p className="mt-2 text-gris-700">{r.description}</p>
            </article>
          ))}
        </div>
        {!visibles.length && <p className="py-16 text-center text-lg text-gris-600">Les premières réalisations seront bientôt en ligne.</p>}
      </div>
      {ouverte && <Visionneuse photos={ouverte.photos} depart={vue!.i} onClose={() => setVue(null)} />}
      <AppelDevis titre="Le prochain avant/après, c'est chez vous ?" />
    </>
  );
}

export function PageAPropos() {
  const { parametres: p } = useContenu();
  return (
    <>
      <TetePage titre="On rénove votre maison comme si c'était la nôtre." />
      <section className="cadre grid items-center gap-12 pt-14 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl">Une entreprise familiale</h2>
          <p className="mt-4 text-lg leading-relaxed text-gris-700">{p.a_propos}</p>
          <h2 className="mt-10 text-3xl">Le savoir-faire</h2>
          <p className="mt-4 text-lg leading-relaxed text-gris-700">{p.savoir_faire}</p>
        </div>
        <div className="toit relative aspect-square bg-gris-100"><Photo src={p.photo_a_propos} alt="Travail du bois en atelier, photo d'illustration" sizes="(min-width: 1024px) 50vw, 100vw" /></div>
      </section>
      <section className="cadre pt-24">
        <h2 className="text-3xl md:text-4xl">Nos engagements</h2>
        <dl className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2">
          {p.engagements.map((v) => <div key={v.titre} className="border-t-2 border-nuit-900 pt-4"><dt className="titre text-xl">{v.titre}</dt><dd className="mt-1 text-gris-700">{v.texte}</dd></div>)}
        </dl>
      </section>
      <section className="mt-24 bg-nuit-900 py-20 text-white md:py-28">
        <div className="cadre grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="text-3xl leading-tight md:text-5xl lg:sticky lg:top-28 lg:self-start">Votre chantier, étape par étape</h2>
          <ol>
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="monte relative grid grid-cols-[3.25rem_1fr] gap-5 pb-10 last:pb-0">
                {i < ETAPES.length - 1 && <span className="absolute top-14 bottom-1 left-[1.6rem] w-0.5 bg-nuit-700" aria-hidden />}
                <span className="titre grid size-13 place-items-center rounded-lg bg-orange-600 text-2xl">{i + 1}</span>
                <div><h3 className="pt-2 text-2xl">{e.titre}</h3><p className="mt-2 text-lg text-nuit-300">{e.texte}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <AppelDevis />
    </>
  );
}

/** Une demande de devis s'envoie depuis un compte client. */
function DemandeDevis() {
  const session = useSession();
  const travaux = useSearchParams().get("travaux");
  const suite = `/contact${travaux ? `?travaux=${encodeURIComponent(travaux)}` : ""}`;
  if (session === undefined) return <div className="min-h-[40rem]" role="status"><span className="sr-only">Chargement</span></div>;
  if (session) return <FormulaireDevis />;
  return (
    <div>
      <h2 className="text-3xl">Créez d&apos;abord votre compte</h2>
      <p className="mt-3 max-w-xl text-lg text-gris-700">Il sert à envoyer votre demande, puis à suivre votre projet : devis, messages et rendez-vous. C&apos;est gratuit et sans engagement.</p>
      <div className="mt-8 max-w-xl"><FormulaireCompte suite={suite} /></div>
    </div>
  );
}

export function PageContact() {
  const { parametres: p } = useContenu();
  return (
    <>
      <TetePage titre="Demander un devis" texte="Plus votre description est précise, plus notre première estimation sera juste. Quelques photos prises au téléphone suffisent." />
      <div className="cadre grid grid-cols-1 gap-14 pt-14 lg:grid-cols-[1.7fr_1fr]">
        <DemandeDevis />
        <aside className="space-y-10">
          <address className="not-italic">
            <h2 className="text-2xl">Nous joindre directement</h2>
            <a href={telLien(p.telephone)} className="mt-4 flex min-h-12 items-center gap-3 text-xl font-semibold hover:text-orange-700"><Phone className="text-orange-600" aria-hidden />{p.telephone}</a>
            <a href={`mailto:${p.email}`} className="flex min-h-12 items-center gap-3 break-all hover:text-orange-700"><Mail className="shrink-0 text-orange-600" aria-hidden />{p.email}</a>
            <p className="flex min-h-12 items-center gap-3"><MapPin className="shrink-0 text-orange-600" aria-hidden /><span>{p.adresse && `${p.adresse}, `}{p.code_postal} {p.ville}</span></p>
          </address>
          <div>
            <h2 className="flex items-center gap-3 text-2xl"><Clock className="text-orange-600" aria-hidden />Horaires</h2>
            <dl className="mt-3 divide-y divide-gris-200">
              {p.horaires.map((h, i) => <div key={i} className="flex justify-between gap-4 py-2.5"><dt>{h.jour}</dt><dd className="text-right font-semibold">{h.heures}</dd></div>)}
            </dl>
          </div>
          <div>
            <h2 className="mb-4 text-2xl">Zone d&apos;intervention</h2>
            <CarteZone />
            <a className="mt-3 inline-flex min-h-11 items-center font-semibold underline decoration-orange-500 decoration-2 underline-offset-4" target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/?mlat=48.8789&mlon=2.5907#map=12/48.8789/2.5907">Voir Chelles sur OpenStreetMap</a>
          </div>
        </aside>
      </div>
      <div className="h-24" />
    </>
  );
}

const Vide = () => <mark className="rounded bg-orange-100 px-1.5 text-nuit-900">À compléter</mark>;
const Prose = ({ children }: { children: React.ReactNode }) => (
  <div className="cadre py-14"><div className="max-w-3xl space-y-4 text-lg text-gris-700 [&_a]:text-orange-700 [&_a]:underline [&_h2]:pt-8 [&_h2]:text-2xl [&_h2]:text-nuit-900 [&_li]:ml-5 [&_li]:list-disc">{children}</div></div>
);

export function PageMentions() {
  const { parametres: p } = useContenu();
  const l = p.legal;
  const lignes: [string, string][] = [
    ["Entreprise", p.nom], ["Forme juridique", l.forme_juridique], ["Capital social", l.capital], ["Siège", [p.adresse, `${p.code_postal} ${p.ville}`].filter(Boolean).join(", ")],
    ["SIRET", l.siret], ["Immatriculation (RNE, RCS)", l.immatriculation], ["TVA intracommunautaire", l.tva_intra], ["Responsable de la publication", l.responsable],
    ["Téléphone", p.telephone], ["E-mail", p.email], ["Assurance décennale", l.assureur], ["Numéro de contrat", l.assurance_police], ["Zone couverte", l.assurance_zone], ["Médiateur de la consommation", l.mediateur], ["Hébergeur du site", l.hebergeur],
  ];
  return (
    <>
      <TetePage titre="Mentions légales" />
      <Prose>
        <dl className="divide-y divide-gris-200 border-y border-gris-200">
          {lignes.map(([t, v]) => <div key={t} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[16rem_1fr]"><dt className="font-semibold text-nuit-900">{t}</dt><dd>{v || <Vide />}</dd></div>)}
        </dl>
        <h2>Litiges et médiation</h2>
        <p>En cas de désaccord, contactez-nous d&apos;abord par écrit. Si aucune solution n&apos;est trouvée, tout client particulier peut saisir gratuitement le médiateur de la consommation indiqué ci-dessus.</p>
        <h2>Photos et contenus</h2>
        <p>Les textes, le logo et la mise en page appartiennent à {p.nom}. Les photos d&apos;illustration sont créditées sur la page <Link href="/credits-photos">Crédits photos</Link>.</p>
      </Prose>
    </>
  );
}

export function PageConfidentialite() {
  const { parametres: p } = useContenu();
  return (
    <>
      <TetePage titre="Confidentialité" texte="Ce que nous faisons des informations que vous nous confiez, et vos droits." />
      <Prose>
        <h2>Ce que nous collectons</h2>
        <p>Uniquement ce que vous nous donnez : les informations de votre compte (nom, téléphone, adresse e-mail), vos demandes de devis, vos messages, vos rendez-vous, et les photos ou documents joints. Votre mot de passe est chiffré : nous ne pouvons pas le lire. Pour bloquer les envois automatiques, une empreinte chiffrée de votre adresse IP est conservée 24 heures.</p>
        <h2>Pourquoi</h2>
        <p>Pour ouvrir votre espace client, répondre à vos messages, préparer la visite et établir le devis. La base légale est l&apos;exécution de mesures précontractuelles prises à votre demande. Vos données ne sont ni vendues ni utilisées pour de la publicité.</p>
        <h2>Combien de temps</h2>
        <ul>
          <li>Compte client et messages : tant que le compte est utilisé, puis trois ans au maximum après le dernier contact.</li>
          <li>Demande sans suite : trois ans au maximum après le dernier contact.</li>
          <li>Devis signés et factures : dix ans, durée légale de conservation des pièces comptables.</li>
        </ul>
        <h2>Qui y a accès</h2>
        <p>{p.nom} et ses prestataires techniques : l&apos;hébergeur du site et Supabase, qui stocke la base de données et les fichiers. L&apos;accès est protégé par un compte et un mot de passe.</p>
        <h2>Cookies</h2>
        <p>Le site public n&apos;utilise aucun cookie publicitaire ni outil de mesure d&apos;audience. Un cookie technique sert uniquement à rester connecté à votre espace client ou à l&apos;espace professionnel.</p>
        <h2>Vos droits</h2>
        <p>Vous pouvez demander à consulter, corriger ou effacer vos données, y compris votre compte, ou vous opposer à leur utilisation, en écrivant à <a href={`mailto:${p.email}`}>{p.email}</a>. Si la réponse ne vous convient pas, vous pouvez saisir la CNIL sur <a href="https://www.cnil.fr">cnil.fr</a>.</p>
      </Prose>
    </>
  );
}

export function PageCredits() {
  return (
    <>
      <TetePage titre="Crédits photos" texte="Ces photos servent d'illustration et ne montrent pas des chantiers de l'entreprise." />
      <Prose>
        <p>Images de la banque Open Images, publiées sur Flickr sous licence <a href="https://creativecommons.org/licenses/by/2.0/">Creative Commons Attribution 2.0</a>, redimensionnées et parfois recadrées.</p>
        <ul>{credits.map((c) => <li key={c.fichier}><a href={c.source}>{c.titre || "Sans titre"}</a>, par {c.auteur}</li>)}</ul>
        <p>Contours des départements : @svg-maps/france.departments, licence CC BY 4.0.</p>
      </Prose>
    </>
  );
}
