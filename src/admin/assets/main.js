import { supabase } from "../../scripts/supabase.js";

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
  displayImoveis(properties);
  updateStats(properties);
  displayPendingProperties(properties);
}

function displayImoveis(properties) {
  const tableBody = document.getElementById("imoveis-table");
  if (!properties || properties.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-gray-400">Nenhum imóvel encontrado</td></tr>`;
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
    <tr class="border-b border-white/5 hover:bg-white/5">
      <td class="p-4"><img src="${primaryImage}" class="w-15 h-10 object-cover rounded-md" alt="${
    property.title
  }"/></td>
      <td class="p-4 font-semibold">${property.title}</td>
      <td class="p-4">${property.type}</td>
      <td class="p-4 font-bold text-green-400">${formatPrice(
        property.price
      )} Kz</td>
      <td class="p-4"><span class="px-3 py-1 rounded-full text-xs ${getStatusColor(
        property.status
      )}">${property.status}</span></td>
      <td class="p-4">${formatDate(property.created_at)}</td>
      <td class="p-4 text-right">
        <div class="flex justify-end space-x-2">
          <button onclick="window.viewImovel('${
            property.id
          }')" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded text-sm transition-colors">Ver</button>
          <button onclick="window.editImovel('${
            property.id
          }')" class="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-1 px-3 rounded text-sm transition-colors">Editar</button>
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
    showToast(
      `Imóvel foi ${
        newStatus === "ativo" ? "aprovado" : "rejeitado"
      } com sucesso.`
    );
    loadImoveis();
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
// LÓGICA DE DADOS (ANUNCIANTES)
// =================================================================
async function loadAnunciantes() {
  const tableBody = document.getElementById("anunciantes-table");
  tableBody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-gray-400">Carregando anunciantes...</td></tr>`;
  try {
    const { data: anunciantes, error } = await supabase
      .from("advertisers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    displayAnunciantes(anunciantes);
  } catch (error) {
    console.error("Erro ao buscar anunciantes:", error);
    tableBody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-red-400">Erro ao carregar anunciantes: ${error.message}</td></tr>`;
  }
}

function displayAnunciantes(anunciantes) {
  const tableBody = document.getElementById("anunciantes-table");
  if (!anunciantes || anunciantes.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-gray-400">Nenhum anunciante encontrado</td></tr>`;
    return;
  }
  tableBody.innerHTML = anunciantes.map(advertiserToHtml).join("");
}

function advertiserToHtml(anunciante) {
  const isChecked = anunciante.status === "ativo";
  const escapedName = anunciante.name.replace(/'/g, "\\'");
  return `
    <tr class="border-b border-white/5 hover:bg-white/5">
      <td class="p-4">
        <div class="flex items-center space-x-3">
          <img src="${
            anunciante.avatar_url ||
            `https://placehold.co/40x40/718096/FFFFFF?text=${
              anunciante.name ? anunciante.name.charAt(0) : "A"
            }`
          }" class="w-10 h-10 rounded-full" alt="${anunciante.name}" />
          <span class="font-semibold">${anunciante.name}</span>
        </div>
      </td>
      <td class="p-4">${anunciante.email}</td>
      <td class="p-4">${anunciante.phone || "N/A"}</td>
      <td class="p-4">${formatDate(anunciante.created_at)}</td>
      <td class="p-4">
        <label class="relative inline-flex items-center cursor-pointer">
          <input type="checkbox" class="sr-only peer" ${
            isChecked ? "checked" : ""
          } onchange="window.toggleAdvertiserStatus('${anunciante.id}', '${
    anunciante.status
  }')">
          <div class="w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-blue-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
        </label>
      </td>
      <td class="p-4 text-right">
        <div class="flex justify-end items-center space-x-2">
          <button onclick="window.editAnunciante('${
            anunciante.id
          }')" class="p-2 rounded-lg hover:bg-white/20 transition-colors" title="Editar">
            <i class="fas fa-pencil-alt text-yellow-400 w-4 h-4"></i>
          </button>
          <button onclick="window.deleteAdvertiser('${
            anunciante.id
          }', '${escapedName}')" class="p-2 rounded-lg hover:bg-white/20 transition-colors" title="Excluir">
            <i class="fas fa-trash-alt text-red-500 w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>`;
}

async function handleNewAdvertiserSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const avatarFile = formData.get("avatar");

  const submitButton = form.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.innerHTML;
  submitButton.disabled = true;
  submitButton.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i>A Adicionar...`;

  let newAvatarUrl = null;

  try {
    const newAdvertiser = {
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      avatar_url: null,
    };

    if (avatarFile && avatarFile.size > 0) {
      showToast("A carregar o avatar...");
      newAvatarUrl = await uploadFile("avatars", avatarFile);
      newAdvertiser.avatar_url = newAvatarUrl;
    }

    const { error } = await supabase
      .from("advertisers")
      .insert([newAdvertiser]);

    if (error) {
      // Se a inserção na BD falhar, apaga o avatar que acabámos de carregar.
      if (newAvatarUrl) {
        await deleteFile("avatars", newAvatarUrl);
      }
      throw error;
    }

    showToast("Anunciante criado com sucesso!");
    form.reset();
    document.getElementById("add-avatar-preview").src =
      "https://placehold.co/80x80/374151/FFFFFF?text=Avatar";
    toggleModal("add-advertiser-modal", false);
    loadAnunciantes();
  } catch (error) {
    showToast(`Erro ao criar anunciante: ${error.message}`, true);
    console.error("Erro detalhado ao criar anunciante:", error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

async function handleEditAdvertiserSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const advertiserId = formData.get("id");
  const avatarFile = formData.get("avatar");

  const submitButton = form.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.innerHTML;
  submitButton.disabled = true;
  submitButton.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i>A Salvar...`;

  try {
    // 1. Busca o anunciante atual para obter o URL do avatar antigo.
    const { data: currentAdvertiser, error: fetchError } = await supabase
      .from("advertisers")
      .select("avatar_url")
      .eq("id", advertiserId)
      .single();

    if (fetchError) {
      throw new Error(
        `Não foi possível encontrar o anunciante: ${fetchError.message}`
      );
    }

    const updatedData = {
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      avatar_url: currentAdvertiser.avatar_url, // Começa com o URL existente
    };

    // 2. Se um novo ficheiro foi fornecido, faz o upload e apaga o antigo.
    if (avatarFile && avatarFile.size > 0) {
      showToast("A atualizar o avatar...");
      const newAvatarUrl = await uploadFile("avatars", avatarFile);
      updatedData.avatar_url = newAvatarUrl;

      // Se existia um avatar antigo, apaga-o do storage.
      if (currentAdvertiser.avatar_url) {
        await deleteFile("avatars", currentAdvertiser.avatar_url);
      }
    }

    // 3. Atualiza o registo do anunciante na base de dados.
    const { error: updateError } = await supabase
      .from("advertisers")
      .update(updatedData)
      .eq("id", advertiserId);

    if (updateError) {
      // Se o upload do novo ficheiro foi bem-sucedido mas a atualização da BD falhou,
      // apaga o ficheiro recém-carregado para evitar órfãos.
      if (updatedData.avatar_url !== currentAdvertiser.avatar_url) {
        await deleteFile("avatars", updatedData.avatar_url);
      }
      throw updateError;
    }

    showToast("Anunciante atualizado com sucesso!");
    form.reset();
    toggleModal("edit-advertiser-modal", false);
    loadAnunciantes();
  } catch (error) {
    showToast(`Erro ao atualizar anunciante: ${error.message}`, true);
    console.error("Erro detalhado ao atualizar anunciante:", error);
  } finally {
    // Restaura o botão ao seu estado original
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

async function editAnunciante(id) {
  const { data: advertiser, error } = await supabase
    .from("advertisers")
    .select("*")
    .eq("id", id)
    .single();
  if (error) {
    showToast(`Erro ao buscar dados do anunciante: ${error.message}`, true);
    return;
  }
  document.getElementById("edit-advertiser-id").value = advertiser.id;
  document.getElementById("edit-advertiser-name").value = advertiser.name;
  document.getElementById("edit-advertiser-email").value = advertiser.email;
  document.getElementById("edit-advertiser-phone").value =
    advertiser.phone || "";
  const avatarPreview = document.getElementById("edit-avatar-preview");
  if (advertiser.avatar_url) {
    avatarPreview.src = advertiser.avatar_url;
  } else {
    avatarPreview.src = `https://placehold.co/80x80/374151/FFFFFF?text=${
      advertiser.name ? advertiser.name.charAt(0) : "A"
    }`;
  }
  toggleModal("edit-advertiser-modal", true);
}

async function toggleAdvertiserStatus(id, currentStatus) {
  const newStatus = currentStatus === "ativo" ? "inativo" : "ativo";
  const { error } = await supabase
    .from("advertisers")
    .update({ status: newStatus })
    .eq("id", id);
  if (error) {
    showToast(`Erro ao atualizar status: ${error.message}`, true);
  } else {
    showToast(`Anunciante atualizado para '${newStatus}'.`);
  }
  loadAnunciantes();
}

async function deleteAdvertiser(id, name) {
  showConfirmation(
    `Tem a certeza que deseja excluir o anunciante "${name}"? Esta ação não pode ser desfeita.`,
    async () => {
      showToast("A excluir anunciante...");
      const { error } = await supabase
        .from("advertisers")
        .delete()
        .eq("id", id);
      if (error) {
        showToast(`Erro ao excluir anunciante: ${error.message}`, true);
      } else {
        showToast(`Anunciante "${name}" excluído com sucesso.`);
        loadAnunciantes();
      }
    }
  );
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
window.viewImovel = (id) =>
  showToast(`Funcionalidade 'Ver imóvel' (ID: ${id}) ainda não implementada.`);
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
