"use client";
import { useState } from "react";
import { correspond, nomClient } from "@/lib/format";
import { CATEGORIES_DOCUMENT } from "@/lib/libelles";
import { usePro } from "./donnees";
import { GestionDocuments } from "./partages";
import { Choix, Filtres, Recherche, Tete } from "./ui";

export function PageDocuments() {
  const { db } = usePro();
  const [cat, setCat] = useState("Tous");
  const [type, setType] = useState("");
  const [rech, setRech] = useState("");
  const deType = (m: string) => !type || (type === "pdf" ? m === "application/pdf" : type === "photo" ? m.startsWith("image/") : type === "word" ? /word/.test(m) : /excel|sheet/.test(m));
  const vus = db.documents.filter((d) => (cat === "Tous" || d.categorie === cat) && deType(d.mime) && correspond(rech, d.nom, d.categorie, nomClient(db.clients.find((c) => c.id === d.client_id)), db.chantiers.find((c) => c.id === d.chantier_id)?.nom));
  return (
    <>
      <Tete titre="Documents" />
      <Filtres label="Catégorie" valeur={cat} onValeur={setCat} options={["Tous", ...CATEGORIES_DOCUMENT].map((c) => ({ v: c, t: c, n: c === "Tous" ? db.documents.length : db.documents.filter((d) => d.categorie === c).length }))} />
      <div className="my-4 flex flex-wrap gap-3"><Recherche valeur={rech} onValeur={setRech} placeholder="Nom, client ou chantier" /><Choix aria-label="Type de fichier" className="!w-auto flex-1 sm:flex-none" valeur={type} onValeur={setType} options={[["", "Tous les fichiers"], ["pdf", "PDF"], ["photo", "Photos"], ["word", "Word"], ["excel", "Excel"]]} /></div>
      <div className="carte p-4 md:p-6">
        <GestionDocuments documents={vus} categorie={cat === "Tous" ? undefined : cat} />
        {!vus.length && <p className="py-6 text-center text-gris-600">{db.documents.length ? "Aucun document ne correspond." : "Aucun document pour l'instant."}</p>}
      </div>
    </>
  );
}
