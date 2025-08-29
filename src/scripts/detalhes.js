import { supabase } from "./supabase.js";

// --- Element Selectors ---
const container = document.getElementById("property-details-container");
const skeletonLoader = document.getElementById("skeleton-loader");
const propertyTitle = document.getElementById("property-title");
const propertyLocation = document.getElementById("property-location");
const imageCaption = document.getElementById("image-caption");
const mainImage = document.getElementById("main-image");
const thumbnailContainer = document.getElementById("thumbnail-container");
const propertyDescription = document.getElementById("property-description");
const amenitiesList = document.getElementById("amenities-list");
const transactionTypeEl = document.getElementById("transaction-type");
const propertyPrice = document.getElementById("property-price");
const mainDetailsContainer = document.getElementById("main-details");
const ownerAvatar = document.getElementById("owner-avatar");
const ownerName = document.getElementById("owner-name");
const whatsappLink = document.getElementById("whatsapp-link");
const phoneLink = document.getElementById("phone-link");
const emailLink = document.getElementById("email-link");

// --- Templates ---
const amenityTemplate = document.getElementById("amenity-template");
const mainDetailTemplate = document.getElementById("main-detail-template");

/**
 * Formats a number as Angolan Kwanza (AOA).
 * @param {number} price - The price to format.
 * @returns {string} The formatted price string.
 */
const formatPrice = (price) => {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    minimumFractionDigits: 0,
  }).format(price);
};

/**
 * Renders the image gallery.
 * @param {Array} images - Array of image objects.
 */
const renderGallery = (images) => {
  if (!images || images.length === 0) {
    mainImage.src =
      "https://placehold.co/800x600/e2e8f0/ffffff?text=Sem+Imagem";
    imageCaption.textContent = "Sem Imagem";
    return;
  }

  mainImage.src = images[0].image_url;
  imageCaption.textContent = "Vista Principal"; // Placeholder, a sua tabela não tem caption
  thumbnailContainer.innerHTML = ""; // Clear previous thumbnails

  images.forEach((image, index) => {
    const thumb = document.createElement("img");
    thumb.src = image.image_url;
    thumb.alt = `Vista ${index + 1}`;
    thumb.className = "gallery-thumbnail rounded-md h-24 w-full object-cover";
    if (index === 0) thumb.classList.add("active");

    thumb.addEventListener("click", () => {
      document
        .querySelectorAll(".gallery-thumbnail")
        .forEach((t) => t.classList.remove("active"));
      thumb.classList.add("active");
      mainImage.src = thumb.src;
    });

    thumbnailContainer.appendChild(thumb);
  });
};

/**
 * Renders the list of amenities.
 * @param {Array<object>} amenities - Array of amenity objects.
 */
const renderAmenities = (amenities) => {
  amenitiesList.innerHTML = ""; // Clear previous amenities
  if (amenities && amenities.length > 0) {
    amenities.forEach((amenity) => {
      const amenityNode = amenityTemplate.content.cloneNode(true);
      amenityNode.querySelector(".amenity-name").textContent =
        amenity.amenities.name;
      amenitiesList.appendChild(amenityNode);
    });
  } else {
    amenitiesList.innerHTML =
      '<p class="text-gray-500 col-span-full">Nenhuma comodidade adicional especificada.</p>';
  }
};

/**
 * Renders the main property details (bedrooms, bathrooms, area).
 * @param {object} property - The property data object.
 */
const renderMainDetails = (property) => {
  mainDetailsContainer.innerHTML = ""; // Clear previous details

  const details = [
    { value: property.bedrooms, icon: "fa-bed", label: "Quartos" },
    { value: property.bathrooms, icon: "fa-bath", label: "Banhos" },
    {
      value: property.area,
      icon: "fa-ruler-combined",
      label: "m²",
      isArea: true,
    },
  ];

  details.forEach((detail) => {
    if (detail.value > 0) {
      const detailNode = mainDetailTemplate.content.cloneNode(true);
      detailNode
        .querySelector(".detail-icon")
        .classList.add("fas", detail.icon);
      detailNode.querySelector(".detail-text").textContent = detail.isArea
        ? `${detail.value} ${detail.label}`
        : `${detail.value} ${detail.label}`;
      mainDetailsContainer.appendChild(detailNode);
    }
  });
};

/**
 * Renders the owner's contact information.
 * @param {object} owner - The owner data object from advertisers table.
 */
const renderOwnerInfo = (owner, propertyTitleText) => {
  if (!owner) return;

  ownerName.textContent = owner.name || "Anunciante";
  if (owner.avatar_url) ownerAvatar.src = owner.avatar_url;

  const message = encodeURIComponent(
    `Olá, tenho interesse no imóvel "${propertyTitleText}" que vi no site da Elite Huambo.`
  );

  if (owner.phone) {
    whatsappLink.href = `https://wa.me/${owner.phone}?text=${message}`;
    phoneLink.href = `tel:${owner.phone}`;
  } else {
    whatsappLink.classList.add("hidden");
    phoneLink.classList.add("hidden");
  }

  if (owner.email) {
    emailLink.href = `mailto:${owner.email}?subject=Interesse no imóvel: ${propertyTitleText}`;
  } else {
    emailLink.classList.add("hidden");
  }
};

/**
 * Fetches property details from Supabase and initializes the page.
 */
const loadPropertyDetails = async () => {
  const params = new URLSearchParams(window.location.search);
  const propertyId = params.get("id");

  if (!propertyId) {
    skeletonLoader.innerHTML =
      '<p class="text-center text-red-500 text-xl">ID do imóvel não especificado na URL.</p>';
    return;
  }

  try {
    const { data: property, error } = await supabase
      .from("properties")
      .select(
        `*, locations(*), advertisers(*), property_images(image_url, is_primary), property_amenities(amenities(name))`
      )
      .eq("id", propertyId)
      .eq("status", "ativo")
      .single();

    if (error) throw error;
    if (!property) throw new Error("Imóvel não encontrado ou não está ativo.");

    // --- Preencher a página com os dados ---
    document.title = `${property.title} - Elite Huambo`;
    propertyTitle.textContent = property.title;
    propertyLocation.innerHTML = `<i class="fas fa-map-marker-alt mr-2"></i>${property.locations.name}, ${property.locations.city}`;
    propertyDescription.textContent = property.description;
    propertyPrice.textContent = formatPrice(property.price);
    transactionTypeEl.textContent = property.transaction_type;
    const transactionClasses =
      property.transaction_type === "Venda" ? ["bg-green-100", "text-green-800"] : ["bg-yellow-100", "text-yellow-800"];
    // Use o operador spread (...) para adicionar múltiplas classes de um array
    transactionTypeEl.classList.add(...transactionClasses);

    renderGallery(property.property_images);
    renderAmenities(property.property_amenities);
    renderMainDetails(property);
    renderOwnerInfo(property.advertisers, property.title);

    // Mostrar conteúdo e esconder skeleton
    skeletonLoader.style.display = "none";
    container.classList.remove("opacity-0");
  } catch (error) {
    console.error("Erro ao buscar detalhes do imóvel:", error);
    skeletonLoader.innerHTML = `<p class="text-center text-red-500 text-xl">Não foi possível carregar os detalhes do imóvel. <br> ${error.message}</p>`;
  }
};

// --- Initial Load ---
document.addEventListener("DOMContentLoaded", loadPropertyDetails);
