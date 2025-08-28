import { supabase } from "../../scripts/supabase.js";
import {
  loadImoveis,
  editImovel,
  approveProperty,
  rejectProperty,
  viewImovel,
  deletePropertyImage,
  handleEditPropertySubmit,
  handlePropertySearch,
  setPrimaryImage,
  updatePropertyStatus,
} from "./imoveis.js";
import {
  loadAnunciantes,
  handleAdvertiserSearch,
  handleNewAdvertiserSubmit,
  handleEditAdvertiserSubmit,
  editAnunciante,
  toggleAdvertiserStatus,
  deleteAdvertiser,
} from "./anunciantes.js";

// =================================================================
// INICIALIZAÇÃO
// =================================================================
document.addEventListener("DOMContentLoaded", function () {
  // Adiciona a verificação da sessão do utilizador para garantir que está autenticado.
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN") {
      updateAdminProfile();
    }
    if (!session) {
      // Se não houver sessão, redireciona para a página de login
      window.location.href = "/src/pages/login.html";
    }
  });

  // Adiciona o evento de logout
  const logoutButton = document.getElementById("logout-button");
  if (logoutButton) {
    logoutButton.addEventListener("click", async (e) => {
      e.preventDefault();
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Erro ao fazer logout:", error);
        showToast("Erro ao terminar a sessão.", true);
      }
      // O onAuthStateChange irá detetar o logout e redirecionar.
    });
  }

  try {
    if (!supabase) {
      throw new Error(
        "Supabase client não inicializado. Verifique 'src/scripts/supabase.js'."
      );
    }
    setupNavigation();
    setupModals();
    updateAdminProfile();

    // Ajusta o cabeçalho da tabela de imóveis para corresponder aos dados,
    // removendo colunas desnecessárias para uma visualização mais limpa.
    const headers = document.querySelectorAll("#imoveis-panel th");
    headers.forEach((th) => {
      const text = th.textContent.trim();
      if (text === "Tipo" || text === "Preço") {
        th.remove();
      }
    });

    switchView("principal");
  } catch (error) {
    console.error("Erro fatal na inicialização do painel:", error);
    const body = document.querySelector("body");
    if (body) {
      body.innerHTML = `<div class="w-screen h-screen flex items-center justify-center bg-red-900 text-white p-8">
            <div class="text-center">
                <h1 class="text-4xl font-bold">Erro Crítico na Aplicação</h1>
                <p class="mt-4">O painel de administração não pôde ser carregado. Verifique a consola do navegador (F12) para detalhes técnicos.</p>
                <p class="mt-2 font-mono bg-red-800 p-2 rounded text-left text-sm">${error.message}<br>${error.stack}</p>
            </div>
        </div>`;
    }
  }
});

/**
 * Carrega os dados do administrador (nome, email, avatar) e atualiza a barra lateral.
 */
async function updateAdminProfile() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    console.error(
      "Erro ao obter dados do administrador:",
      error?.message || "Utilizador não encontrado."
    );
    return;
  }

  const adminNameEl = document.getElementById("admin-name");
  const adminEmailEl = document.getElementById("admin-email");
  const adminAvatarEl = document.getElementById("admin-avatar");

  if (adminNameEl)
    adminNameEl.textContent =
      user.user_metadata?.full_name || user.user_metadata?.name || "Admin";
  if (adminEmailEl) adminEmailEl.textContent = user.email;
  if (adminAvatarEl)
    adminAvatarEl.src =
      user.user_metadata?.avatar_url || "assets/images/default-avatar.png";
}

let isConfirmationVisible = false;

// =================================================================
// UTILS
// =================================================================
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

/**
 * Mostra um toast de confirmação personalizado.
 * @param {string} message - A mensagem a ser exibida.
 * @param {function} onConfirmCallback - A função a ser executada se o utilizador confirmar.
 */
