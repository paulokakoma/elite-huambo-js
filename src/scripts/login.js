import { supabase } from "./supabase.js";

// Adiciona um "ouvinte" que espera que toda a página HTML seja carregada antes de executar o código.
document.addEventListener("DOMContentLoaded", () => {
  // Se a URL contiver o access_token, limpa-o para uma experiência mais limpa.
  if (window.location.hash.includes("_token")) {
    window.history.replaceState(null, null, window.location.pathname);
  }

  // Ouve por alterações no estado de login (ex: após o regresso do Google)
  supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
      window.location.href = "admin.html";
    }
  });

  // Verifica se já existe uma sessão no momento em que a página carrega
  async function checkInitialSession() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      window.location.href = "admin.html";
    }
  }
  checkInitialSession();

  const tabs = document.querySelectorAll(".tab-button");
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const googleSignInBtn = document.getElementById("google-signin-btn");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        t.classList.remove("active");
        t.classList.add("text-gray-400", "border-transparent");
      });
      tab.classList.add("active");
      tab.classList.remove("text-gray-400", "border-transparent");

      if (tab.dataset.tab === "login") {
        loginForm.classList.remove("hidden");
        signupForm.classList.add("hidden");
      } else {
        loginForm.classList.add("hidden");
        signupForm.classList.remove("hidden");
      }
    });
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const { error } = await supabase.auth.signUp({
      email: document.getElementById("signup-email").value,
      password: document.getElementById("signup-password").value,
      options: {
        data: {
          full_name: document.getElementById("signup-name").value,
          role: "ANUNCIANTE",
        },
      },
    });
    if (error) alert("Erro: " + error.message);
    else alert("Conta criada! Verifique o seu email para confirmar.");
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({
      email: document.getElementById("login-email").value,
      password: document.getElementById("login-password").value,
    });
    if (error) alert("Erro: " + error.message);
  });

  googleSignInBtn.addEventListener("click", async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
    });
    if (error) alert("Erro: " + error.message);
  });
});
