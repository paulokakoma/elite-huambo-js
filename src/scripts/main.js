import { supabase } from "./supabase.js";

document.addEventListener("DOMContentLoaded", () => {
  const propertiesGrid = document.getElementById("properties-grid");
  const propertyCardTemplate = document.getElementById(
    "property-card-template"
  );
  const skeletonCardTemplate = document.getElementById(
    "skeleton-card-template"
  );

  /**
   * Exibe placeholders (skeletons) enquanto os dados estão a ser carregados.
   * @param {number} count - O número de skeletons a serem exibidos.
   */
  const showSkeletons = (count = 6) => {
    propertiesGrid.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const skeleton = skeletonCardTemplate.content.cloneNode(true);
      propertiesGrid.appendChild(skeleton);
    }
  };

  /**
   * Cria um cartão de imóvel a partir dos dados de um imóvel.
   * @param {object} property - O objeto do imóvel vindo do Supabase.
   * @returns {DocumentFragment} - O elemento do cartão pronto para ser inserido no DOM.
   */
  const createPropertyCard = (property) => {
    const card = propertyCardTemplate.content.cloneNode(true);
    const cardLink = card.querySelector("a");
    const primaryImage =
      property.property_images.find((img) => img.is_primary) ||
      property.property_images[0];

    cardLink.href = `detalhes.html?id=${property.id}`;

    card.querySelector("img").src =
      primaryImage?.image_url ||
      "https://placehold.co/600x400/e2e8f0/ffffff?text=Sem+Imagem";
    card.querySelector("img").alt = property.title;
    card.querySelector("h4").textContent = property.title;

    const locationEl = card.querySelector("p.text-blue-200");
    const locationText = property.locations
      ? `${property.locations.name}, ${property.locations.city}`
      : "Localização indisponível";
    locationEl.innerHTML = `<i class="fas fa-map-marker-alt mr-1"></i> ${locationText}`;

    const formattedPrice = new Intl.NumberFormat("pt-AO", {
      style: "currency",
      currency: "AOA",
      minimumFractionDigits: 0,
    }).format(property.price);
    card.querySelector("p.text-2xl").textContent = formattedPrice;

    const transactionTypeSpan = card.querySelector(".transaction-type");
    if (property.transaction_type === "Venda") {
      transactionTypeSpan.textContent = "Venda";
      transactionTypeSpan.classList.add("bg-green-100", "text-green-800");
    } else {
      transactionTypeSpan.textContent = "Arrendamento";
      transactionTypeSpan.classList.add("bg-yellow-100", "text-yellow-800");
    }

    card.querySelector(".bedrooms").textContent = property.bedrooms || "N/A";
    card.querySelector(".bathrooms").textContent = property.bathrooms || "N/A";
    card.querySelector(".area").textContent = property.area || "N/A";

    return card;
  };

  /**
   * Carrega os imóveis do Supabase e os exibe na grelha.
   */
  const loadProperties = async () => {
    showSkeletons();

    try {
      const { data, error } = await supabase
        .from("properties")
        .select(
          `id, title, price, transaction_type, bedrooms, bathrooms, area, locations ( name, city ), property_images ( image_url, is_primary )`
        )
        .eq("status", "ativo");

      if (error) throw error;

      propertiesGrid.innerHTML = ""; // Limpa os skeletons
      if (data.length === 0) {
        propertiesGrid.innerHTML = `<p class="col-span-full text-center text-gray-500">Nenhum imóvel encontrado.</p>`;
        return;
      }

      data.forEach((property) => {
        const card = createPropertyCard(property);
        propertiesGrid.appendChild(card);
      });
    } catch (error) {
      console.error("Erro ao carregar imóveis:", error);
      propertiesGrid.innerHTML = `<p class="col-span-full text-center text-red-500">Ocorreu um erro ao carregar os imóveis. Tente novamente mais tarde.</p>`;
    }
  };

  // Carregamento inicial
  loadProperties();
});
