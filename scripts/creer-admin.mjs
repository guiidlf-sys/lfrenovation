// Crée le compte de l'espace pro (ou donne l'accès à un compte existant).
// Usage : npm run admin:creer -- adresse@exemple.fr
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2]?.trim().toLowerCase();
const stop = (m) => { console.error(m); process.exit(1); };
if (!url || !cle) stop("Remplissez d'abord NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local.");
if (!email?.includes("@")) stop("Indiquez l'adresse e-mail : npm run admin:creer -- adresse@exemple.fr");

const sb = createClient(url, cle, { auth: { persistSession: false } });
const motDePasse = randomBytes(12).toString("base64url");
const cree = await sb.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
let id = cree.data.user?.id;
if (cree.error) {
  if (cree.error.code !== "email_exists") stop(`Création impossible : ${cree.error.message}`);
  for (let page = 1; !id; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data.users.length) stop("Ce compte existe, mais il est introuvable.");
    id = data.users.find((u) => u.email === email)?.id;
  }
}
const { error } = await sb.from("profils").upsert({ id, role: "admin" });
if (error) stop(`Accès non accordé : ${error.message}`);
console.log(cree.error ? `Accès pro accordé au compte existant ${email}.` : `Compte créé : ${email}\nMot de passe provisoire : ${motDePasse}\nChangez-le dès la première connexion (Paramètres > Mot de passe).`);
