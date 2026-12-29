/** Logo de la carte de visite : le toit orange, suivi de trois pans gris. */
export const PANS: [string, string][] = [
  ["37.8,0 0,49.2 17.3,49.2 37.8,23 58,49.2 75.6,49.2", "#e87048"],
  ["42.8,0 72.8,0 109.3,49.2 79.8,49.2", "#828384"],
  ["76.3,0 106.3,0 143.3,49.2 113.3,49.2", "#a7a9ac"],
  ["109.8,0 139.8,0 177.1,49.2 147.3,49.2", "#d1d3d4"],
];

export function Marque({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 177.1 49.2" className={className} aria-hidden="true">
      {PANS.map(([points, fill]) => <polygon key={fill} points={points} fill={fill} />)}
    </svg>
  );
}

/** Logo et nom, l'un au-dessus de l'autre comme sur la carte. */
export function LogoComplet({ nom, clair = false }: { nom: string; clair?: boolean }) {
  return (
    <span className="grid justify-items-start gap-1.5">
      <Marque className="h-6 w-auto" />
      <span className={`titre text-[1.15rem] leading-none whitespace-nowrap ${clair ? "text-white" : "text-nuit-900"}`}>{nom}</span>
    </span>
  );
}
