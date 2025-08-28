import { supabase } from "../../scripts/supabase.js";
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
  try {
    if (!supabase) {
      throw new Error(
        "Supabase client não inicializado. Verifique 'src/scripts/supabase.js'."
      );
    }
    setupNavigation();
    setupModals();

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

let isConfirmationVisible = false;
let allProperties = []; // Armazena a lista completa de imóveis para atualizações da UI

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

  // Configura a pesquisa em tempo real para anunciantes
  const advertiserSearchInput = document.querySelector(
    '#anunciantes-panel input[placeholder="Pesquisar..."]'
  );
  if (advertiserSearchInput) {
    advertiserSearchInput.addEventListener("input", handleAdvertiserSearch);
  }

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
    .getElementById("add-location-form")
    ?.addEventListener("submit", handleNewLocationSubmit);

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

// =================================================================
// LÓGICA DE DADOS (IMÓVEIS)
// =================================================================
async function loadImoveis() {
  const { data: properties, error } = await supabase
    .from("properties")
    .select(
      `*, advertiser:advertisers(name), images:property_images(image_url, is_primary)`
    )
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Erro ao buscar imóveis:", error);
    showToast(`Erro ao carregar imóveis: ${error.message}`, true);
    return;
  }
  // Armazena a lista completa para atualizações rápidas da UI
  allProperties = properties;

  displayImoveis(properties);
  updateStats(properties);
  displayPendingProperties(properties);
}

function displayImoveis(properties) {
  const tableBody = document.getElementById("imoveis-table");
  if (!properties || properties.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-gray-400">Nenhum imóvel encontrado</td></tr>`;
    return;
  }
  tableBody.innerHTML = properties.map(propertyToHtml).join("");
}

function propertyToHtml(property) {
  const primaryImage =
    property.images.find((img) => img.is_primary)?.image_url ||
    property.images[0]?.image_url ||
    "https://placehold.co/60x40/2D3748/FFFFFF?text=Img";
  return `
    <tr id="property-row-${
      property.id
    }" class="border-b border-white/5 hover:bg-white/5 cursor-pointer" onclick="window.viewImovel('${
    property.id
  }')">
      <td class="p-4"><img src="${primaryImage}" class="w-15 h-10 object-cover rounded-md" alt="${
    property.title
  }"/></td>
      <td class="p-4 font-semibold">${property.title}</td>
      <td class="p-4"><span class="px-3 py-1 rounded-full text-xs ${getStatusColor(
        property.status
      )}" data-status-badge>${
    property.status.charAt(0).toUpperCase() + property.status.slice(1)
  }</span></td>
      <td class="p-4">${formatDate(property.created_at)}</td>
      <td class="p-4 text-right" onclick="event.stopPropagation();">
        <div class="flex justify-end items-center space-x-2">
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'ativo')" title="Aprovar" class="px-3 py-1 text-sm font-medium text-green-400 bg-green-900/50 rounded-full hover:bg-green-900/80 transition-colors">Aprovar</button>
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'rejeitado')" title="Reprovar" class="px-3 py-1 text-sm font-medium text-red-400 bg-red-900/50 rounded-full hover:bg-red-900/80 transition-colors">Reprovar</button>
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'pendente')" title="Tornar Pendente" class="px-3 py-1 text-sm font-medium text-orange-400 bg-yellow-900/50 rounded-full hover:bg-yellow-900/80 transition-colors">Pendente</button>
        </div>
      </td>
    </tr>`;
}

async function updateStats(properties) {
  document.getElementById("total-imoveis").textContent = properties.length;
  document.getElementById("total-pendentes").textContent = properties.filter(
    (p) => p.status === "pendente"
  ).length;
  const { count, error } = await supabase
    .from("advertisers")
    .select("*", { count: "exact", head: true });
  if (!error) {
    document.getElementById("total-anunciantes").textContent = count ?? 0;
  }
}

function displayPendingProperties(properties) {
  const pendingProperties = properties
    .filter((p) => p.status === "pendente")
    .slice(0, 5);
  const tableBody = document.getElementById("pending-properties-table");
  if (pendingProperties.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-gray-400">Nenhum anúncio pendente</td></tr>`;
    return;
  }
  tableBody.innerHTML = pendingProperties.map(pendingPropertyToHtml).join("");
}

function pendingPropertyToHtml(property) {
  const primaryImage =
    property.images.find((img) => img.is_primary)?.image_url ||
    property.images[0]?.image_url ||
    "https://placehold.co/60x40/2D3748/FFFFFF?text=Img";
  const advertiserName = property.advertiser ? property.advertiser.name : "N/A";
  return `
    <tr class="border-b border-white/5">
      <td class="p-4">
        <div class="flex items-center space-x-3">
          <img src="${primaryImage}" class="w-15 h-10 object-cover rounded-md"/>
          <span class="font-semibold">${property.title}</span>
        </div>
      </td>
      <td class="p-4">${advertiserName}</td>
      <td class="p-4">${formatDate(property.created_at)}</td>
      <td class="p-4 text-right">
        <div class="flex justify-end space-x-2">
          <button onclick="window.approveProperty('${
            property.id
          }')" class="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm">Aprovar</button>
          <button onclick="window.rejectProperty('${
            property.id
          }')" class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm">Rejeitar</button>
        </div>
      </td>
    </tr>`;
}

