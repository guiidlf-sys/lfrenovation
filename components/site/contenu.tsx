"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { ContenuSite } from "@/lib/types";
import { magasin } from "@/lib/store";

const Contexte = createContext<ContenuSite | null>(null);

export function useContenu() {
  const c = useContext(Contexte);
  if (!c) throw new Error("useContenu doit être utilisé dans ContenuProvider");
  return c;
}

/**
 * Le contenu arrive déjà rendu par le serveur (bon pour Google). En démonstration seulement,
 * il est ensuite remplacé par les modifications faites dans l'espace pro de ce navigateur.
 */
export function ContenuProvider({ initial, children }: { initial: ContenuSite; children: React.ReactNode }) {
  const [demo, setDemo] = useState<ContenuSite | null>(null);
  useEffect(() => {
    if (!magasin.demo) return;
    let actif = true;
    const lire = async () => {
      const [p, prestations, realisations] = await Promise.all([
        magasin.parametres(), magasin.lister("prestations"), magasin.lister("realisations"),
      ]);
      if (actif)
        setDemo({
          parametres: p.site,
          prestations: prestations.filter((x) => x.actif).sort((a, b) => a.ordre - b.ordre),
          realisations: realisations.filter((x) => x.publie).sort((a, b) => a.ordre - b.ordre),
        });
    };
    void lire();
    const arret = magasin.ecouter(() => void lire());
    return () => {
      actif = false;
      arret();
    };
  }, []);
  return <Contexte.Provider value={demo ?? initial}>{children}</Contexte.Provider>;
}