function showConfirmation(message, onConfirmCallback) {
  // 3. Previne que múltiplos popups de confirmação sejam abertos.
  if (isConfirmationVisible) {
    return;
  }
  isConfirmationVisible = true;

  const container = document.createElement("div");

  const text = document.createElement("span");
  text.textContent = message;
  text.className = "font-semibold block mb-3";

  const buttonContainer = document.createElement("div");
  buttonContainer.className = "flex justify-end space-x-3";

  const confirmButton = document.createElement("button");
  confirmButton.textContent = "Sim, excluir";
  confirmButton.className =
    "bg-white/10 hover:bg-white/20 text-white font-bold py-1 px-3 rounded text-sm transition-colors";

  const cancelButton = document.createElement("button");
  cancelButton.textContent = "Cancelar";
  cancelButton.className =
    "font-bold py-1 px-3 rounded text-sm opacity-60 hover:opacity-100 transition-opacity";

  buttonContainer.appendChild(cancelButton);
  buttonContainer.appendChild(confirmButton);

  container.appendChild(text);
  container.appendChild(buttonContainer);

  const toastInstance = Toastify({
    node: container,
    duration: -1, // Fica visível até ser fechado
    gravity: "top",
    position: "center",
    close: true,
    style: {
      background: "linear-gradient(to right, #b91c1c, #7f1d1d)",
      padding: "1rem", // 1. Tamanho do popup reduzido
      borderRadius: "0.5rem",
      minWidth: "320px", // 1. Largura mínima reduzida
      boxShadow:
        "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
    },
    // Callback executado quando o toast é fechado, resetando o estado.
    callback: function () {
      isConfirmationVisible = false;
    },
  }).showToast();

  // 2. Garante que os botões funcionam, fechando o toast.
  const closeToast = () => toastInstance.hideToast();

  confirmButton.addEventListener("click", () => {
    closeToast();
    onConfirmCallback();
  });

  cancelButton.addEventListener("click", closeToast);
}

function formatPrice(price) {
  if (!price) return "0";
  return new Intl.NumberFormat("pt-AO").format(price);
}

function formatDate(dateString) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("pt-BR");
}

function getStatusColor(status) {
  switch (status) {
    case "ativo":
      return "bg-green-600 text-green-100";
    case "pendente":
      return "bg-yellow-600 text-yellow-100";
    case "rejeitado":
      return "bg-red-600 text-red-100";
    case "inativo":
      return "bg-red-600 text-red-100";
    default:
      return "bg-gray-600 text-gray-100";
  }
}

// =================================================================
// STORAGE (UPLOADS)
// =================================================================
async function uploadFile(bucket, file) {
  if (!file) {
    throw new Error("Nenhum ficheiro selecionado para upload.");
  }
  const fileName = `${Date.now()}-${file.name.replace(/[\s()]/g, "-")}`;
  const filePath = `${fileName}`;
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file);
  if (uploadError) {
    console.error("Erro no upload:", uploadError);
    throw uploadError;
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data || !data.publicUrl) {
    throw new Error("Não foi possível obter a URL pública do ficheiro.");
  }
  return data.publicUrl;
}

async function deleteFile(bucket, publicUrl) {
  if (!publicUrl) return;
  const urlParts = publicUrl.split("/");
  const filePath = urlParts.slice(urlParts.indexOf(bucket) + 1).join("/");
  if (!filePath)
    throw new Error("Não foi possível extrair o caminho do ficheiro da URL.");
  await supabase.storage.from(bucket).remove([filePath]);
}

// =================================================================
// MODAIS
// =================================================================
function toggleModal(modalId, show) {
  const modal = document.getElementById(modalId);
  if (modal) {
    if (show) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    } else {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
  }
}

