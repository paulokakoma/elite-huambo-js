import { supabase } from "../scripts/supabase.js";

document.addEventListener("DOMContentLoaded", () => {
  const navButtons = document.querySelectorAll(".sidebar-button[data-view]");
  const mainContent = document.getElementById("main-content");

  // Função para mostrar o painel correto e carregar os seus dados
  async function showPanel(viewName) {
    // Mostra o painel correto e esconde os outros
    document.querySelectorAll(".panel-content").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `${viewName}-panel`);
    });

    const activePanel = document.getElementById(`${viewName}-panel`);
    if (!activePanel) return;

    // Carrega os dados específicos para o painel que foi aberto
    switch (viewName) {
      case "principal":
        await fetchDashboardStats();
        await fetchPendingProperties();
        break;
      case "anunciantes":
        await fetchAdvertisers();
        break;
      // Adicionar chamadas para os outros painéis aqui
    }
  }

  // Navegação da Sidebar
  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (!view) return;

      navButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      showPanel(view);
    });
  });

  // --- FUNÇÕES PARA IR BUSCAR E RENDERIZAR DADOS ---

  // Painel Principal: Estatísticas
  async function fetchDashboardStats() {
    const { data, error } = await supabase.rpc("get_admin_dashboard_stats");
    if (error) {
      console.error("Erro ao buscar estatísticas:", error);
      return;
    }
    const statsContainer = document.querySelector("#principal-panel .grid");
    if (!statsContainer) return;

    statsContainer.innerHTML = `
            <div class="stat-card rounded-lg p-6 flex items-center space-x-4"><i class="fas fa-home text-blue-400 text-3xl"></i><div><p class="text-3xl font-bold">${data.total_properties}</p><p class="text-gray-300">Total de Imóveis</p></div></div>
            <div class="stat-card rounded-lg p-6 flex items-center space-x-4"><i class="fas fa-user-tie text-purple-400 text-3xl"></i><div><p class="text-3xl font-bold">${data.total_advertisers}</p><p class="text-gray-300">Anunciantes</p></div></div>
            <div class="stat-card rounded-lg p-6 flex items-center space-x-4"><i class="fas fa-users text-green-400 text-3xl"></i><div><p class="text-3xl font-bold">${data.total_clients}</p><p class="text-gray-300">Clientes</p></div></div>
            <div class="stat-card rounded-lg p-6 flex items-center space-x-4"><i class="fas fa-heart text-red-400 text-3xl"></i><div><p class="text-3xl font-bold">${data.total_favorites}</p><p class="text-gray-300">Favoritos</p></div></div>
            <div class="stat-card rounded-lg p-6 flex items-center space-x-4"><i class="fas fa-clock text-yellow-400 text-3xl"></i><div><p class="text-3xl font-bold">${data.pending_properties}</p><p class="text-gray-300">Anúncios Pendentes</p></div></div>
        `;
  }

  // Painel Principal: Anúncios Pendentes
  async function fetchPendingProperties() {
    const { data, error } = await supabase
      .from("properties")
      .select(`*, profiles (full_name)`)
      .eq("status", "Pendente");

    if (error) {
      console.error("Erro ao buscar imóveis pendentes:", error);
      return;
    }

    const tableBody = document.querySelector("#principal-panel tbody");
    if (!tableBody) return;

    tableBody.innerHTML = ""; // Limpa a tabela
    if (data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="4" class="text-center p-4 text-gray-400">Nenhum anúncio pendente.</td></tr>';
      return;
    }
    data.forEach((property) => {
      const row = `
                <tr class="border-b border-white/5">
                    <td class="p-4"><div class="flex items-center space-x-3"><span class="font-semibold">${
                      property.title
                    }</span></div></td>
                    <td class="p-4">${property.profiles.full_name}</td>
                    <td class="p-4">${new Date(
                      property.created_at
                    ).toLocaleDateString()}</td>
                    <td class="p-4 text-right"><div class="flex justify-end space-x-2"><button class="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg text-sm">Aprovar</button><button class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg text-sm">Rejeitar</button></div></td>
                </tr>
            `;
      tableBody.innerHTML += row;
    });
  }

  // Painel Gerir Anunciantes
  async function fetchAdvertisers() {
    const { data, error } = await supabase
      .from("profiles")
      .select("*, properties(count)")
      .or("role.eq.ADVERTISER,role.eq.ADMIN");

    if (error) {
      console.error("Erro ao buscar anunciantes:", error);
      return;
    }

    const tableBody = document.querySelector("#anunciantes-panel tbody");
    if (!tableBody) return;

    tableBody.innerHTML = "";
    data.forEach((profile) => {
      const row = `
                <tr class="border-b border-white/5">
                    <td class="p-4 font-semibold">${profile.full_name}</td>
                    <td class="p-4 text-gray-300">${profile.email || "N/A"}</td>
                    <td class="p-4 text-center">${
                      profile.properties[0]?.count || 0
                    }</td>
                    <td class="p-4 text-gray-300">${new Date(
                      profile.updated_at
                    ).toLocaleDateString()}</td>
                    <td class="p-4"><span class="text-xs font-medium text-green-400 bg-green-900/50 px-2 py-1 rounded-full">Ativo</span></td>
                    <td class="p-4 text-right"><div class="flex justify-end space-x-3 text-lg"><button class="text-yellow-400 hover:text-yellow-300"><i class="fas fa-pen-to-square"></i></button><button class="text-red-500 hover:text-red-400"><i class="fas fa-user-slash"></i></button></div></td>
                </tr>
            `;
      tableBody.innerHTML += row;
    });
  }

  // --- LÓGICA GENÉRICA PARA POPUPS (MODALS) ---
  const openModalButtons = document.querySelectorAll("[data-modal-open]");
  const closeModalButtons = document.querySelectorAll("[data-modal-close]");
  const modals = document.querySelectorAll(".modal");

  openModalButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const modalId = button.getAttribute("data-modal-open");
      const modal = document.getElementById(modalId);
      if (modal) {
        modal.classList.remove("hidden");
      }
    });
  });

  closeModalButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const modal = button.closest(".modal");
      if (modal) {
        modal.classList.add("hidden");
      }
    });
  });

  modals.forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        modal.classList.add("hidden");
      }
    });
  });

  // Carrega o painel principal por defeito
  showPanel("principal");
});
