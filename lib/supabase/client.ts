import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_CLE, SUPABASE_URL } from "../config";

let client: ReturnType<typeof createBrowserClient> | undefined;
export const clientNavigateur = () => (client ??= createBrowserClient(SUPABASE_URL, SUPABASE_CLE));