function setupModals() {
  document.addEventListener("click", function (event) {
    const openButton = event.target.closest("[data-modal-open]");
    if (openButton) {
      event.preventDefault();
      const modalId = openButton.dataset.modalOpen;
      toggleModal(modalId, true);
      return;
    }
    const closeButton = event.target.closest("[data-modal-close]");
    if (closeButton) {
      event.preventDefault();
      const modal = closeButton.closest(".fixed");
      if (modal) {
        toggleModal(modal.id, false);
      }
    }
  });

  // Lógica para a seleção de ícones de comodidades (Adicionar e Editar)
  // Primeiro, popula as grelhas com os ícones disponíveis.
  populateIconGrids();
  // Depois, configura os event listeners para a seleção.
  setupIconGrid("amenity-icon-grid", "amenity-icon");
  setupIconGrid("edit-amenity-icon-grid", "edit-amenity-icon");

  // Corrige o espaçamento do ícone nos campos de pesquisa.
  // A aplicação de uma classe (ex: pl-12) pode não funcionar devido à especificidade
  // do CSS. A aplicação de um estilo inline garante que o espaçamento seja aplicado.
  const searchInputs = [
    document.querySelector(
      '#anunciantes-panel input[placeholder="Pesquisar..."]'
    ),
    document.querySelector(
      '#imoveis-panel input[placeholder="Pesquisar por título..."]'
    ),
    document.getElementById("amenity-search-input"),
  ];
  searchInputs.forEach(
    (input) => input && (input.style.paddingLeft = "2.75rem")
  );

  // Melhora a aparência dos inputs de ficheiro, escondendo o texto padrão.
  const fileInputs = [
    document.getElementById("add-advertiser-avatar"),
    document.getElementById("edit-advertiser-avatar"),
    document.getElementById("add-property-images"),
  ];

  fileInputs.forEach((input) => {
    if (input) {
      // Adiciona a classe 'text-transparent' do Tailwind para tornar o texto
      // "Nenhum ficheiro selecionado" invisível, resolvendo o problema visual.
      input.classList.add("text-transparent");
    }
  });

  document
    .getElementById("add-advertiser-form")
    ?.addEventListener("submit", handleNewAdvertiserSubmit);
  document
    .getElementById("edit-advertiser-form")
    ?.addEventListener("submit", handleEditAdvertiserSubmit);
  document
    .getElementById("edit-property-form")
    ?.addEventListener("submit", handleEditPropertySubmit);
  document
    .getElementById("add-amenity-form")
    ?.addEventListener("submit", handleNewAmenitySubmit);
  document
    .getElementById("edit-amenity-form")
    ?.addEventListener("submit", handleEditAmenitySubmit);
  document
    .getElementById("add-location-form")
    ?.addEventListener("submit", handleNewLocationSubmit);
  document
    .getElementById("amenity-search-input")
    ?.addEventListener("input", handleAmenitySearch);

  const addAvatarInput = document.getElementById("add-advertiser-avatar");
  const addAvatarPreview = document.getElementById("add-avatar-preview");
  if (addAvatarInput && addAvatarPreview) {
    addAvatarInput.addEventListener("change", () => {
      const file = addAvatarInput.files[0];
      if (file) addAvatarPreview.src = URL.createObjectURL(file);
    });
  }

  const editAvatarInput = document.getElementById("edit-advertiser-avatar");
  const editAvatarPreview = document.getElementById("edit-avatar-preview");
  if (editAvatarInput && editAvatarPreview) {
    editAvatarInput.addEventListener("change", () => {
      const file = editAvatarInput.files[0];
      if (file) editAvatarPreview.src = URL.createObjectURL(file);
    });
  }
}

// Lista de ícones relevantes para comodidades.
const amenityIcons = [
  "bi-house-door", // Varanda/Porta
  "bi-flower1", // Jardim
  "bi-display", // Sala de estar (TV)
  "bi-table", // Sala de jantar
  "bi-cup-straw", // Cozinha
  "bi-droplet", // Banheiro
  "bi-person-standing", // Quarto
  "bi-tree", // Quintal
  "bi-elevator", // Elevador
  "bi-stairs", // Escadas
  "bi-p-circle", // Estacionamento
  "bi-wifi", // Wi-Fi
  "bi-snow", // Ar condicionado
  "bi-water", // Piscina
  "bi-fire", // Aquecimento
  "bi-person-arms-up", // Ginásio
  "bi-shield-lock", // Segurança
  "bi-camera-video", // Câmera de segurança
  "bi-plug", // Eletricidade
  "bi-lightbulb", // Iluminação
  "bi-key", // Chave/Acesso
  "bi-car-front", // Garagem
];

// Constantes para a grelha de ícones expansível
const ICONS_PER_ROW = 12; // Corresponde a `md:grid-cols-12`
const INITIAL_ROWS = 2;
const ICONS_TO_SHOW_INITIALLY = ICONS_PER_ROW * INITIAL_ROWS;

/**
 * Popula as grelhas de ícones nos modais de comodidades.
 */
