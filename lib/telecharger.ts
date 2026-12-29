type Hote = { __lfTelecharger?: (b: Blob, nom: string) => Promise<void> };

/** Propose un fichier au téléchargement. L'aperçu en ligne fournit sa propre méthode. */
export async function telecharger(contenu: Blob, nom: string) {
  const hote = globalThis as unknown as Hote;
  if (hote.__lfTelecharger) return hote.__lfTelecharger(contenu, nom);
  const url = URL.createObjectURL(contenu);
  const a = Object.assign(document.createElement("a"), { href: url, download: nom });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Ouvre la feuille de partage du téléphone (e-mail, SMS, WhatsApp). Faux si l'appareil ne sait pas partager un fichier. */
export async function partager(contenu: Blob, nom: string, texte: string) {
  const f = new File([contenu], nom, { type: contenu.type });
  if (!navigator.canShare?.({ files: [f] })) return false;
  try {
    await navigator.share({ files: [f], title: nom, text: texte });
  } catch (e) {
    if ((e as Error).name !== "AbortError") return false;
  }
  return true;
}
