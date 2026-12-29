import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const ici = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Version autonome du site (sans serveur), pour l'essayer dans un navigateur : npm run demo:apercu */
export default defineConfig({
  root: ici("."),
  base: "./",
  publicDir: ici("../public"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "next/link", replacement: ici("./shims/link.tsx") },
      { find: "next/navigation", replacement: ici("./shims/navigation.tsx") },
      { find: "next/image", replacement: ici("./shims/image.tsx") },
      { find: /^@\//, replacement: ici("../") },
    ],
  },
  define: {
    "process.env.NEXT_PUBLIC_SUPABASE_URL": '""',
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""',
    "process.env.NEXT_PUBLIC_SITE_URL": '""',
    "process.env.NEXT_PUBLIC_RACINE": '""',
  },
  build: { outDir: ici("./dist"), emptyOutDir: true, chunkSizeWarningLimit: 3000 },
});