async function updatePropertyStatus(id, newStatus) {
  const { error } = await supabase
    .from("properties")
    .update({ status: newStatus })
    .eq("id", id);
  if (error) {
    showToast(`Erro ao atualizar imóvel: ${error.message}`, true);
  } else {
    showToast(`Imóvel foi atualizado para '${newStatus}' com sucesso.`);

    // Atualiza o status do imóvel na lista local
    const propertyIndex = allProperties.findIndex((p) => p.id === id);
    if (propertyIndex !== -1) {
      allProperties[propertyIndex].status = newStatus;
    }

    // Re-renderiza os componentes da UI a partir dos dados locais, sem recarregar do banco.
    // Isto é rápido e mantém a consistência em todo o painel.
    displayImoveis(allProperties);
    updateStats(allProperties);
    displayPendingProperties(allProperties);
  }
}

async function editImovel(id) {
  try {
    const { data: property, error } = await supabase
      .from("properties")
      .select("*, images:property_images(*)")
      .eq("id", id)
      .single();
    if (error) throw error;
    document.getElementById("edit-property-id").value = property.id;
    document.getElementById("edit-property-title").value = property.title;
    document.getElementById("edit-property-price").value = property.price;
    document.getElementById("edit-property-type").value = property.type;
    document.getElementById("edit-property-description").value =
      property.description || "";
    const imagesGrid = document.getElementById("current-images-grid");
    imagesGrid.innerHTML = property.images
      .map(
        (img) => `
      <div class="relative group" id="image-container-${img.id}">
        <img src="${img.image_url}" class="w-full h-24 object-cover rounded-md">
        <button type="button" onclick="window.deletePropertyImage('${img.id}', '${img.image_url}')" class="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" title="Apagar Imagem">
          <i class="fas fa-times text-xs"></i>
        </button>
      </div>`
      )
      .join("");
    toggleModal("edit-property-modal", true);
  } catch (error) {
    showToast(`Erro ao carregar dados do imóvel: ${error.message}`, true);
  }
}

