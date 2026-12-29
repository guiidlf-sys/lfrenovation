/** Marque LF : le toit abrite les deux initiales, dont les montants forment les murs de la maison. */
export function Marque({ clair = false, className = "" }: { clair?: boolean; className?: string }) {
  const encre = clair ? "#ffffff" : "#0c1d38";
  return (
    <svg viewBox="0 0 64 60" className={className} aria-hidden="true" fill="none">
      <path d="M46 10.5V4h6.5v11.8" stroke={encre} strokeWidth="5" />
      <path d="M3 29 32 6l29 23" stroke="#e8641b" strokeWidth="7" strokeLinejoin="miter" />
      <path d="M13.5 30v24.5H31" stroke={encre} strokeWidth="7" />
      <path d="M38.5 58V33.5H54M38.5 45H51" stroke={encre} strokeWidth="7" />
    </svg>
  );
}

export function LogoTexte({ nom, clair = false }: { nom: string; clair?: boolean }) {
  const [, reste, lf] = nom.match(/^(.*?)(LF)$/) ?? [null, nom, ""];
  return (
    <span className={`titre text-[1.35rem] leading-none ${clair ? "text-white" : "text-nuit-900"}`}>
      <span className="font-medium">{reste}</span>
      {lf}
    </span>
  );
}
