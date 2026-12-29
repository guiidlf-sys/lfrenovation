import { MODE_DEMO } from "../config";
import { espaceDemo, magasinDemo } from "./demo";
import { espaceSupabase, magasinSupabase } from "./supabase";
import type { Magasin, MagasinClient } from "./types";

export const magasin: Magasin = MODE_DEMO ? magasinDemo : magasinSupabase;
export const espace: MagasinClient = MODE_DEMO ? espaceDemo : espaceSupabase;
export type { Magasin, MagasinClient, Session, Parametres, Seau, NouvelleDemande, Inscription } from "./types";
