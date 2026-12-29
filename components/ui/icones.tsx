import {
  House, BrickWall, PaintRoller, Droplets, Zap, Grid3x3, AlignJustify, Bath, CookingPot, Layers, PanelsTopLeft,
  DoorOpen, Building2, TreeDeciduous, Hammer, Wrench, Ruler, Truck, type LucideIcon,
} from "lucide-react";

/** Icônes proposées pour les prestations (choix possible dans les paramètres). */
export const ICONES: Record<string, LucideIcon> = {
  maison: House, briques: BrickWall, rouleau: PaintRoller, goutte: Droplets, eclair: Zap, carreaux: Grid3x3,
  lames: AlignJustify, bain: Bath, cuisine: CookingPot, couches: Layers, cloison: PanelsTopLeft, porte: DoorOpen,
  facade: Building2, arbre: TreeDeciduous, marteau: Hammer, cle: Wrench, regle: Ruler, camion: Truck,
};
export function IconePrestation({ nom, className }: { nom: string; className?: string }) {
  const I = ICONES[nom] ?? House;
  return <I className={className} aria-hidden="true" strokeWidth={1.75} />;
}