function populateIconGrids() {
  const gridConfigs = [
    { gridId: "amenity-icon-grid", containerId: "add-amenity-icon-container" },
    {
      gridId: "edit-amenity-icon-grid",
      containerId: "edit-amenity-icon-container",
    },
  ];

  gridConfigs.forEach(({ gridId, containerId }) => {
    const grid = document.getElementById(gridId);
    // Apenas a grelha é essencial. Se não existir, não fazemos nada.
    if (!grid) return;

    grid.innerHTML = ""; // Limpa ícones existentes
    amenityIcons.forEach((iconClass) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "amenity-icon-button bg-white/5 p-2 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors";
      button.dataset.iconClass = `bi ${iconClass}`;
      button.innerHTML = `<i class="bi ${iconClass} text-xl pointer-events-none"></i>`; // pointer-events-none no ícone para garantir que o clique seja no botão
      grid.appendChild(button);
    });

    // A lógica para expandir a lista só é adicionada se o container existir.
    // Isto torna o código mais robusto caso o HTML não tenha sido atualizado.
    const container = document.getElementById(containerId);
    if (container) {
      // Remove o botão "Ver mais" antigo para evitar duplicados
      const oldExpandButton = container.querySelector(".expand-icons-button");
      if (oldExpandButton) {
        oldExpandButton.remove();
      }

      // Adiciona o botão "Ver mais" se houver mais ícones do que o limite inicial
      if (amenityIcons.length > ICONS_TO_SHOW_INITIALLY) {
        const expandButton = document.createElement("button");
        expandButton.type = "button";
        expandButton.textContent = "Ver mais...";
        expandButton.className =
          "expand-icons-button text-blue-400 hover:text-blue-300 text-sm mt-2 w-full text-center";

        expandButton.addEventListener("click", () => {
          grid.classList.toggle("max-h-28");
          grid.classList.toggle("max-h-[500px]"); // Altura máxima para mostrar todos os ícones
          const isExpanded = grid.classList.contains("max-h-[500px]");
          expandButton.textContent = isExpanded ? "Ver menos" : "Ver mais...";
        });

        container.appendChild(expandButton);
      }
    }
  });
}

/**
 * Configura a lógica de clique para uma grelha de seleção de ícones.
 * @param {string} gridId - O ID da div que contém os botões de ícone.
 * @param {string} hiddenInputId - O ID do input hidden que armazenará o valor do ícone.
 */
function setupIconGrid(gridId, hiddenInputId) {
  const iconGrid = document.getElementById(gridId);
  if (!iconGrid) return;

  iconGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".amenity-icon-button");
    if (!button) return;

    // Limpa a seleção anterior
    iconGrid.querySelectorAll(".amenity-icon-button").forEach((btn) => {
      btn.classList.remove("bg-blue-600", "ring-2", "ring-blue-400");
      btn.classList.add("bg-white/5");
    });

    // Marca o botão clicado como ativo
    button.classList.add("bg-blue-600", "ring-2", "ring-blue-400");
    button.classList.remove("bg-white/5");

    document.getElementById(hiddenInputId).value = button.dataset.iconClass;
  });
}

// =================================================================
// =================================================================
// LÓGICA DE DADOS (COMODIDADES)
// =================================================================
async function loadComodidades(searchTerm = "") {
  const listContainer = document.getElementById("comodidades-list");
  listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Carregando comodidades...</div>`;
  try {
    let query = supabase
      .from("amenities")
      .select("*")
      .order("name", { ascending: true });

    if (searchTerm) {
      query = query.ilike("name", `%${searchTerm}%`);
    }

    const { data: amenities, error } = await query;

    if (error) throw error;

    listContainer.innerHTML = ""; // Limpa a lista antes de adicionar novos itens

    if (amenities.length === 0) {
      listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Nenhuma comodidade encontrada.</div>`;
      return;
    }

    amenities.forEach((amenity) => {
      const amenityElement = document.createElement("div");
      amenityElement.className =
        "bg-white/5 p-4 rounded-lg flex justify-between items-center";

      const nameAndIcon = `
        <div class="flex items-center space-x-4">
          <i class="${
            amenity.icon || "bi-question-circle"
          } text-blue-400 text-xl w-6 text-center"></i>
          <span class="font-semibold">${amenity.name}</span>
        </div>`;

      const buttonContainer = document.createElement("div");
      buttonContainer.className = "flex items-center space-x-2";

      const editButton = document.createElement("button");
      editButton.className =
        "p-2 rounded-lg hover:bg-white/20 transition-colors";
      editButton.title = "Editar";
      editButton.dataset.id = amenity.id;
      editButton.dataset.name = amenity.name;
      editButton.dataset.icon = amenity.icon;
      editButton.innerHTML = `<i class="bi bi-pencil-fill text-yellow-400 w-4 h-4"></i>`;
      editButton.addEventListener("click", handleEditAmenityClick);

      const deleteButton = document.createElement("button");
      deleteButton.className =
        "p-2 rounded-lg hover:bg-white/20 transition-colors";
      deleteButton.title = "Excluir";
      deleteButton.dataset.id = amenity.id;
      deleteButton.dataset.name = amenity.name;
      deleteButton.innerHTML = `<i class="bi bi-trash-fill text-red-500 w-4 h-4"></i>`;
      deleteButton.addEventListener("click", handleDeleteAmenityClick);

      buttonContainer.appendChild(editButton);
      buttonContainer.appendChild(deleteButton);

      amenityElement.innerHTML = nameAndIcon;
      amenityElement.appendChild(buttonContainer);
      listContainer.appendChild(amenityElement);
    });
  } catch (error) {
    console.error("Erro ao buscar comodidades:", error);
    listContainer.innerHTML = `<div class="p-4 text-center text-red-500">Erro ao carregar comodidades: ${error.message}</div>`;
  }
}

