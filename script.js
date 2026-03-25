const DATA_URL = "data.json";
const state = {
  products: [],
  currentCategory: ""
};

document.addEventListener("DOMContentLoaded", async () => {
  window.scrollTo(0, 0);
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("Не удалось загрузить data.json");
    const products = await response.json();
    state.products = Array.isArray(products) ? products : [];
    
    if (document.getElementById("catalogMenu")) {
      initCatalogPage();
    }
    
    if (document.getElementById("productLayout")) {
      initProductPage();
    }
  } catch (error) {
    console.error(error);
    renderFatalError("Не удалось загрузить данные каталога.");
  }
});

function initCatalogPage() {
  const categories = [...new Set(state.products.map(item => item.category).filter(Boolean))];
  const params = new URLSearchParams(window.location.search);
  const requestedCategory = params.get("category");
  state.currentCategory = categories.includes(requestedCategory) ? requestedCategory : categories[0];
  
  renderMenu(categories);
  renderProducts();
}

function renderMenu(categories) {
  const menu = document.getElementById("catalogMenu");
  if (!menu) return;
  
  menu.innerHTML = categories.map(category => {
    const activeClass = category === state.currentCategory ? "is-active" : "";
    return `<button class="menu-button ${activeClass}" type="button" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`;
  }).join("");
  
  menu.querySelectorAll(".menu-button").forEach(button => {
    button.addEventListener("click", () => {
      state.currentCategory = button.dataset.category;
      const url = new URL(window.location.href);
      url.searchParams.set("category", state.currentCategory);
      window.history.replaceState({}, "", url);
      renderMenu(categories);
      renderProducts();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  const emptyState = document.getElementById("emptyState");
  if (!grid || !emptyState) return;
  
  const filteredProducts = state.products.filter(item => item.category === state.currentCategory);
  
  if (!filteredProducts.length) {
    grid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }
  
  emptyState.classList.add("hidden");
  grid.innerHTML = filteredProducts.map((product, index) => {
    const id = buildProductId(product, index);
    return `<article class="product-card">
      <div class="product-card__media">${renderCardImage(product)}</div>
      <h2 class="product-card__title">${escapeHtml(product.name || "Без названия")}</h2>
      <div class="product-card__actions">
        <a class="button" href="product.html?id=${encodeURIComponent(id)}">Подробнее</a>
      </div>
    </article>`;
  }).join("");
}

function initProductPage() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");
  const match = state.products.find(product => buildProductId(product) === productId);
  
  if (!match) {
    renderFatalError("Товар не найден.");
    return;
  }
  
  const categoryUrl = new URL("whieda.html", window.location.href);
  if (match.category) categoryUrl.searchParams.set("category", match.category);
  const backLink = document.querySelector(".back-link");
  if (backLink) backLink.href = categoryUrl.pathname + categoryUrl.search;
  
  renderProduct(match);
}

async function renderProduct(product) {
  const imageNode = document.getElementById("productImage");
  const categoryElement = document.getElementById("productCategory");
  const titleElement = document.getElementById("productTitle");
  const descriptionElement = document.getElementById("productDescription");
  
  categoryElement.textContent = product.category || "";
  titleElement.textContent = product.name || "Без названия";
  
  if (product.image) {
    imageNode.src = product.image;
    imageNode.alt = product.name || "Изображение товара";
    imageNode.onerror = () => {
      imageNode.replaceWith(createPlaceholder("Добавьте изображение товара в папку images"));
    };
  } else {
    imageNode.replaceWith(createPlaceholder("Добавьте изображение товара в папку images"));
  }
  
  let html = "";
  if (product.descriptionFile) {
    try {
      const response = await fetch(product.descriptionFile);
      if (response.ok) {
        html = await response.text();
      }
    } catch (error) {
      console.warn("Не удалось загрузить описание:", product.descriptionFile, error);
    }
  }
  
  if (!html && product.shortDescription) {
    html = `<p>${escapeHtml(product.shortDescription)}</p>`;
  }
  
  if (!html) {
    html = `<p>Добавьте HTML-описание в папку <strong>descriptions</strong> и укажите файл в <strong>data.json</strong>.</p>
      <p>Поддерживаются абзацы, подзаголовки, списки и любой аккуратный HTML-контент.</p>`;
  }
  
  descriptionElement.innerHTML = html;
}

function buildProductId(product) {
  return product.id;
}

function renderCardImage(product) {
  if (!product.image) {
    return `<div class="image-placeholder">Добавьте изображение<br>в папку images</div>`;
  }
  return `<img src="${escapeAttribute(product.image)}" alt="${escapeAttribute(product.name || "Изображение товара")}" onerror="this.replaceWith(createPlaceholder('Добавьте изображение в папку images'))">`;
}

function createPlaceholder(text) {
  const div = document.createElement("div");
  div.className = "image-placeholder";
  div.innerHTML = String(text).replace(/\n/g, "");
  return div;
}

function renderFatalError(message) {
  const layout = document.querySelector("main");
  if (!layout) return;
  layout.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

window.createPlaceholder = createPlaceholder;