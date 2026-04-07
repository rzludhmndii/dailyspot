(function () {
  const App = window.DailySportsApp;

  function createHeader() {
    const container = document.querySelector("[data-site-header]");

    if (!container) {
      return;
    }

    const routes = App.config.routes;
    const active = App.currentPage;

    container.innerHTML = `
      <header class="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 lg:px-8">
          <a href="${routes.home}" class="display-font text-3xl uppercase tracking-[0.18em] text-white">Daily Sports</a>
          <nav class="hidden items-center gap-2 md:flex">
            <a href="${routes.home}" class="chip ${active === "home" ? "is-active" : ""}">Home</a>
            <a href="${routes.products}" class="chip ${active === "products" || active === "product-detail" ? "is-active" : ""}">Produk</a>
          </nav>
          <div id="auth-nav-slot" class="hidden items-center gap-3 md:flex"></div>
          <button id="mobile-menu-toggle" type="button" class="chip md:hidden">Menu</button>
        </div>
        <div id="mobile-menu" class="hidden border-t border-white/10 px-6 py-4 md:hidden">
          <div class="flex flex-col gap-3">
            <a href="${routes.home}" class="chip text-center ${active === "home" ? "is-active" : ""}">Home</a>
            <a href="${routes.products}" class="chip text-center ${active === "products" || active === "product-detail" ? "is-active" : ""}">Produk</a>
            <div id="mobile-auth-slot" class="flex flex-col gap-3"></div>
          </div>
        </div>
      </header>
    `;
  }

  function createFooter() {
    const container = document.querySelector("[data-site-footer]");

    if (!container) {
      return;
    }

    const routes = App.config.routes;

    container.innerHTML = `
      <footer class="border-t border-white/10 bg-slate-950/70">
        <div class="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-[1fr,auto] lg:px-8">
          <div>
            <a href="${routes.home}" class="display-font text-3xl uppercase tracking-[0.18em] text-white">Daily Sports</a>
            <p class="mt-4 max-w-lg text-sm leading-7 text-slate-400">
              Marketplace sepatu olahraga dan alat olahraga dengan tampilan modern, alur order ringan, dan panel admin yang siap dikembangkan.
            </p>
          </div>
          <div class="flex flex-col gap-3 text-sm text-slate-400">
            <a href="${routes.products}" class="transition hover:text-primary">Lihat Produk</a>
            <a href="${routes.login}" class="transition hover:text-primary">Login</a>
            <a href="${routes.register}" class="transition hover:text-primary">Register</a>
          </div>
        </div>
      </footer>
    `;
  }

  function createAdminSidebar() {
    const container = document.querySelector("[data-admin-sidebar]");

    if (!container) {
      return;
    }

    const routes = App.config.routes;
    const active = App.currentPage;

    container.className = "admin-sidebar";
    container.innerHTML = `
      <div class="flex h-full flex-col justify-between gap-8">
        <div>
          <a href="${routes.adminDashboard}" class="display-font text-3xl uppercase tracking-[0.18em] text-white">Daily Sports</a>
          <p class="mt-3 text-sm leading-7 text-slate-400">
            Admin panel untuk mengelola produk, kategori, stok, dan gambar produk.
          </p>
          <div id="admin-identity" class="mt-6 rounded-[22px] border border-white/10 bg-white/5 p-4 text-sm text-slate-300"></div>
          <nav class="mt-8 grid gap-2">
            <a href="${routes.adminDashboard}" class="sidebar-link ${active === "admin-dashboard" ? "is-active" : ""}">Dashboard <span>&rarr;</span></a>
            <a href="${routes.adminProducts}" class="sidebar-link ${active === "admin-products" || active === "admin-add-product" || active === "admin-edit-product" ? "is-active" : ""}">Produk <span>&rarr;</span></a>
            <a href="${routes.adminCategories}" class="sidebar-link ${active === "admin-categories" ? "is-active" : ""}">Kategori <span>&rarr;</span></a>
            <a href="${routes.adminStocks}" class="sidebar-link ${active === "admin-stocks" ? "is-active" : ""}">Stok <span>&rarr;</span></a>
          </nav>
        </div>
        <div class="grid gap-3">
          <a href="${routes.home}" class="btn-secondary">Kembali ke website</a>
          <button type="button" data-logout class="btn-primary">Logout</button>
        </div>
      </div>
    `;
  }

  function createToastContainer() {
    if (document.querySelector(".toast-stack")) {
      return;
    }

    const stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }

  function showToast(message, type) {
    createToastContainer();
    const stack = document.querySelector(".toast-stack");
    const item = document.createElement("div");
    item.className = `toast-item ${type || "success"}`;
    item.innerHTML = `<p class="text-sm font-semibold text-white">${App.escapeHtml(message)}</p>`;
    stack.appendChild(item);

    window.setTimeout(() => {
      item.remove();
    }, 3400);
  }

  function updateAuthNavigation(profile) {
    const desktopSlot = document.querySelector("#auth-nav-slot");
    const mobileSlot = document.querySelector("#mobile-auth-slot");
    const routes = App.config.routes;

    const content = profile
      ? `
          <a href="${profile.role === "admin" ? routes.adminDashboard : routes.products}" class="btn-secondary">
            ${profile.role === "admin" ? "Admin Dashboard" : "Belanja Sekarang"}
          </a>
          <button type="button" data-logout class="btn-primary">Logout</button>
        `
      : `
          <a href="${routes.login}" class="btn-secondary">Login</a>
          <a href="${routes.register}" class="btn-primary">Register</a>
        `;

    if (desktopSlot) {
      desktopSlot.innerHTML = content;
    }

    if (mobileSlot) {
      mobileSlot.innerHTML = content;
    }
  }

  function updateAdminIdentity(profile) {
    const container = document.querySelector("#admin-identity");

    if (!container) {
      return;
    }

    if (!profile) {
      container.innerHTML = "Sedang memuat akun admin...";
      return;
    }

    container.innerHTML = `
      <p class="text-xs uppercase tracking-[0.28em] text-primary">Logged in</p>
      <p class="mt-3 text-lg font-semibold text-white">${App.escapeHtml(profile.name || "Admin")}</p>
      <p class="mt-1 text-sm text-slate-400">Role: ${App.escapeHtml(profile.role)}</p>
    `;
  }

  function renderEmptyState(title, description) {
    return `
      <div class="empty-state">
        <div>
          <h3 class="text-2xl font-semibold text-white">${App.escapeHtml(title)}</h3>
          <p class="mt-3 max-w-md text-sm leading-7 text-slate-400">${App.escapeHtml(description)}</p>
        </div>
      </div>
    `;
  }

  function renderProductCard(product) {
    const categoryName = product.categories?.name || "Uncategorized";
    const imageUrl = product.image_url || App.fallbackImage;
    const stockLabel = Number(product.stock || 0) > 0 ? `Stok ${product.stock}` : "Stok habis";

    return `
      <article class="product-card">
        <a href="${App.config.routes.productDetail}?slug=${encodeURIComponent(product.slug)}" class="block">
          <div class="aspect-square overflow-hidden bg-slate-900">
            <img src="${imageUrl}" alt="${App.escapeHtml(product.name)}" class="h-full w-full object-cover transition duration-300 hover:scale-105">
          </div>
          <div class="p-5">
            <div class="mb-4 flex items-center justify-between gap-3">
              <span class="badge">${App.escapeHtml(categoryName)}</span>
              <span class="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">${App.escapeHtml(stockLabel)}</span>
            </div>
            <h3 class="text-xl font-semibold text-white">${App.escapeHtml(product.name)}</h3>
            <p class="mt-3 line-clamp-2 text-sm leading-7 text-slate-400">${App.escapeHtml(product.description || "Deskripsi produk belum tersedia.")}</p>
            <div class="mt-5 flex items-center justify-between gap-3">
              <strong class="text-xl text-white">${App.formatCurrency(product.price)}</strong>
              <span class="text-sm font-semibold text-primary">Detail</span>
            </div>
          </div>
        </a>
      </article>
    `;
  }

  function setFeedback(selectorOrElement, message, type) {
    const element = typeof selectorOrElement === "string"
      ? document.querySelector(selectorOrElement)
      : selectorOrElement;

    if (!element) {
      return;
    }

    const palette = {
      success: "text-primary",
      error: "text-orange-300",
      neutral: "text-slate-300"
    };

    element.className = `text-sm ${palette[type || "neutral"]}`;
    element.textContent = message || "";
  }

  function setButtonLoading(button, isLoading, loadingText) {
    if (!button) {
      return;
    }

    if (isLoading) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = loadingText || "Memproses...";
      button.classList.add("opacity-70", "cursor-not-allowed");
      return;
    }

    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
    button.classList.remove("opacity-70", "cursor-not-allowed");
  }

  function bindMobileMenu() {
    document.addEventListener("click", function (event) {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.id !== "mobile-menu-toggle") {
        return;
      }

      const menu = document.querySelector("#mobile-menu");

      if (menu) {
        menu.classList.toggle("hidden");
      }
    });
  }

  document.addEventListener("daily-sports:toast", function (event) {
    showToast(event.detail.message, event.detail.type);
  });

  document.addEventListener("DOMContentLoaded", function () {
    createHeader();
    createFooter();
    createAdminSidebar();
    createToastContainer();
    bindMobileMenu();

    if (!App.hasSupabaseConfig()) {
      App.notify("Supabase belum dikonfigurasi. Update assets/js/config.js terlebih dahulu.", "error");
    }
  });

  window.DailySportsUI = {
    showToast,
    updateAuthNavigation,
    updateAdminIdentity,
    renderEmptyState,
    renderProductCard,
    setFeedback,
    setButtonLoading
  };
})();