function handleAmenitySearch(event) {
  const searchTerm = event.target.value;
  loadComodidades(searchTerm);
}

async function handleNewAmenitySubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const newAmenity = { name: formData.get("name"), icon: formData.get("icon") };
  if (!newAmenity.name) {
    showToast("O nome da comodidade é obrigatório.", true);
    return;
  }
  if (!newAmenity.icon) {
    showToast("Por favor, selecione um ícone para a comodidade.", true);
    return;
  }
  const { error } = await supabase.from("amenities").insert([newAmenity]);
  if (error) {
    showToast(`Erro ao criar comodidade: ${error.message}`, true);
  } else {
    showToast("Comodidade criada com sucesso!");
    form.reset();
    // Reseta a seleção visual dos ícones
    document.querySelectorAll(".amenity-icon-button").forEach((btn) => {
      btn.classList.remove("bg-blue-600");
      btn.classList.add("bg-white/5");
    });
    loadComodidades();
  }
}

function handleEditAmenityClick(event) {
  const button = event.currentTarget;
  const { id, name, icon } = button.dataset;

  // Validação para garantir que o modal e seus campos existem no HTML.
  // Isto previne o erro "Cannot set properties of null".
  const modalId = "edit-amenity-modal";
  const idInput = document.getElementById("edit-amenity-id");
  const nameInput = document.getElementById("edit-amenity-name");
  const iconInput = document.getElementById("edit-amenity-icon");
  const iconGrid = document.getElementById("edit-amenity-icon-grid");

  if (!idInput || !nameInput || !iconInput || !iconGrid) {
    const missing = [
      !idInput ? "edit-amenity-id" : null,
      !nameInput ? "edit-amenity-name" : null,
      !iconInput ? "edit-amenity-icon" : null,
      !iconGrid ? "edit-amenity-icon-grid" : null,
    ].filter(Boolean);
    const errorMessage = `O modal de edição não pode ser aberto porque os seguintes elementos não foram encontrados no HTML: ${missing.join(
      ", "
    )}. Verifique se o modal com ID '${modalId}' e os seus campos existem no seu ficheiro HTML.`;
    console.error(errorMessage);
    showToast("Erro: A interface de edição não pôde ser aberta.", true);
    return;
  }

  // Preenche o formulário de edição
  idInput.value = id;
  nameInput.value = name;
  iconInput.value = icon;

  // Atualiza a seleção visual do ícone no modal de edição
  iconGrid.querySelectorAll(".amenity-icon-button").forEach((btn) => {
    btn.classList.remove("bg-blue-600", "ring-2", "ring-blue-400");
    btn.classList.add("bg-white/5");
    if (btn.dataset.iconClass === icon) {
      btn.classList.add("bg-blue-600", "ring-2", "ring-blue-400");
      btn.classList.remove("bg-white/5");
      // Garante que o ícone selecionado esteja visível se a lista estiver recolhida
      btn.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  toggleModal(modalId, true);
}

async function handleEditAmenitySubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const amenityId = formData.get("id");
  const updatedAmenity = {
    name: formData.get("name"),
    icon: formData.get("icon"),
  };

  if (!updatedAmenity.name || !updatedAmenity.icon) {
    showToast("O nome e o ícone da comodidade são obrigatórios.", true);
    return;
  }

  const { error } = await supabase
    .from("amenities")
    .update(updatedAmenity)
    .eq("id", amenityId);
  if (error) {
    showToast(`Erro ao atualizar comodidade: ${error.message}`, true);
  } else {
    showToast("Comodidade atualizada com sucesso!");
    toggleModal("edit-amenity-modal", false);
    loadComodidades();
  }
}

function handleDeleteAmenityClick(event) {
  const button = event.currentTarget;
  const amenityId = button.dataset.id;
  const amenityName = button.dataset.name;

  showConfirmation(
    `Tem a certeza que deseja excluir a comodidade "${amenityName}"?`,
    async () => {
      const { error } = await supabase
        .from("amenities")
        .delete()
        .eq("id", amenityId);
      if (error) {
        showToast(`Erro ao excluir comodidade: ${error.message}`, true);
      } else {
        showToast(`Comodidade "${amenityName}" excluída com sucesso.`);
        loadComodidades();
      }
    }
  );
}

// =================================================================
// LÓGICA DE DADOS (LOCALIZAÇÃO)
// =================================================================

const INITIAL_LOCATIONS_LIMIT = 5; // Define o número de itens a serem exibidos inicialmente.

async function loadLocalizacoes() {
  const listContainer = document.getElementById("locations-list");
  listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Carregando localizações...</div>`;
  try {
    const { data: locations, error } = await supabase
      .from("locations")
      .select("*")
      .order("city", { ascending: true })
      .order("neighborhood", { ascending: true, nullsFirst: true });
    if (error) throw error;

    listContainer.innerHTML = ""; // Limpa a lista

    if (locations.length === 0) {
      listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Nenhuma localização encontrada.</div>`;
      return;
    }

    locations.forEach((location, index) => {
      const locationElement = document.createElement("div");
      locationElement.className =
        "bg-white/5 p-4 rounded-lg flex justify-between items-center";

      // Se o item estiver além do limite inicial, adiciona classes para escondê-lo.
      if (index >= INITIAL_LOCATIONS_LIMIT) {
        locationElement.classList.add("hidden", "extra-location-item");
      }

      const nameAndIcon = `
        <div class="flex items-center space-x-4">
          <i class="fas fa-map-marker-alt text-green-400 text-xl w-6 text-center"></i>
          <div>
            <p class="font-semibold">${location.city}</p>
            <p class="text-sm text-gray-400">${
              location.neighborhood || "Cidade (registo principal)"
            }</p>
          </div>
        </div>`;

      const deleteButton = document.createElement("button");
      deleteButton.className =
        "p-2 rounded-lg hover:bg-white/20 transition-colors";
      deleteButton.title = "Excluir";
      deleteButton.dataset.id = location.id;
      deleteButton.dataset.city = location.city;
      deleteButton.dataset.neighborhood = location.neighborhood || "";
      deleteButton.innerHTML = `<i class="fas fa-trash-alt text-red-500 w-4 h-4"></i>`;
      deleteButton.addEventListener("click", handleDeleteLocationClick);

      locationElement.innerHTML = nameAndIcon;
      locationElement.appendChild(deleteButton);
      listContainer.appendChild(locationElement);
    });

    // Adiciona o botão "Ver mais" se a lista for maior que o limite.
    if (locations.length > INITIAL_LOCATIONS_LIMIT) {
      const expandButton = document.createElement("button");
      expandButton.textContent = `Ver mais ${
        locations.length - INITIAL_LOCATIONS_LIMIT
      } locais...`;
      expandButton.className =
        "text-blue-400 hover:text-blue-300 text-sm mt-4 w-full text-center font-semibold";
      expandButton.dataset.expanded = "false";

      expandButton.addEventListener("click", () => {
        const isExpanded = expandButton.dataset.expanded === "true";
        const extraItems = listContainer.querySelectorAll(
          ".extra-location-item"
        );

        extraItems.forEach((item) =>
          item.classList.toggle("hidden", isExpanded)
        );

        const newExpandedState = !isExpanded;
        expandButton.dataset.expanded = newExpandedState.toString();
        expandButton.textContent = newExpandedState
          ? "Ver menos"
          : `Ver mais ${locations.length - INITIAL_LOCATIONS_LIMIT} locais...`;
      });

      listContainer.appendChild(expandButton);
    }
  } catch (error) {
    console.error("Erro ao buscar localizações:", error);
    listContainer.innerHTML = `<div class="p-4 text-center text-red-500">Erro ao carregar localizações: ${error.message}</div>`;
  }
}

