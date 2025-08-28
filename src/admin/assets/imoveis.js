import { supabase } from "../../scripts/supabase.js";

// --- Module-level state for properties ---
let allProperties = [];
window.currentPropertyPage = 1; // Use window scope for onclick handlers
const propertiesPerPage = 8; // You can adjust this value

// --- Main data loading function ---
export async function loadImoveis() {
  const { data: properties, error } = await supabase
    .from("properties")
    .select(
      `*, advertiser:advertisers(name), images:property_images(image_url, is_primary)`
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar imóveis:", error);
    window.showToast(`Erro ao carregar imóveis: ${error.message}`, true);
    return;
  }

  allProperties = properties;
  window.currentPropertyPage = 1; // Reset to the first page

  const searchInput = document.querySelector(
    '#imoveis-panel input[placeholder="Pesquisar por título..."]'
  );
  if (searchInput) searchInput.value = "";

  displayCurrentPage();
  updateStats(allProperties);
  displayPendingProperties(allProperties);
}

// --- Pagination and Rendering Logic ---

function displayCurrentPage() {
  const searchInput = document.querySelector(
    '#imoveis-panel input[placeholder="Pesquisar por título..."]'
  );
  const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";

  const filteredProperties = allProperties.filter((property) =>
    property.title.toLowerCase().includes(searchTerm)
  );

  const from = (window.currentPropertyPage - 1) * propertiesPerPage;
  const to = from + propertiesPerPage;
  const paginatedProperties = filteredProperties.slice(from, to);

  displayImoveis(paginatedProperties);
  updatePaginationUI(filteredProperties);
}

function displayImoveis(properties) {
  const tableBody = document.getElementById("imoveis-table");
  if (!properties || properties.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-gray-400">Nenhum imóvel encontrado</td></tr>`;
    return;
  }
  tableBody.innerHTML = properties.map(propertyToHtml).join("");
}

function updatePaginationUI(filteredProperties) {
  const totalItems = filteredProperties.length;
  const totalPages = Math.ceil(totalItems / propertiesPerPage);
  const pageInfo = document.querySelector("#imoveis-panel #page-info");
  const prevButton = document.querySelector("#imoveis-panel #prev-page-button");
  const nextButton = document.querySelector("#imoveis-panel #next-page-button");
  const paginationContainer = prevButton?.parentElement;

  if (!paginationContainer) return;

  if (totalPages > 1) {
    paginationContainer.style.display = "flex";
    pageInfo.textContent = `Página ${window.currentPropertyPage} de ${totalPages}`;
    prevButton.disabled = window.currentPropertyPage === 1;
    nextButton.disabled = window.currentPropertyPage >= totalPages;
  } else {
    paginationContainer.style.display = "none";
  }
}

export function goToPropertiesPage(page) {
  const searchInput = document.querySelector(
    '#imoveis-panel input[placeholder="Pesquisar por título..."]'
  );
  const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
  const totalFiltered = allProperties.filter((p) =>
    p.title.toLowerCase().includes(searchTerm)
  ).length;
  const totalPages = Math.ceil(totalFiltered / propertiesPerPage);

  if (page < 1 || page > totalPages) return;

  window.currentPropertyPage = page;
  displayCurrentPage();
}

// --- Search Logic ---

export function handlePropertySearch() {
  window.currentPropertyPage = 1; // Reset to the first page when searching
  displayCurrentPage();
}

// --- HTML Templates ---

