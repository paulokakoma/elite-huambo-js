// Importa o cliente Supabase a partir da CDN, que é compatível com o navegador
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// As suas credenciais
const SUPABASE_URL = "https://zmqyrclooxwnhmcupinz.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcXlyY2xvb3h3bmhtY3VwaW56Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyMjQ5NTYsImV4cCI6MjA3MTgwMDk1Nn0.fot54oGxp4HGA7hGTZOdPKFLmOA2QNLjhEdt409vZZw";

// Crie o cliente Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Exporte o cliente para usar em outros scripts
export { supabase };
