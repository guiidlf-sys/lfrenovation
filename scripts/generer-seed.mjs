// Fabrique la migration de contenu de départ à partir de lib/contenu-defaut.ts.
// Usage : npm run seed:generer
import { writeFileSync } from "node:fs";
import { createServer } from "vite";
const vite = await createServer({ server: { middlewareMode: true }, configFile: false, logLevel: "error" });
const c = await vite.ssrLoadModule("/lib/contenu-defaut.ts");
await vite.close();
const s = (v) => (v === null ? "null" : typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : typeof v === "object" ? `${s(JSON.stringify(v))}::jsonb` : String(v));
const insert = (table, lignes) => {
  const cols = Object.keys(lignes[0]);
  return `insert into public.${table} (${cols.join(", ")}) values\n${lignes.map((l) => `  (${cols.map((k) => s(l[k])).join(", ")})`).join(",\n")}\non conflict (id) do nothing;\n`;
};
writeFileSync(
  "supabase/migrations/20260101000100_contenu_depart.sql",
  `-- Contenu de départ du site (généré par scripts/generer-seed.mjs). Ne contient aucune donnée client.\n` +
    insert("parametres", [{ id: "site", data: c.PARAMETRES_SITE }, { id: "facturation", data: c.PARAMETRES_FACTURATION }]) +
    insert("prestations", c.PRESTATIONS) +
    insert("realisations", c.REALISATIONS),
);
console.log("Contenu de départ écrit.");
