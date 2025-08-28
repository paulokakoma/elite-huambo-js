import { supabase } from "./supabase.js";

document.addEventListener("DOMContentLoaded", () => {
  // --- Elementos do DOM ---
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const resetPasswordForm = document.getElementById("reset-password-form");
  const googleSignInBtn = document.getElementById("google-signin-btn");

  const tabButtons = document.querySelectorAll("[data-tab]");
  const tabContainer = document.querySelector(".flex.border-b");

  const feedbackMessageEl = document.getElementById("feedback-message");

  const forgotPasswordLink = document.getElementById("forgot-password-link");
  const backToLoginContainer = document.getElementById(
    "back-to-login-container"
  );
  const backToLoginLink = document.getElementById("back-to-login-link");

  const cardTitle = document.querySelector(".glass-card h1");
  const cardSubtitle = document.querySelector(".glass-card p");

  // --- Redireciona se o utilizador já estiver autenticado ---
  supabase.auth.onAuthStateChange((event, session) => {
    // Se o evento for 'SIGNED_IN', o login foi bem-sucedido.
    if (event === "SIGNED_IN" && session) {
      window.location.href = "/src/admin/index.html";
    }
  });

  // --- Funções Auxiliares de UI ---
  const setButtonLoading = (button, isLoading) => {
    const text = button.querySelector(".btn-text");
    const loader = button.querySelector(".btn-loader");
    if (isLoading) {
      button.disabled = true;
      text.classList.add("hidden");
      loader.classList.remove("hidden");
    } else {
      button.disabled = false;
      text.classList.remove("hidden");
      loader.classList.add("hidden");
    }
  };

  const showFeedback = (message, isError = false) => {
    feedbackMessageEl.textContent = message;
    feedbackMessageEl.classList.remove(
      "hidden",
      "bg-red-800",
      "text-red-100",
      "bg-green-900/50",
      "text-green-100"
    );
    if (isError) {
      feedbackMessageEl.classList.add("bg-red-800", "text-red-100");
    } else {
      feedbackMessageEl.classList.add("bg-green-900/50", "text-green-100");
    }
  };

  const hideFeedback = () => {
    feedbackMessageEl.classList.add("hidden");
  };

  // --- Lógica das Abas ---
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tab = button.dataset.tab;

      hideFeedback();
      loginForm.classList.add("hidden");
      signupForm.classList.add("hidden");

      tabButtons.forEach((btn) => {
        btn.classList.remove("active", "text-white");
        btn.classList.add("text-gray-400", "border-transparent");
      });

      if (tab === "login") loginForm.classList.remove("hidden");
      else if (tab === "signup") signupForm.classList.remove("hidden");

      button.classList.add("active", "text-white");
      button.classList.remove("text-gray-400", "border-transparent");
    });
  });

  // --- Lógica de Recuperação de Senha (Mostrar/Esconder Formulário) ---
  forgotPasswordLink.addEventListener("click", (e) => {
    e.preventDefault();
    hideFeedback();
    loginForm.classList.add("hidden");
    signupForm.classList.add("hidden");
    tabContainer.classList.add("hidden");
    resetPasswordForm.classList.remove("hidden");
    backToLoginContainer.classList.remove("hidden");
    cardTitle.textContent = "Recuperar Senha";
    cardSubtitle.textContent = "Insira o seu e-mail para receber o link.";
  });

  backToLoginLink.addEventListener("click", (e) => {
    e.preventDefault();
    hideFeedback();
    resetPasswordForm.classList.add("hidden");
    backToLoginContainer.classList.add("hidden");
    tabContainer.classList.remove("hidden");
    loginForm.classList.remove("hidden");
    cardTitle.textContent = "Acesso Anunciante";
    cardSubtitle.textContent =
      "Entre ou crie uma conta para começar a anunciar.";
  });

  // --- Lógica do Formulário de Recuperação de Senha ---
  resetPasswordForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("reset-email").value;
    const button = resetPasswordForm.querySelector('button[type="submit"]');
    setButtonLoading(button, true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/src/pages/update-password.html`,
    });

    if (error) {
      showFeedback(`Erro: ${error.message}`, true);
    } else {
      showFeedback(
        "Se o e-mail existir na nossa base de dados, um link de recuperação foi enviado.",
        false
      );
    }
    setButtonLoading(button, false);
  });

  // --- Lógica do Formulário de Login ---
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideFeedback();
    const button = loginForm.querySelector('button[type="submit"]');
    setButtonLoading(button, true);

    const { error } = await supabase.auth.signInWithPassword({
      email: document.getElementById("login-email").value,
      password: document.getElementById("login-password").value,
    });

    if (error) {
      showFeedback(`Erro: ${error.message}`, true);
      setButtonLoading(button, false);
    }
  });

  // --- Lógica do Formulário de Registo ---
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideFeedback();
    const button = signupForm.querySelector('button[type="submit"]');
    setButtonLoading(button, true);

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

    if (error) {
      showFeedback(`Erro: ${error.message}`, true);
    } else {
      showFeedback(
        "Conta criada com sucesso! A redirecionar para o painel...",
        false
      );
      signupForm.reset();
      // O redirecionamento será tratado automaticamente pelo onAuthStateChange
    }

    setButtonLoading(button, false);
  });

  // --- Lógica de Login com Google ---
  googleSignInBtn.addEventListener("click", async () => {
    hideFeedback();
    googleSignInBtn.disabled = true;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
    });
    if (error) {
      showFeedback(`Erro: ${error.message}`, true);
      googleSignInBtn.disabled = false;
    }
  });
});