function propertyToHtml(property) {
  const primaryImage =
    property.images.find((img) => img.is_primary)?.image_url ||
    property.images[0]?.image_url ||
    "https://placehold.co/60x40/2D3748/FFFFFF?text=Img";

  const isAtivo = property.status === "ativo";
  const isRejeitado = property.status === "rejeitado";
  const isPendente = property.status === "pendente";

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
      <td class="p-4"><span class="px-3 py-1 rounded-full text-xs ${window.getStatusColor(
        property.status
      )}" data-status-badge>${
    property.status.charAt(0).toUpperCase() + property.status.slice(1)
  }</span></td>
      <td class="p-4">${window.formatDate(property.created_at)}</td>
      <td class="p-4 text-right" onclick="event.stopPropagation();">
        <div class="flex justify-end items-center space-x-2">
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'ativo')" title="Aprovar" class="px-3 py-1 text-sm font-medium text-green-400 bg-green-900/50 rounded-full hover:bg-green-900/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" ${
    isAtivo ? "disabled" : ""
  }>Aprovar</button>
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'rejeitado')" title="Reprovar" class="px-3 py-1 text-sm font-medium text-red-400 bg-red-900/50 rounded-full hover:bg-red-900/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" ${
    isRejeitado ? "disabled" : ""
  }>Reprovar</button>
            <button onclick="window.updatePropertyStatus('${
              property.id
            }', 'pendente')" title="Tornar Pendente" class="px-3 py-1 text-sm font-medium text-orange-400 bg-yellow-900/50 rounded-full hover:bg-yellow-900/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" ${
    isPendente ? "disabled" : ""
  }>Pendente</button>
        </div>
      </td>
    </tr>`;
}

// --- Other Property-related Functions ---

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
      <td class="p-4">${window.formatDate(property.created_at)}</td>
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

export async function updatePropertyStatus(id, newStatus) {
  const { error } = await supabase
    .from("properties")
    .update({ status: newStatus })
    .eq("id", id);
  if (error) {
    window.showToast(`Erro ao atualizar imóvel: ${error.message}`, true);
  } else {
    window.showToast(`Imóvel foi atualizado para '${newStatus}' com sucesso.`);

    const propertyIndex = allProperties.findIndex((p) => p.id === id);
    if (propertyIndex !== -1) {
      allProperties[propertyIndex].status = newStatus;
    }

    displayCurrentPage();
    updateStats(allProperties);
    displayPendingProperties(allProperties);
  }
}

export async function editImovel(id) {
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
      .map((img) => {
        const isPrimary = img.is_primary;
        const starIcon = isPrimary
          ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5"><path fill-rule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.007z" clip-rule="evenodd" /></svg>`
          : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.31h5.418a.562.562 0 01.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988H11.003a.563.563 0 00.475-.31l2.125-5.11z" /></svg>`;
        const trashIcon = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>`;

        return `
          <div class="relative group" id="image-container-${img.id}">
            <img src="${
              img.image_url
            }" class="w-full h-24 object-cover rounded-md">
            <div class="absolute top-1 right-1 flex items-center space-x-1 bg-black/40 p-1 rounded-full">
                <button type="button" onclick="window.setPrimaryImage('${
                  property.id
                }', '${img.id}')" class="p-1 rounded-full ${
          isPrimary ? "text-yellow-400" : "text-white/70 hover:text-yellow-400"
        } transition-colors" title="Definir como principal">
                    ${starIcon}
                </button>
                <button type="button" onclick="window.deletePropertyImage('${
                  img.id
                }', '${
          img.image_url
        }')" class="p-1 rounded-full text-white/70 hover:text-red-500 transition-colors" title="Apagar Imagem">
                    ${trashIcon}
                </button>
            </div>
          </div>`;
      })
      .join("");
    window.toggleModal("edit-property-modal", true);
  } catch (error) {
    window.showToast(
      `Erro ao carregar dados do imóvel: ${error.message}`,
      true
    );
  }
}

export async function handleEditPropertySubmit(event) {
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
    window.showToast("A salvar alterações...");
    await supabase
      .from("properties")
      .update(updatedProperty)
      .eq("id", propertyId)
      .throwOnError();
    if (imageFiles.length > 0 && imageFiles[0].size > 0) {
      window.showToast("A carregar novas imagens...");
      const uploadPromises = imageFiles.map((file) =>
        window.uploadFile("property-images", file)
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
    window.showToast("Imóvel atualizado com sucesso!");
    window.toggleModal("edit-property-modal", false);
    loadImoveis();
  } catch (error) {
    window.showToast(`Erro ao salvar imóvel: ${error.message}`, true);
    console.error("Erro detalhado ao salvar imóvel:", error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

export async function deletePropertyImage(imageId, imageUrl) {
  if (!confirm("Tem a certeza que deseja apagar esta imagem?")) return;
  try {
    await window.deleteFile("property-images", imageUrl);
    await supabase
      .from("property_images")
      .delete()
      .eq("id", imageId)
      .throwOnError();
    document.getElementById(`image-container-${imageId}`)?.remove();
    window.showToast("Imagem apagada com sucesso.");
  } catch (error) {
    window.showToast(`Erro ao apagar imagem: ${error.message}`, true);
  }
}

export const viewImovel = (id) => {
  window.open(`../pages/detalhes.html?id=${id}`, "_blank");
};

export const approveProperty = (id) => updatePropertyStatus(id, "ativo");

export const rejectProperty = (id) => updatePropertyStatus(id, "rejeitado");

export async function setPrimaryImage(propertyId, imageId) {
  window.showToast("A definir imagem principal...");
  try {
    // Chama a função da base de dados que criámos
    const { error } = await supabase.rpc("set_primary_image", {
      property_id_to_update: propertyId,
      image_id_to_set: imageId,
    });

    if (error) throw error;

    window.showToast("Imagem principal definida com sucesso!");

    // Atualiza a UI para refletir a mudança sem recarregar a página inteira
    // 1. Recarrega o conteúdo do modal para mostrar a estrela atualizada
    await editImovel(propertyId);
    // 2. Recarrega a lista de imóveis para mostrar a nova imagem principal na tabela
    await loadImoveis();
  } catch (error) {
    window.showToast(
      `Erro ao definir imagem principal: ${error.message}`,
      true
    );
    console.error("Erro detalhado ao definir imagem principal:", error);
  }
}
