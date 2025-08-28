/**
 * Renderiza os controlos de paginação (botões "Anterior" e "Próxima" e contagem).
 * @param {object} options - As opções para renderizar a paginação.
 * @param {string} options.containerId - O ID do elemento container onde os controlos serão inseridos.
 * @param {number} options.currentPage - O número da página atual.
 * @param {number} options.totalItems - O número total de itens a serem paginados.
 * @param {number} options.itemsPerPage - O número de itens por página.
 * @param {function} options.onPageChange - A função de callback a ser chamada quando uma página é alterada.
 */
export function renderPaginationControls({
  containerId,
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
}) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Pagination container #${containerId} not found.`);
    return;
  }

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  if (totalPages <= 1) {
    container.innerHTML = ""; // Não são necessários controlos para uma única página
    return;
  }

  container.innerHTML = `
    <div class="flex items-center justify-between">
      <span class="text-sm text-gray-400">
        Página ${currentPage} de ${totalPages} <span class="hidden sm:inline">(${totalItems} resultados)</span>
      </span>
      <div class="flex items-center space-x-2">
        <button id="prev-page-btn" class="px-4 py-2 text-sm font-medium text-white bg-white/10 rounded-lg hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Anterior</button>
        <button id="next-page-btn" class="px-4 py-2 text-sm font-medium text-white bg-white/10 rounded-lg hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Próxima</button>
      </div>
    </div>
  `;

  const prevBtn = document.getElementById("prev-page-btn");
  prevBtn.disabled = currentPage === 1;
  prevBtn.addEventListener("click", () => onPageChange(currentPage - 1));

  const nextBtn = document.getElementById("next-page-btn");
  nextBtn.disabled = currentPage >= totalPages;
  nextBtn.addEventListener("click", () => onPageChange(currentPage + 1));
}
