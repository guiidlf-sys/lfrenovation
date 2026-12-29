"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { fichierPublic } from "@/lib/config";
import { magasin, type Seau } from "@/lib/store";

/** Adresse affichable d'un fichier stocké (photo privée, photo de démonstration ou image du site). */
export function useAdresse(seau: Seau, path: string | null | undefined) {
  const direct = path && (path.startsWith("/") || path.startsWith("http"));
  const [lue, setLue] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    if (!path || direct) return;
    let actif = true;
    let objet = "";
    magasin.adresse(seau, path).then(
      (url) => {
        if (url.startsWith("blob:")) objet = url;
        if (actif) setLue({ path, url });
        else if (objet) URL.revokeObjectURL(objet);
      },
      () => undefined,
    );
    return () => {
      actif = false;
      if (objet) URL.revokeObjectURL(objet);
    };
  }, [seau, path, direct]);
  if (direct) return fichierPublic(path);
  return lue && lue.path === path ? lue.url : null;
}

/** Remplit son cadre parent (qui doit être en position relative). */
export function Photo({
  src, alt, sizes = "100vw", className = "object-cover", priority = false, seau = "public",
}: {
  src: string | null | undefined; alt: string; sizes?: string; className?: string; priority?: boolean; seau?: Seau;
}) {
  const url = useAdresse(seau, src);
  if (!url) return <span className="absolute inset-0 bg-gris-100" aria-hidden="true" />;
  // Les fichiers privés et de démonstration ne passent pas par l'optimiseur d'images public.
  if (seau === "prive" || url.startsWith("blob:"))
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} className={`absolute inset-0 h-full w-full ${className}`} loading="lazy" />;
  return <Image src={url} alt={alt} fill sizes={sizes} className={className} priority={priority} />;
}
