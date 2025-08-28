import { supabase } from "../../scripts/supabase.js";

// Função para mostrar notificações
function showToast(message, isError = false) {
  Toastify({
    text: message,
    duration: 3000,
    gravity: "top",
    position: "right",
    style: {
      background: isError
        ? "linear-gradient(to right, #ef4444, #b91c1c)"
        : "linear-gradient(to right, #22c55e, #15803d)",
    },
  }).showToast();
}

// Lógica do formulário de login
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const email = form.email.value;
    const password = form.password.value;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      showToast(`Erro no login: ${error.message}`, true);
      return;
    }

    // Após o login, verificar se o utilizador é admin
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile || profile.role !== 'admin') {
      showToast("Acesso negado. Esta conta não tem permissões de administrador.", true);
      await supabase.auth.signOut();
    } else {
      showToast("Login bem-sucedido! A redirecionar...");
      window.location.href = "index.html";
    }
  });
}