async function handleNewLocationSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);

  const city = formData.get("city")?.trim();
  const neighborhood = formData.get("neighborhood")?.trim() || null;

  // Validação para garantir que a cidade não está vazia.
  if (!city) {
    showToast("O nome da cidade é obrigatório.", true);
    return;
  }

  const newLocation = {
    city: city,
    neighborhood: neighborhood,
  };
  const { error } = await supabase.from("locations").insert([newLocation]);
  if (error) {
    showToast(`Erro ao criar localização: ${error.message}`, true);
  } else {
    showToast("Localização criada com sucesso!");
    form.reset();
    loadLocalizacoes();
  }
}

function handleDeleteLocationClick(event) {
  const button = event.currentTarget;
  const { id, city, neighborhood } = button.dataset;
  const locationName = neighborhood ? `${neighborhood}, ${city}` : city;

  showConfirmation(
    `Tem a certeza que deseja excluir a localização "${locationName}"?`,
    async () => {
      const { error } = await supabase.from("locations").delete().eq("id", id);
      if (error) {
        showToast(`Erro ao excluir localização: ${error.message}`, true);
      } else {
        showToast(`Localização "${locationName}" excluída com sucesso.`);
        loadLocalizacoes();
      }
    }
  );
}

// =================================================================
// NAVEGAÇÃO
// =================================================================
function setupNavigation() {
  const sidebarButtons = document.querySelectorAll(".sidebar-button");
  sidebarButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const view = this.dataset.view;
      switchView(view);
    });
  });
}

