"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { IconePrestation } from "@/components/ui/icones";
import { Photo } from "@/components/ui/photo";
import { useContenu } from "./contenu";
import { AppelDevis, CarteZone, Comparateur, LienFleche } from "./elements";

function Diaporama({ photos }: { photos: string[] }) {
  const [i, setI] = useState(0);
  const [marche, setMarche] = useState(true);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setMarche(false);
  }, []);
  useEffect(() => {
    if (!marche || photos.length < 2) return;
    const t = setInterval(() => !document.hidden && setI((n) => (n + 1) % photos.length), 6000);
    return () => clearInterval(t);
  }, [marche, photos.length]);
  const n = i % Math.max(1, photos.length);
  return (
    <>
      {photos.map((src, k) => (
        // Seules l'image affichée et la suivante sont chargées.
        <div key={src} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-[1400ms] ${k === n ? "opacity-100" : "opacity-0"}`}>
          {(k === n || k === (n + 1) % photos.length) && <Photo src={src} alt="" priority={k === 0} className={`object-cover transition-transform duration-[8000ms] ease-out ${k === n && marche ? "scale-105" : "scale-100"}`} />}
        </div>
      ))}
      <div className="absolute inset-0 bg-linear-to-t from-nuit-950 via-nuit-950/55 to-nuit-950/10 md:bg-linear-to-r md:from-nuit-950/92 md:via-nuit-950/55 md:to-transparent" />
      {photos.length > 1 && (
        <div className="absolute right-4 top-4 z-10 flex items-center md:top-auto md:right-8 md:bottom-[9vw]">
          {photos.map((src, k) => (
            <button key={src} type="button" onClick={() => { setI(k); setMarche(false); }} aria-label={`Photo ${k + 1}`} aria-current={k === n} className="group grid h-11 w-9 place-items-center">
              <span className={`h-1 w-7 rounded-full transition ${k === n ? "bg-orange-500" : "bg-white/60 group-hover:bg-white"}`} />
            </button>
          ))}
          <button type="button" onClick={() => setMarche(!marche)} className="grid size-11 place-items-center text-white" aria-label={marche ? "Mettre le diaporama en pause" : "Lancer le diaporama"}>
            {marche ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
        </div>
      )}
    </>
  );
}

function ChoixProjet() {
  const { prestations } = useContenu();
  const router = useRouter();
  const [slug, setSlug] = useState("");
  return (
    <form className="cadre relative z-10 -mt-[5vw] md:-mt-[4vw]" onSubmit={(e) => { e.preventDefault(); router.push(slug ? `/contact?travaux=${slug}` : "/contact"); }}>
      <div className="grid items-end gap-4 rounded-xl bg-white p-5 shadow-haut md:grid-cols-[auto_1fr_auto] md:items-center md:gap-6 md:p-6">
        <label htmlFor="projet" className="titre text-xl">Quel est votre projet ?</label>
        <select id="projet" value={slug} onChange={(e) => setSlug(e.target.value)} className="champ">
          <option value="">Choisir un type de travaux</option>
          {prestations.map((p) => <option key={p.id} value={p.slug}>{p.titre}</option>)}
        </select>
        <button className="btn btn-orange">Demander un devis</button>
      </div>
    </form>
  );
}

function Metiers() {
  const { prestations } = useContenu();
  const [i, setI] = useState(0);
  const p = prestations[Math.min(i, prestations.length - 1)];
  if (!p) return null;
  return (
    <section className="cadre py-20 md:py-28" aria-labelledby="metiers">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h2 id="metiers" className="max-w-2xl text-3xl leading-tight md:text-5xl">Tous les corps de métier, une seule équipe à appeler</h2>
        <LienFleche href="/prestations">Voir toutes les prestations</LienFleche>
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_1fr]">
        <ul className="grid content-start border-t border-gris-200 sm:grid-cols-2 sm:gap-x-8">
          {prestations.map((x, k) => (
            <li key={x.id} className="border-b border-gris-200">
              <Link href={`/prestations/${x.slug}`} onPointerEnter={() => setI(k)} onFocus={() => setI(k)}
                className={`group flex min-h-16 items-center gap-3 py-2 font-semibold transition ${k === i ? "lg:text-orange-700" : ""}`}>
                <IconePrestation nom={x.icone} className="size-6 shrink-0 text-orange-600" />
                <span className="mr-auto leading-snug">{x.titre}</span>
                <ArrowRight className={`size-5 shrink-0 transition group-hover:translate-x-1 ${k === i ? "text-orange-600" : "text-gris-300"}`} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <div className="hidden lg:block">
          <div className="toit relative aspect-[5/6] max-h-[40rem] w-full bg-gris-100">
            <Photo key={p.id} src={p.photo} alt={`Illustration : ${p.titre.toLowerCase()}`} sizes="45vw" />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-nuit-950 to-transparent p-8 pt-24 text-white">
              <p className="titre text-2xl">{p.titre}</p>
              <p className="mt-2 text-lg">{p.resume}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PageAccueil() {
  const { parametres: p, realisations } = useContenu();
  const compare = realisations.find((r) => r.avant && r.apres);
  const autres = realisations.filter((r) => r !== compare).slice(0, 3);
  return (
    <>
      <section className="pente relative flex min-h-[calc(92svh-4.5rem)] items-end overflow-hidden bg-nuit-900 text-white md:items-center">
        <Diaporama photos={p.photos_accueil} />
        <div className="cadre relative pt-28 pb-[15vw] md:py-24 md:pb-[11vw]">
          <h1 className="max-w-3xl text-[2.6rem] leading-[1.02] sm:text-6xl lg:text-7xl">{p.titre_accueil}</h1>
          <p className="mt-6 max-w-xl text-lg text-white/90 md:text-xl">{p.texte_accueil}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="btn btn-orange">Demander un devis</Link>
            <Link href="/realisations" className="btn btn-verre">Nos réalisations</Link>
          </div>
        </div>
      </section>
      <ChoixProjet />

      <section className="cadre grid items-center gap-10 pt-20 md:grid-cols-2 md:gap-16 md:pt-28">
        <div className="monte toit relative aspect-square w-full max-w-lg bg-gris-100"><Photo src={p.photo_presentation} alt="Pièce de vie lumineuse avec parquet, photo d'illustration" sizes="(min-width: 768px) 45vw, 100vw" /></div>
        <div>
          <h2 className="text-3xl leading-tight md:text-5xl">Une entreprise familiale installée à Chelles</h2>
          <p className="mt-6 text-lg text-gris-700">{p.presentation}</p>
          <div className="mt-6"><LienFleche href="/a-propos">Découvrir l&apos;entreprise</LienFleche></div>
        </div>
      </section>

      <Metiers />

      <section className="bg-gris-50 py-20 md:py-28">
        <div className="cadre">
          <h2 className="max-w-2xl text-3xl leading-tight md:text-5xl">Ce que vous pouvez attendre de nous</h2>
          <dl className="mt-12 grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
            {p.engagements.map((v) => (
              <div key={v.titre} className="monte border-t-2 border-nuit-900 pt-5">
                <dt className="titre text-2xl">{v.titre}</dt>
                <dd className="mt-2 max-w-md text-lg text-gris-700">{v.texte}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {realisations.length > 0 && (
        <section className="cadre py-20 md:py-28">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-2xl text-3xl leading-tight md:text-5xl">Faites glisser pour voir la différence</h2>
            <LienFleche href="/realisations">Voir la galerie</LienFleche>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
            {compare && (
              <div>
                <Comparateur avant={compare.avant!} apres={compare.apres!} alt={compare.titre} />
                <p className="mt-3 text-gris-600"><strong className="text-nuit-900">{compare.titre}.</strong>{compare.illustratif && " Photos d'illustration."}</p>
              </div>
            )}
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {autres.map((r) => (
                <li key={r.id}>
                  <Link href="/realisations" className="group relative block aspect-[16/10] overflow-hidden rounded-xl bg-nuit-900 lg:aspect-auto lg:h-full lg:min-h-40">
                    <Photo src={r.photos[0]?.src} alt={r.titre} sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                    <span className="titre absolute inset-x-0 bottom-0 bg-linear-to-t from-nuit-950/90 to-transparent p-4 pt-12 text-lg text-white">{r.titre}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-nuit-900 py-20 text-white md:py-28">
        <div className="cadre grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl leading-tight md:text-5xl">De Chelles à toute l&apos;Île-de-France</h2>
            <p className="mt-6 max-w-lg text-lg text-nuit-300">L&apos;entreprise est installée à Chelles. Nous travaillons surtout en Seine-et-Marne et dans l&apos;est parisien : Vaires-sur-Marne, Lagny-sur-Marne, Brou-sur-Chantereine, Gagny, Noisy-le-Grand. Pour un projet plus loin dans la région, parlons-en.</p>
            <div className="mt-8"><LienFleche clair href="/contact">Vérifier si nous venons chez vous</LienFleche></div>
          </div>
          <CarteZone sombre />
        </div>
      </section>
      <AppelDevis />
    </>
  );
}