async function handleEditPropertySubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const propertyId = formData.get("id");
  const imageFiles = formData.getAll("images");
  const updatedProperty = {
    title: formData.get("title"),
    price: formData.get("price"),
    type: formData.get("type"),
    description: formData.get("description"),
  };

  const submitButton = form.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.innerHTML;
  submitButton.disabled = true;
  submitButton.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i>A Salvar...`;

  try {
    showToast("A salvar alterações...");
    await supabase
      .from("properties")
      .update(updatedProperty)
      .eq("id", propertyId)
      .throwOnError();
    if (imageFiles.length > 0 && imageFiles[0].size > 0) {
      showToast("A carregar novas imagens...");
      const uploadPromises = imageFiles.map((file) =>
        uploadFile("property-images", file)
      );
      const imageUrls = await Promise.all(uploadPromises);
      const newImagesData = imageUrls.map((url) => ({
        property_id: propertyId,
        image_url: url,
      }));
      await supabase
        .from("property_images")
        .insert(newImagesData)
        .throwOnError();
    }
    showToast("Imóvel atualizado com sucesso!");
    toggleModal("edit-property-modal", false);
    loadImoveis();
  } catch (error) {
    showToast(`Erro ao salvar imóvel: ${error.message}`, true);
    console.error("Erro detalhado ao salvar imóvel:", error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

async function deletePropertyImage(imageId, imageUrl) {
  if (!confirm("Tem a certeza que deseja apagar esta imagem?")) return;
  try {
    await deleteFile("property-images", imageUrl);
    await supabase
      .from("property_images")
      .delete()
      .eq("id", imageId)
      .throwOnError();
    document.getElementById(`image-container-${imageId}`)?.remove();
    showToast("Imagem apagada com sucesso.");
  } catch (error) {
    showToast(`Erro ao apagar imagem: ${error.message}`, true);
  }
}

// =================================================================
// LÓGICA DE DADOS (COMODIDADES)
// =================================================================
async function loadComodidades() {
  const listContainer = document.getElementById("comodidades-list");
  listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Carregando comodidades...</div>`;
  try {
    const { data: amenities, error } = await supabase
      .from("amenities")
      .select("*")
      .order("name", { ascending: true });
    if (error) throw error;
    if (amenities.length === 0) {
      listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Nenhuma comodidade encontrada.</div>`;
      return;
    }
    listContainer.innerHTML = amenities
      .map(
        (amenity) => `
      <div class="bg-white/5 p-4 rounded-lg flex justify-between items-center">
        <div class="flex items-center space-x-4">
          <i class="${
            amenity.icon || "fas fa-check-square"
          } text-blue-400 text-xl w-6 text-center"></i>
          <span class="font-semibold">${amenity.name}</span>
        </div>
        <button onclick="window.deleteAmenity('${
          amenity.id
        }', '${amenity.name.replace(
          /'/g,
          "\\'"
        )}')" class="p-2 rounded-lg hover:bg-white/20 transition-colors" title="Excluir">
          <i class="fas fa-trash-alt text-red-500 w-4 h-4"></i>
        </button>
      </div>`
      )
      .join("");
  } catch (error) {
    console.error("Erro ao buscar comodidades:", error);
    listContainer.innerHTML = `<div class="p-4 text-center text-red-500">Erro ao carregar comodidades: ${error.message}</div>`;
  }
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
  const { error } = await supabase.from("amenities").insert([newAmenity]);
  if (error) {
    showToast(`Erro ao criar comodidade: ${error.message}`, true);
  } else {
    showToast("Comodidade criada com sucesso!");
    form.reset();
    loadComodidades();
  }
}

async function deleteAmenity(id, name) {
  if (confirm(`Tem a certeza que deseja excluir a comodidade "${name}"?`)) {
    const { error } = await supabase.from("amenities").delete().eq("id", id);
    if (error) {
      showToast(`Erro ao excluir comodidade: ${error.message}`, true);
    } else {
      showToast(`Comodidade "${name}" excluída com sucesso.`);
      loadComodidades();
    }
  }
}

// =================================================================
// LÓGICA DE DADOS (LOCALIZAÇÃO)
// =================================================================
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
    if (locations.length === 0) {
      listContainer.innerHTML = `<div class="p-4 text-center text-gray-400">Nenhuma localização encontrada.</div>`;
      return;
    }
    listContainer.innerHTML = locations
      .map((location) => {
        const escapedCity = location.city.replace(/'/g, "\\'");
        const escapedNeighborhood = (location.neighborhood || "").replace(
          /'/g,
          "\\'"
        );
        return `
      <div class="bg-white/5 p-4 rounded-lg flex justify-between items-center">
        <div class="flex items-center space-x-4">
          <i class="fas fa-map-marker-alt text-green-400 text-xl w-6 text-center"></i>
          <div>
            <p class="font-semibold">${location.city}</p>
            <p class="text-sm text-gray-400">${
              location.neighborhood || "Cidade (registo principal)"
            }</p>
          </div>
        </div>
        <button onclick="window.deleteLocation('${
          location.id
        }', '${escapedCity}', '${escapedNeighborhood}')" class="p-2 rounded-lg hover:bg-white/20 transition-colors" title="Excluir">
          <i class="fas fa-trash-alt text-red-500 w-4 h-4"></i>
        </button>
      </div>`;
      })
      .join("");
  } catch (error) {
    console.error("Erro ao buscar localizações:", error);
    listContainer.innerHTML = `<div class="p-4 text-center text-red-500">Erro ao carregar localizações: ${error.message}</div>`;
  }
}

async function handleNewLocationSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const newLocation = {
    city: formData.get("city"),
    neighborhood: formData.get("neighborhood") || null,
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

async function deleteLocation(id, city, neighborhood) {
  const locationName = neighborhood ? `${neighborhood}, ${city}` : city;
  if (
    confirm(`Tem a certeza que deseja excluir a localização "${locationName}"?`)
  ) {
    const { error } = await supabase.from("locations").delete().eq("id", id);
    if (error) {
      showToast(`Erro ao excluir localização: ${error.message}`, true);
    } else {
      showToast(`Localização "${locationName}" excluída com sucesso.`);
      loadLocalizacoes();
    }
  }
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
window.viewImovel = (id) => {
  window.open(`../pages/detalhes.html?id=${id}`, "_blank");
};
window.editImovel = editImovel;
window.approveProperty = (id) => updatePropertyStatus(id, "ativo");
window.rejectProperty = (id) => updatePropertyStatus(id, "rejeitado");
window.deletePropertyImage = deletePropertyImage;
window.editAnunciante = editAnunciante;
window.toggleAdvertiserStatus = toggleAdvertiserStatus;
window.deleteAdvertiser = deleteAdvertiser;
window.deleteAmenity = deleteAmenity;
window.deleteLocation = deleteLocation;
window.openNewAdvertiserModal = () => toggleModal("add-advertiser-modal", true);
window.toggleModal = toggleModal;

// Disponibiliza as funções de utilidade globalmente para que outros módulos possam usá-las
window.showToast = showToast;
window.formatDate = formatDate;
window.uploadFile = uploadFile;
window.deleteFile = deleteFile;
window.showConfirmation = showConfirmation;
window.getStatusColor = getStatusColor;
window.updatePropertyStatus = updatePropertyStatus;