function switchView(view) {
  document.querySelectorAll(".panel-content").forEach((panel) => {
    panel.classList.add("hidden");
  });
  const activePanel = document.getElementById(`${view}-panel`);
  if (activePanel) {
    activePanel.classList.remove("hidden");
  }
  document.querySelectorAll(".sidebar-button").forEach((button) => {
    button.classList.remove("active");
    if (button.dataset.view === view) {
      button.classList.add("active");
    }
  });

  const viewLoaders = {
    principal: loadImoveis,
    imoveis: loadImoveis,
    anunciantes: loadAnunciantes,
    comodidades: loadComodidades,
    localizacao: loadLocalizacoes,
  };

  const loader = viewLoaders[view];
  if (loader) {
    (async () => {
      try {
        await loader();
      } catch (error) {
        console.error(
          `[DataLoader] Failed to load data for view '${view}':`,
          error
        );
      }
    })();
  }
}

// =================================================================
// FUNÇÕES GLOBAIS (para onclick)
// =================================================================
window.viewImovel = viewImovel;
window.editImovel = editImovel;
window.approveProperty = approveProperty;
window.rejectProperty = rejectProperty;
window.deletePropertyImage = deletePropertyImage;
window.setPrimaryImage = setPrimaryImage;
window.updatePropertyStatus = updatePropertyStatus;
window.editAnunciante = editAnunciante;
window.toggleAdvertiserStatus = toggleAdvertiserStatus;
window.deleteAdvertiser = deleteAdvertiser;
window.openNewAdvertiserModal = () => toggleModal("add-advertiser-modal", true);
window.toggleModal = toggleModal;

// Disponibiliza as funções de utilidade globalmente para que outros módulos possam usá-las
window.showToast = showToast;
window.formatDate = formatDate;
window.uploadFile = uploadFile;
window.deleteFile = deleteFile;
window.showConfirmation = showConfirmation;
window.getStatusColor = getStatusColor;
window.formatPrice = formatPrice;
window.approveProperty = approveProperty;
window.updatePropertyStatus = updatePropertyStatus;
window.rejectProperty = rejectProperty;
window.setPrimaryImage = setPrimaryImage;
