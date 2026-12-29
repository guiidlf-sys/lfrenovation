"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import type { Ton } from "@/lib/libelles";

const TONS: Record<Ton, string> = {
  gris: "bg-gris-100 text-gris-700",
  bleu: "bg-[#e3edfb] text-[#154a99]",
  ambre: "bg-[#fff0cf] text-[#7a4c00]",
  vert: "bg-[#dcf3e4] text-[#14613a]",
  rouge: "bg-[#fde4e6] text-[#96182a]",
  violet: "bg-[#ece5f8] text-[#5a3299]",
};
export function Etiquette({ ton, children }: { ton: Ton; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[15px] font-semibold whitespace-nowrap ${TONS[ton]}`}>
      <span className="size-2 rounded-full bg-current" aria-hidden />{children}
    </span>
  );
}

export function Fenetre({ titre, onFermer, children, etroite = false }: { titre: string; onFermer: () => void; children: React.ReactNode; etroite?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onFermer(); }}
      className={`m-auto max-h-[94dvh] w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl bg-white p-0 text-nuit-900 shadow-haut backdrop:bg-nuit-950/60 ${etroite ? "max-w-lg" : "max-w-3xl"}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-gris-200 bg-white py-2.5 pr-2.5 pl-5 md:pl-6">
        <h2 id={id} className="text-xl">{titre}</h2>
        <button type="button" onClick={onFermer} className="grid size-12 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label="Fermer"><X /></button>
      </div>
      <div className="p-5 md:p-6">{children}</div>
    </dialog>
  );
}
