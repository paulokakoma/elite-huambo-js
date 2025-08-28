import { supabase } from "./supabaseClient.js";
import { showToast } from "./ui.js";

const addLocationForm = document.getElementById("add-location-form");
const locationsList = document.getElementById("locations-list");

// Função para renderizar as localizações na lista
const renderLocations = (locations) => {
  locationsList.innerHTML = "";
  if (!locations || locations.length === 0) {
    locationsList.innerHTML =
      '<p class="text-gray-400">Nenhuma localização encontrada.</p>';
    return;
  }

  locations.forEach((location) => {
    const locationElement = document.createElement("div");
    locationElement.className =
      "flex justify-between items-center bg-white/5 p-4 rounded-lg animate-fade-in";
    locationElement.innerHTML = `
      <div>
        <p class="font-semibold">${location.city}</p>
        ${
          location.neighborhood
            ? `<p class="text-sm text-gray-400">${location.neighborhood}</p>`
            : ""
        }
      </div>
      <button data-id="${
        location.id
      }" class="delete-location-button text-red-500 hover:text-red-400 transition-colors p-2 rounded-full hover:bg-white/10">
        <i class="fas fa-trash"></i>
      </button>
    `;
    locationsList.appendChild(locationElement);
  });
};

// Função para carregar as localizações do Supabase
export const loadLocations = async () => {
  locationsList.innerHTML =
    '<p class="text-gray-400">Carregando localizações...</p>';
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .order("city", { ascending: true })
    .order("neighborhood", { ascending: true });

  if (error) {
    console.error("Erro ao carregar localizações:", error);
    showToast("Erro ao carregar localizações", "error");
    locationsList.innerHTML =
      '<p class="text-red-400">Não foi possível carregar as localizações.</p>';
    return;
  }

  renderLocations(data);
};

// Lida com o envio do formulário para adicionar uma nova localização
const handleLocationSubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);

  const newLocation = {
    city: formData.get("city").trim(),
    neighborhood: formData.get("neighborhood")?.trim() || null,
  };

  const { error } = await supabase.from("locations").insert([newLocation]);

  if (error) {
    console.error("Erro ao adicionar localização:", error);
    showToast(`Erro ao adicionar localização: ${error.message}`, "error");
    return;
  }

  showToast("Localização adicionada com sucesso!", "success");
  form.reset();
  loadLocations(); // Recarrega a lista
};

// Lida com a exclusão de uma localização
const handleLocationDelete = async (event) => {
  const deleteButton = event.target.closest(".delete-location-button");

  if (!deleteButton) {
    return; // O clique não foi no botão de apagar
  }

  const locationId = deleteButton.dataset.id;
  const locationItem = deleteButton.closest("div");
  const locationName =
    locationItem.querySelector("p.font-semibold")?.textContent ||
    "esta localização";

  // Pede confirmação ao usuário
  if (!confirm(`Tem a certeza que deseja apagar "${locationName}"?`)) {
    return;
  }

  // Desativa o botão para feedback visual e para prevenir cliques duplos
  deleteButton.disabled = true;
  deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

  const { error } = await supabase
    .from("locations")
    .delete()
    .eq("id", locationId);

  if (error) {
    console.error("Erro ao apagar localização:", error);
    showToast(`Erro ao apagar localização: ${error.message}`, "error");
    // Restaura o botão em caso de erro
    deleteButton.disabled = false;
    deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
    return;
  }

  showToast("Localização apagada com sucesso!", "success");

  // A maneira mais simples de atualizar a lista é recarregá-la.
  loadLocations();
};

// Inicializa os ouvintes de eventos para o painel de localizações
export const initLocationsPanel = () => {
  addLocationForm.addEventListener("submit", handleLocationSubmit);
  locationsList.addEventListener("click", handleLocationDelete);
  loadLocations(); // Carga inicial
};
