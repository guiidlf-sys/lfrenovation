// Fabrique les icônes de l'application et l'image de partage. Usage : node scripts/generer-icones.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";
const svg = readFileSync("public/icone.svg", "utf8");
const plein = Buffer.from(svg.replace(' rx="18"', "")); // les téléphones arrondissent eux-mêmes les coins
for (const [t, n] of [[192, "icone-192"], [512, "icone-512"], [180, "apple-touch-icon"]])
  await sharp(plein, { density: 600 }).resize(t, t).png().toFile(`public/${n}.png`);
const voile = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g"><stop offset="0" stop-color="#081427" stop-opacity=".95"/><stop offset="1" stop-color="#081427" stop-opacity=".1"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`);
const pans = [...readFileSync("components/ui/logo.tsx", "utf8").matchAll(/\["([\d., ]+)", "(#\w+)"\]/g)].map(([, p, c]) => `<polygon points="${p}" fill="${c}"/>`).join("");
const logo = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 177.1 49.2" width="560" height="156">${pans}</svg>`)).png().toBuffer();
await sharp("public/images/accueil-2.jpg").resize(1200, 630, { fit: "cover" }).composite([{ input: voile }, { input: logo, left: 80, top: 237 }]).jpeg({ quality: 82 }).toFile("public/partage.jpg");
