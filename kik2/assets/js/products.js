(function () {
  const App = window.DailySportsApp;
  const UI = window.DailySportsUI;
  const Supabase = window.DailySportsSupabase;

  async function fetchCategories() {
    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name");

    if (error) {
      throw error;
    }

    return data || [];
  }

  async function fetchProducts() {
    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name, slug, description, price, stock, image_url, created_at, category_id, categories(id, name, slug)")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data || [];
  }

  async function fetchProductBySlug(slug) {
    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name, slug, description, price, stock, image_url, created_at, category_id, categories(id, name, slug)")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  function renderCategoriesHome(categories) {
    const container = document.querySelector("#home-categories");

    if (!container) {
      return;
    }

    if (!categories.length) {
      container.innerHTML = UI.renderEmptyState("Belum ada kategori", "Tambahkan kategori dari admin untuk menampilkan katalog di homepage.");
      return;
    }

    container.innerHTML = categories.slice(0, 4).map(function (category) {
      return `
        <a href="${App.config.routes.products}?category=${encodeURIComponent(category.slug)}" class="surface-card p-6 transition hover:-translate-y-1">
          <p class="section-kicker">Category</p>
          <h3 class="mt-3 text-2xl font-semibold text-white">${App.escapeHtml(category.name)}</h3>
          <p class="mt-3 text-sm leading-7 text-slate-400">
            Jelajahi koleksi ${App.escapeHtml(category.name)} dengan tampilan produk yang fokus dan rapi.
          </p>
        </a>
      `;
    }).join("");
  }

  function renderHomeProducts(products) {
    const container = document.querySelector("#featured-products");

    if (!container) {
      return;
    }

    if (!products.length) {
      container.innerHTML = UI.renderEmptyState("Belum ada produk", "Produk akan muncul di sini setelah ditambahkan oleh admin.");
      return;
    }

    container.innerHTML = products.slice(0, 4).map(UI.renderProductCard).join("");
  }

  function renderProductGrid(products) {
    const container = document.querySelector("#product-grid");
    const summary = document.querySelector("#products-summary");
    const productCount = document.querySelector("#product-count");

    if (!container) {
      return;
    }

    if (productCount) {
      productCount.textContent = String(products.length);
    }

    if (!products.length) {
      container.innerHTML = UI.renderEmptyState("Produk tidak ditemukan", "Coba ubah filter kategori atau kata kunci pencarian.");
      if (summary) {
        summary.textContent = "Tidak ada produk yang cocok dengan filter saat ini.";
      }
      return;
    }

    container.innerHTML = products.map(UI.renderProductCard).join("");

    if (summary) {
      summary.textContent = `Menampilkan ${products.length} produk yang siap dipesan via WhatsApp.`;
    }
  }

  async function initHomePage() {
    const [categories, products] = await Promise.all([fetchCategories(), fetchProducts()]);
    renderCategoriesHome(categories);
    renderHomeProducts(products);
  }

  async function initProductsPage() {
    const [categories, products] = await Promise.all([fetchCategories(), fetchProducts()]);
    const filters = document.querySelector("#category-filters");
    const searchInput = document.querySelector("#product-search");
    const resetButton = document.querySelector("#reset-filter");
    const categoryCount = document.querySelector("#category-count");
    const currentCategory = App.getQueryParam("category") || "";

    if (categoryCount) {
      categoryCount.textContent = String(categories.length);
    }

    let selectedCategory = currentCategory;
    let searchTerm = "";

    function applyFilters() {
      const filtered = products.filter(function (product) {
        const matchesCategory = !selectedCategory || product.categories?.slug === selectedCategory;
        const text = `${product.name} ${product.description} ${product.categories?.name || ""}`.toLowerCase();
        const matchesSearch = !searchTerm || text.includes(searchTerm.toLowerCase());
        return matchesCategory && matchesSearch;
      });

      renderProductGrid(filtered);

      Array.from(filters.querySelectorAll("button")).forEach(function (button) {
        button.classList.toggle("is-active", button.dataset.slug === selectedCategory);
      });
    }

    filters.innerHTML = [
      `<button type="button" data-slug="" class="chip ${selectedCategory === "" ? "is-active" : ""}">Semua</button>`,
      ...categories.map(function (category) {
        return `<button type="button" data-slug="${App.escapeHtml(category.slug)}" class="chip ${selectedCategory === category.slug ? "is-active" : ""}">${App.escapeHtml(category.name)}</button>`;
      })
    ].join("");

    filters.addEventListener("click", function (event) {
      const target = event.target;

      if (!(target instanceof HTMLElement) || !target.matches("button[data-slug]")) {
        return;
      }

      selectedCategory = target.dataset.slug || "";
      App.updateQueryParams({
        category: selectedCategory || null
      });
      applyFilters();
    });

    searchInput?.addEventListener("input", function (event) {
      searchTerm = event.target.value.trim();
      applyFilters();
    });

    resetButton?.addEventListener("click", function () {
      selectedCategory = "";
      searchTerm = "";
      if (searchInput) {
        searchInput.value = "";
      }
      App.updateQueryParams({
        category: null
      });
      applyFilters();
    });

    applyFilters();
  }

  function renderProductDetail(product) {
    const container = document.querySelector("#product-detail");

    if (!container) {
      return;
    }

    if (!product) {
      container.innerHTML = UI.renderEmptyState("Produk tidak ditemukan", "Periksa kembali tautan produk atau pilih produk lain dari halaman katalog.");
      return;
    }

    const imageUrl = product.image_url || App.fallbackImage;
    const stockText = Number(product.stock) > 0 ? `${product.stock} item tersedia` : "Stok sedang habis";

    container.innerHTML = `
      <div class="grid gap-8 lg:grid-cols-[1fr,0.95fr]">
        <div class="surface-card overflow-hidden p-4">
          <div class="overflow-hidden rounded-[28px]">
            <img src="${imageUrl}" alt="${App.escapeHtml(product.name)}" class="h-full min-h-[420px] w-full object-cover">
          </div>
        </div>
        <div class="surface-card p-6 lg:p-8">
          <div class="flex flex-wrap items-center gap-3">
            <span class="badge">${App.escapeHtml(product.categories?.name || "Kategori")}</span>
            <span class="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">${App.escapeHtml(stockText)}</span>
          </div>
          <h1 class="mt-5 text-4xl font-semibold text-white">${App.escapeHtml(product.name)}</h1>
          <p class="mt-4 text-3xl font-semibold text-primary">${App.formatCurrency(product.price)}</p>
          <p class="mt-6 whitespace-pre-line text-sm leading-8 text-slate-300">${App.escapeHtml(product.description || "Belum ada deskripsi produk.")}</p>
          <div class="mt-8 flex flex-col gap-4 sm:flex-row">
            <a href="${App.buildWhatsAppLink(product.name)}" target="_blank" rel="noreferrer" class="btn-primary">
              Pesan via WhatsApp
            </a>
            <a href="${App.config.routes.products}" class="btn-secondary">Lihat produk lain</a>
          </div>
          <div class="mt-8 border-t border-white/10 pt-6 text-sm leading-7 text-slate-400">
            Dibuat pada ${App.formatDate(product.created_at)}
          </div>
        </div>
      </div>
    `;
  }

  async function initProductDetailPage() {
    const slug = App.getQueryParam("slug");
    const detailContainer = document.querySelector("#product-detail");
    const relatedContainer = document.querySelector("#related-products");

    if (!slug) {
      detailContainer.innerHTML = UI.renderEmptyState("Slug produk tidak ada", "Buka halaman detail dari katalog produk agar data bisa dimuat.");
      return;
    }

    const product = await fetchProductBySlug(slug);
    renderProductDetail(product);

    if (!product) {
      if (relatedContainer) {
        relatedContainer.innerHTML = "";
      }
      return;
    }

    document.title = `${product.name} | Daily Sports`;

    const relatedProducts = (await fetchProducts())
      .filter(function (item) {
        return item.id !== product.id && item.category_id === product.category_id;
      })
      .slice(0, 4);

    relatedContainer.innerHTML = relatedProducts.length
      ? relatedProducts.map(UI.renderProductCard).join("")
      : UI.renderEmptyState("Belum ada produk terkait", "Tambahkan lebih banyak produk dalam kategori ini untuk menampilkan rekomendasi.");
  }

  document.addEventListener("DOMContentLoaded", async function () {
    if (!Supabase || !Supabase.isConfigured) {
      return;
    }

    try {
      if (App.currentPage === "home") {
        await initHomePage();
      }

      if (App.currentPage === "products") {
        await initProductsPage();
      }

      if (App.currentPage === "product-detail") {
        await initProductDetailPage();
      }
    } catch (error) {
      App.notify(error.message, "error");
      const homeCategories = document.querySelector("#home-categories");
      const featuredProducts = document.querySelector("#featured-products");
      const productGrid = document.querySelector("#product-grid");

      if (homeCategories) {
        homeCategories.innerHTML = UI.renderEmptyState("Gagal memuat kategori", error.message);
      }

      if (featuredProducts) {
        featuredProducts.innerHTML = UI.renderEmptyState("Gagal memuat produk", error.message);
      }

      if (productGrid) {
        productGrid.innerHTML = UI.renderEmptyState("Gagal memuat produk", error.message);
      }
    }
  });

  window.DailySportsProducts = {
    fetchCategories,
    fetchProducts,
    fetchProductBySlug
  };
})();
