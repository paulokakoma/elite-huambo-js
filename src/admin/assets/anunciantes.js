import { supabase } from "../../scripts/supabase.js";

let allAdvertisers = []; // Armazena a lista completa de anunciantes para a pesquisa

/**
 * Filtra e exibe os anunciantes com base no termo de pesquisa.
 * @param {Event} event - O evento de input do campo de pesquisa.
 */
export function handleAdvertiserSearch(event) {
  const searchTerm = event.target.value.toLowerCase();
  if (!allAdvertisers) return;

  const filteredAdvertisers = allAdvertisers.filter((advertiser) => {
    const name = advertiser.name.toLowerCase();
    const email = advertiser.email.toLowerCase();
    const phone = advertiser.phone || "";
    return (
      name.includes(searchTerm) ||
      email.includes(searchTerm) ||
      phone.includes(searchTerm)
    );
  });
  displayAnunciantes(filteredAdvertisers);
}

export async function loadAnunciantes() {
  const tableBody = document.getElementById("anunciantes-table");
  tableBody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-gray-400">Carregando anunciantes...</td></tr>`;
  try {
    const { data: anunciantes, error } = await supabase
      .from("advertisers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;

    allAdvertisers = anunciantes;

    const searchInput = document.querySelector(
      '#anunciantes-panel input[placeholder="Pesquisar..."]'
    );
    if (searchInput) searchInput.value = "";

    displayAnunciantes(allAdvertisers);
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
      <td class="p-4">${window.formatDate(anunciante.created_at)}</td>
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

export async function handleNewAdvertiserSubmit(event) {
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
      window.showToast("A carregar o avatar...");
      newAvatarUrl = await window.uploadFile("avatars", avatarFile);
      newAdvertiser.avatar_url = newAvatarUrl;
    }

    const { error } = await supabase
      .from("advertisers")
      .insert([newAdvertiser]);

    if (error) {
      if (newAvatarUrl) {
        await window.deleteFile("avatars", newAvatarUrl);
      }
      throw error;
    }

    window.showToast("Anunciante criado com sucesso!");
    form.reset();
    document.getElementById("add-avatar-preview").src =
      "https://placehold.co/80x80/374151/FFFFFF?text=Avatar";
    window.toggleModal("add-advertiser-modal", false);
    loadAnunciantes();
  } catch (error) {
    window.showToast(`Erro ao criar anunciante: ${error.message}`, true);
    console.error("Erro detalhado ao criar anunciante:", error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

export async function handleEditAdvertiserSubmit(event) {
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
      avatar_url: currentAdvertiser.avatar_url,
    };

    if (avatarFile && avatarFile.size > 0) {
      window.showToast("A atualizar o avatar...");
      const newAvatarUrl = await window.uploadFile("avatars", avatarFile);
      updatedData.avatar_url = newAvatarUrl;

      if (currentAdvertiser.avatar_url) {
        await window.deleteFile("avatars", currentAdvertiser.avatar_url);
      }
    }

    const { error: updateError } = await supabase
      .from("advertisers")
      .update(updatedData)
      .eq("id", advertiserId);

    if (updateError) {
      if (updatedData.avatar_url !== currentAdvertiser.avatar_url) {
        await window.deleteFile("avatars", updatedData.avatar_url);
      }
      throw updateError;
    }

    window.showToast("Anunciante atualizado com sucesso!");
    form.reset();
    window.toggleModal("edit-advertiser-modal", false);
    loadAnunciantes();
  } catch (error) {
    window.showToast(`Erro ao atualizar anunciante: ${error.message}`, true);
    console.error("Erro detalhado ao atualizar anunciante:", error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
}

export async function editAnunciante(id) {
  const { data: advertiser, error } = await supabase
    .from("advertisers")
    .select("*")
    .eq("id", id)
    .single();
  if (error) {
    window.showToast(
      `Erro ao buscar dados do anunciante: ${error.message}`,
      true
    );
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
  window.toggleModal("edit-advertiser-modal", true);
}

export async function toggleAdvertiserStatus(id, currentStatus) {
  const newStatus = currentStatus === "ativo" ? "inativo" : "ativo";
  const { error } = await supabase
    .from("advertisers")
    .update({ status: newStatus })
    .eq("id", id);
  if (error) {
    window.showToast(`Erro ao atualizar status: ${error.message}`, true);
  } else {
    window.showToast(`Anunciante atualizado para '${newStatus}'.`);
  }
  loadAnunciantes();
}

export async function deleteAdvertiser(id, name) {
  window.showConfirmation(
    `Tem a certeza que deseja excluir o anunciante "${name}"? Esta ação não pode ser desfeita.`,
    async () => {
      window.showToast("A excluir anunciante...");
      const { error } = await supabase
        .from("advertisers")
        .delete()
        .eq("id", id);
      if (error) {
        window.showToast(`Erro ao excluir anunciante: ${error.message}`, true);
      } else {
        window.showToast(`Anunciante "${name}" excluído com sucesso.`);
        loadAnunciantes();
      }
    }
  );
}
