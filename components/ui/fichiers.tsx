"use client";
import { useId, useState } from "react";
import { Upload } from "lucide-react";
import { ACCEPT_FICHIERS, TAILLE_MAX_FICHIER, TYPES_FICHIERS } from "@/lib/config";

/** Réduit les grandes photos de téléphone avant l'envoi : plus rapide sur chantier. */
export async function alleger(f: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 700_000) return f;
  try {
    const img = await createImageBitmap(f);
    const k = Math.min(1, 2200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    return b && b.size < f.size ? new File([b], f.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : f;
  } catch {
    return f;
  }
}

const MIMES: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", doc: "application/msword", xls: "application/vnd.ms-excel",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function ZoneDepot({ onFichiers, accept = ACCEPT_FICHIERS, multiple = true, titre = "Ajouter des fichiers", aide = "PDF, photos, Word ou Excel, 15 Mo maximum par fichier", occupe = false }: {
  onFichiers: (f: File[]) => void | Promise<void>; accept?: string; multiple?: boolean; titre?: string; aide?: string; occupe?: boolean;
}) {
  const id = useId();
  const [dessus, setDessus] = useState(false);
  const [erreur, setErreur] = useState("");
  const recevoir = async (liste: FileList | null) => {
    const bons: File[] = [];
    let refus = "";
    for (let f of Array.from(liste ?? [])) {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
      // Certains téléphones n'indiquent pas le type du fichier : on le déduit de l'extension.
      if (!f.type && MIMES[ext]) f = new File([f], f.name, { type: MIMES[ext] });
      f = await alleger(f);
      if (!TYPES_FICHIERS.includes(f.type) || !accept.includes(`.${ext}`)) refus = `« ${f.name} » : ce format n'est pas accepté.`;
      else if (f.size > TAILLE_MAX_FICHIER) refus = `« ${f.name} » dépasse 15 Mo.`;
      else bons.push(f);
    }
    setErreur(refus);
    if (bons.length) await onFichiers(multiple ? bons : bons.slice(0, 1));
  };
  return (
    <div>
      <label htmlFor={id} onDragOver={(e) => { e.preventDefault(); setDessus(true); }} onDragLeave={() => setDessus(false)}
        onDrop={(e) => { e.preventDefault(); setDessus(false); void recevoir(e.dataTransfer.files); }}
        className={`flex min-h-24 items-center gap-4 rounded-xl border-2 border-dashed px-5 py-4 transition has-focus-visible:outline-3 has-focus-visible:outline-orange-500 ${dessus ? "border-orange-500 bg-orange-50" : "border-gris-300 bg-gris-50 hover:border-nuit-700"}`}>
        <Upload className="size-7 shrink-0 text-orange-600" aria-hidden />
        <span><span className="block font-semibold">{occupe ? "Envoi en cours…" : titre}</span><span className="block text-[15px] text-gris-600">{aide}</span></span>
        <input id={id} type="file" className="sr-only" multiple={multiple} accept={accept} disabled={occupe} onChange={(e) => { const el = e.currentTarget; void recevoir(el.files).finally(() => { el.value = ""; }); }} />
      </label>
      {erreur && <p role="alert" className="mt-2 font-semibold text-[#b3202f]">{erreur}</p>}
    </div>
  );
}
