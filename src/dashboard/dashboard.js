import { supabase } from "../scripts/supabase.js";

document.addEventListener("DOMContentLoaded", () => {
  // Seleção de Elementos
  const navButtons = document.querySelectorAll(".sidebar-button[data-view]");
  const profileButton = document.getElementById("profile-button");
  const panels = document.querySelectorAll(".panel-content");
  const logoutButton = document.getElementById("logout-button");
  const toastContainer = document.getElementById("toast-container");
  const toastConfirmBtn = document.getElementById("toast-confirm-btn");
  const toastCancelBtn = document.getElementById("toast-cancel-btn");
  const transactionTabs = document.querySelectorAll(".transaction-tab");
  const addImageBtn = document.getElementById("add-image-btn");
  const galleryContainer = document.getElementById("gallery-container");
  const adForm = document.getElementById("create-ad-form");
  const submitAdBtn = document.getElementById("submit-ad-btn");
  const propertyTypeSelect = document.getElementById("property-type");
  const dynamicFieldsContainer = document.getElementById(
    "dynamic-fields-container"
  );
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const sidebar = document.getElementById("sidebar");
  const imageRowTemplate = document.getElementById("image-row-template");
  const propertyListContainer = document.getElementById("property-list");

  // Funções
  const showPanel = (viewName) => {
    panels.forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `${viewName}-panel`);
    });
  };

  const closeSidebarOnMobile = () => {
    if (window.innerWidth < 768) {
      sidebar.classList.remove("open");
    }
  };

  const checkFormValidity = () => {
    const isFormValid = adForm.checkValidity();
    submitAdBtn.disabled = !isFormValid;
  };

  const toggleDynamicFields = () => {
    const selectedType = propertyTypeSelect.value;
    const isComplexProperty =
      selectedType === "Casa" || selectedType === "Escritório";
    const dynamicFields =
      dynamicFieldsContainer.querySelectorAll(".dynamic-field");

    dynamicFieldsContainer.style.display = isComplexProperty ? "block" : "none";
    dynamicFields.forEach((field) => {
      field.required = isComplexProperty;
      if (!isComplexProperty) field.value = "";
    });
    checkFormValidity();
  };

  const updateAddButtonState = () => {
    const lastRow = galleryContainer.lastElementChild;
    if (!lastRow) {
      addImageBtn.disabled = false;
      return;
    }
    const lastFileInput = lastRow.querySelector(".image-file-input");
    const lastNameInput = lastRow.querySelector('input[type="text"]');
    const isLastRowFilled =
      lastFileInput.files.length > 0 && lastNameInput.value.trim() !== "";
    addImageBtn.disabled = !isLastRowFilled;
  };

  const createNewImageRow = () => {
    const templateContent = imageRowTemplate.content.cloneNode(true);
    const newRow = templateContent.firstElementChild;

    galleryContainer.appendChild(newRow);

    // Adicionar IDs únicos para os labels funcionarem corretamente
    const rowId = `row-${Date.now()}`;
    const fileInput = newRow.querySelector(".image-file-input");
    const fileInputId = `file-upload-${rowId}`;
    fileInput.id = fileInputId;
    newRow.querySelector("label").htmlFor = fileInputId;

    const nameInput = newRow.querySelector('input[type="text"]');
    const nameInputId = `compartment-name-${rowId}`;
    nameInput.id = nameInputId;
    newRow.querySelector(".form-label").htmlFor = nameInputId;

    const previewImg = newRow.querySelector(".preview-img");
    const uploaderPrompt = newRow.querySelector(".uploader-prompt");
    const removeBtn = newRow.querySelector(".remove-image-btn");

    const handleInputChange = () => {
      updateAddButtonState();
      checkFormValidity();
    };

    fileInput.addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          previewImg.src = e.target.result;
          previewImg.classList.remove("hidden");
          uploaderPrompt.classList.add("hidden");
        };
        reader.readAsDataURL(file);
      }
      handleInputChange();
    });

    nameInput.addEventListener("input", handleInputChange);

    removeBtn.addEventListener("click", () => {
      newRow.remove();
      if (galleryContainer.children.length === 0) {
        createNewImageRow();
      }
      updateAddButtonState();
      checkFormValidity();
    });

    addImageBtn.disabled = true;
  };

  const createPropertyCard = (property) => {
    // Formata o preço para a moeda local (Angola - Kwanza)
    const formattedPrice = new Intl.NumberFormat("pt-AO", {
      style: "currency",
      currency: "AOA",
    }).format(property.preco);

    const card = document.createElement("div");
    card.className =
      "property-card bg-gray-800 rounded-lg overflow-hidden shadow-lg transition-transform duration-300 flex flex-col";
    card.innerHTML = `
      <img
        src="${
          property.imagens_imoveis[0]?.url ||
          "https://placehold.co/600x400/1a202c/ffffff?text=Sem+Imagem"
        }"
        alt="${property.titulo}"
        class="w-full h-48 object-cover"
      />
      <div class="p-6 flex flex-col flex-grow">
        <h3 class="text-xl font-bold mb-2 truncate">${property.titulo}</h3>
        <p class="text-gray-400 text-sm mb-4">Localização a ser adicionada</p>
        <div class="flex justify-between items-center mt-auto">
          <span class="text-lg font-semibold text-blue-400">${formattedPrice}</span>
          <div class="flex space-x-4 text-xl">
            <button class="text-yellow-400 hover:text-yellow-300 transition-colors" aria-label="Editar imóvel" data-property-id="${
              property.id
            }">
              <i class="fas fa-pen-to-square"></i>
            </button>
            <button class="text-red-500 hover:text-red-400 transition-colors delete-btn" aria-label="Apagar imóvel" data-property-id="${
              property.id
            }">
              <i class="fas fa-trash-can"></i>
            </button>
          </div>
        </div>
      </div>
    `;
    // Adiciona o event listener para o botão de apagar
    card
      .querySelector(".delete-btn")
      .addEventListener("click", handleDeleteProperty);
    return card;
  };

  const handleDeleteProperty = async (event) => {
    const button = event.currentTarget;
    const propertyId = button.dataset.propertyId;

    if (
      !confirm(
        "Tem a certeza que quer apagar este imóvel? Esta ação é irreversível."
      )
    ) {
      return;
    }

    button.disabled = true;

    try {
      // 1. Listar e remover ficheiros da pasta do imóvel no Storage
      const { data: files, error: listError } = await supabase.storage
        .from("imagens")
        .list(`imoveis/${propertyId}`);
      if (listError) throw listError;

      if (files && files.length > 0) {
        const filePaths = files.map(
          (file) => `imoveis/${propertyId}/${file.name}`
        );
        const { error: removeError } = await supabase.storage
          .from("imagens")
          .remove(filePaths);
        if (removeError) throw removeError;
      }

      // 2. Apagar o registo do imóvel na tabela 'imoveis'
      // RECOMENDAÇÃO: Configure 'ON DELETE CASCADE' na sua tabela 'imagens_imoveis'
      // para que os registos de imagens sejam apagados automaticamente.
      const { error: propertyError } = await supabase
        .from("imoveis")
        .delete()
        .eq("id", propertyId);
      if (propertyError) throw propertyError;

      alert("Imóvel apagado com sucesso!");
      button.closest(".property-card").remove(); // Remove o card da UI

      if (propertyListContainer.children.length === 0) {
        propertyListContainer.innerHTML =
          '<p class="text-center col-span-full">Ainda não tem imóveis cadastrados.</p>';
      }
    } catch (error) {
      console.error("Erro ao apagar imóvel:", error);
      alert(`Erro ao apagar imóvel: ${error.message}`);
      button.disabled = false;
    }
  };

  const handleAdSubmit = async (e) => {
    e.preventDefault();
    submitAdBtn.disabled = true;
    submitAdBtn.textContent = "Enviando...";

    try {
      const formData = new FormData(adForm);
      const propertyData = {
        titulo: formData.get("title"),
        descricao: formData.get("description"),
        preco: parseFloat(formData.get("price")),
        tipo_negocio: formData.get("business-type"),
        tipo_imovel: formData.get("property-type"),
        quartos: parseInt(formData.get("bedrooms"), 10) || null,
        banheiros: parseInt(formData.get("bathrooms"), 10) || null,
        area: parseInt(formData.get("area"), 10) || null,
        // Adicione outros campos conforme sua tabela
      };

      // 1. Inserir os dados do imóvel na tabela 'imoveis'
      const { data: newProperty, error: propertyError } = await supabase
        .from("imoveis")
        .insert([propertyData])
        .select()
        .single();

      if (propertyError) throw propertyError;

      // 2. Fazer upload das imagens para o Supabase Storage
      const imageRows = galleryContainer.querySelectorAll(".flex.items-start");
      const imageUploadPromises = [];

      for (const row of imageRows) {
        const fileInput = row.querySelector(".image-file-input");
        const nameInput = row.querySelector('input[type="text"]');
        const file = fileInput.files[0];

        if (file) {
          const fileName = `${Date.now()}-${file.name}`;
          const filePath = `imoveis/${newProperty.id}/${fileName}`;

          const uploadPromise = supabase.storage
            .from("imagens") // Nome do seu bucket no Supabase Storage
            .upload(filePath, file)
            .then(({ data: uploadData, error: uploadError }) => {
              if (uploadError) throw uploadError;
              const { data: urlData } = supabase.storage
                .from("imagens")
                .getPublicUrl(uploadData.path);
              return {
                imovel_id: newProperty.id,
                url: urlData.publicUrl,
                nome: nameInput.value,
              };
            });
          imageUploadPromises.push(uploadPromise);
        }
      }

      const uploadedImages = await Promise.all(imageUploadPromises);

      // 3. Inserir os dados das imagens na tabela 'imagens_imoveis'
      const { error: imagesError } = await supabase
        .from("imagens_imoveis")
        .insert(uploadedImages);
      if (imagesError) throw imagesError;

      alert("Anúncio criado com sucesso!");
      adForm.reset();
      loadProperties(); // Recarrega a lista de imóveis
    } catch (error) {
      console.error("Erro ao criar anúncio:", error);
      alert(`Erro ao criar anúncio: ${error.message}`);
    } finally {
      submitAdBtn.disabled = false;
      submitAdBtn.textContent = "Criar Anúncio";
    }
  };

  const loadProperties = async () => {
    propertyListContainer.innerHTML =
      '<p class="text-center col-span-full">A carregar imóveis...</p>';
    try {
      // Busca imóveis e suas imagens relacionadas
      const { data: properties, error } = await supabase
        .from("imoveis")
        .select(`*, imagens_imoveis ( url )`);

      if (error) throw error;

      propertyListContainer.innerHTML = ""; // Limpa o container
      if (properties.length === 0) {
        propertyListContainer.innerHTML =
          '<p class="text-center col-span-full">Ainda não tem imóveis cadastrados.</p>';
      }
      properties.forEach((property) => {
        propertyListContainer.appendChild(createPropertyCard(property));
      });
    } catch (error) {
      console.error("Erro ao carregar imóveis:", error);
      propertyListContainer.innerHTML =
        '<p class="text-center col-span-full text-red-400">Falha ao carregar imóveis.</p>';
    }
  };

  // Event Listeners
  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      navButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      showPanel(view);
      closeSidebarOnMobile();
    });
  });

  profileButton.addEventListener("click", () => {
    navButtons.forEach((btn) => btn.classList.remove("active"));
    showPanel("perfil");
    closeSidebarOnMobile();
  });

  logoutButton.addEventListener("click", () =>
    toastContainer.classList.add("show")
  );
  toastCancelBtn.addEventListener("click", () =>
    toastContainer.classList.remove("show")
  );
  toastConfirmBtn.addEventListener("click", () => {
    console.log("Sessão terminada.");
    toastContainer.classList.remove("show");
    // Aqui iria a lógica real de logout, ex: window.location.href = '/logout';
  });

  transactionTabs.forEach((tab) => {
    tab.addEventListener("click", (e) => {
      e.preventDefault(); // Prevenir comportamento padrão do botão dentro de um form
      transactionTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
    });
  });

  adForm.addEventListener("input", checkFormValidity);
  adForm.addEventListener("change", checkFormValidity); // Para selects e file inputs
  adForm.addEventListener("submit", handleAdSubmit);

  propertyTypeSelect.addEventListener("change", toggleDynamicFields);
  addImageBtn.addEventListener("click", createNewImageRow);
  hamburgerBtn.addEventListener("click", () =>
    sidebar.classList.toggle("open")
  );

  // Inicialização
  createNewImageRow();
  toggleDynamicFields();
  checkFormValidity();
  loadProperties();
});
