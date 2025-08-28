import { supabase } from "./supabase.js";

const propertiesGrid = document.getElementById("properties-grid");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
// ... (outros seletores de elementos)

let debounceTimeout;
let favorites = [];

// --- Lógica do Skeleton ---
function createSkeletonCard() {
  const card = document.createElement("div");
  card.className = "bg-white rounded-lg shadow-lg overflow-hidden";
  card.innerHTML = `
          <div class="skeleton w-full h-56 bg-gray-300"></div>
          <div class="p-6">
              <div class="skeleton h-6 w-3/4 mb-2 bg-gray-300 rounded"></div>
              <div class="skeleton h-4 w-1/2 mb-4 bg-gray-200 rounded"></div>
              <div class="skeleton h-8 w-1/3 mb-4 bg-gray-300 rounded"></div>
              <div class="flex justify-between pt-4 border-t">
                  <div class="skeleton h-5 w-1/4 bg-gray-200 rounded"></div>
                  <div class="skeleton h-5 w-1/4 bg-gray-200 rounded"></div>
                  <div class="skeleton h-5 w-1/4 bg-gray-200 rounded"></div>
              </div>
          </div>
      `;
  return card;
}

function displaySkeletons() {
  propertiesGrid.innerHTML = "";
  for (let i = 0; i < 12; i++) {
    propertiesGrid.appendChild(createSkeletonCard());
  }
}

// --- Lógica Principal ---
function createPropertyCard(property) {
  // ... (código para criar o cartão real, como antes)
  const cardLink = document.createElement("a");
  cardLink.href = `detalhes.html?id=${property.id}`;
  cardLink.className =
    "property-card bg-white rounded-lg shadow-lg overflow-hidden cursor-pointer block";

  const isFavorited = favorites.includes(property.id);
  const favoriteIconClass = isFavorited ? "fas" : "far";
  const favoriteActiveClass = isFavorited ? "active" : "";

  const price = new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    minimumFractionDigits: 0,
  }).format(property.price);
  const imageUrl =
    property.property_images && property.property_images.length > 0
      ? property.property_images[0].image_url
      : "https://placehold.co/400x300/e2e8f0/94a3b8?text=Sem+Imagem";
  const area = property.width * property.length;
  const neighborhoodName = property.neighborhood || "N/A";

  cardLink.innerHTML = `
          <div class="relative"><img src="${imageUrl}" class="w-full h-56 object-cover"><button data-property-id="${
    property.id
  }" class="favorite-btn ${favoriteActiveClass} absolute top-4 right-4 bg-white/80 backdrop-blur-sm p-2 rounded-full text-gray-600 hover:text-red-500 transition-colors"><i class="${favoriteIconClass} fa-heart text-xl"></i></button></div>
          <div class="p-6"><h4 class="text-xl font-bold">${
            property.title
          }</h4><p class="text-gray-600 mt-1"><i class="fas fa-map-marker-alt mr-2"></i>${neighborhoodName}, Huambo</p><p class="text-2xl font-bold text-blue-600 mt-4">${price}</p>
              <div class="flex justify-between text-gray-700 mt-4 pt-4 border-t">
                  ${
                    property.bedrooms > 0
                      ? `<span class="flex items-center"><i class="fas fa-bed mr-2"></i> ${property.bedrooms}</span>`
                      : ""
                  }
                  ${
                    property.bathrooms > 0
                      ? `<span class="flex items-center"><i class="fas fa-bath mr-2"></i> ${property.bathrooms}</span>`
                      : ""
                  }
                  ${
                    area > 0
                      ? `<span class="flex items-center"><i class="fas fa-ruler-combined mr-2"></i> ${area.toFixed(
                          0
                        )} m²</span>`
                      : ""
                  }
              </div>
          </div>`;

  const favoriteBtn = cardLink.querySelector(".favorite-btn");
  favoriteBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(favoriteBtn.dataset.propertyId, favoriteBtn);
  });

  return cardLink;
}

async function fetchAndDisplayProperties(filters = {}) {
  displaySkeletons(); // Mostra os skeletons antes de ir buscar os dados

  const { data, error } = await supabase.rpc("filter_active_properties", {
    search_term: filters.searchTerm || null,
    // ... (outros filtros)
  });

  if (error) {
    console.error("Erro ao buscar imóveis:", error);
    propertiesGrid.innerHTML =
      '<p class="col-span-full text-center text-red-500">Não foi possível carregar os imóveis.</p>';
    return;
  }

  propertiesGrid.innerHTML = ""; // Limpa os skeletons

  if (data.length === 0) {
    propertiesGrid.innerHTML =
      '<p class="col-span-full text-center text-gray-500">Nenhum imóvel encontrado com esse critério.</p>';
  } else {
    data.forEach((property) => {
      const card = createPropertyCard(property);
      propertiesGrid.appendChild(card);
    });
  }
}

// ... (resto do código para filtros, favoritos, etc.)

// Inicialização
fetchAndDisplayProperties();
