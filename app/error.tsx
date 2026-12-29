"use client";
export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
      <h1 className="text-3xl">La page n&apos;a pas pu s&apos;afficher</h1>
      <p className="text-gris-600">Vérifiez la connexion internet, puis réessayez.</p>
      <button className="btn btn-orange" onClick={reset}>Réessayer</button>
    </main>
  );
}
