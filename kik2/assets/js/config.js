(function () {
  const currentPage = document.body?.dataset.page || "";
  const isAdminPage = currentPage.startsWith("admin-");
  const publicBase = isAdminPage ? ".." : ".";
  const adminBase = isAdminPage ? "." : "./admin";
  const fallbackImage = "https://placehold.co/800x800/08111f/dce7f5?text=Daily+Sports";

  window.DAILY_SPORTS_CONFIG = {
    appName: "Daily Sports",
    supabaseUrl: "https://nbjioycfothjtnocfvli.supabase.co",
    supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5iamlveWNmb3RoanRub2NmdmxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwMzIyMTgsImV4cCI6MjA5MDYwODIxOH0.JKsq2GoQm1g60_wrRJy2z7HFu5vUVyYpfxaib6PNe3E",
    storageBucket: "product-images",
    whatsappNumber: "6285891388433",
    lowStockThreshold: 5,
    routes: {
      home: `${publicBase}/index.html`,
      products: `${publicBase}/products.html`,
      productDetail: `${publicBase}/product-detail.html`,
      login: `${publicBase}/login.html`,
      register: `${publicBase}/register.html`,
      adminDashboard: `${adminBase}/dashboard.html`,
      adminProducts: `${adminBase}/products.html`,
      adminAddProduct: `${adminBase}/add-product.html`,
      adminEditProduct: `${adminBase}/edit-product.html`,
      adminCategories: `${adminBase}/categories.html`,
      adminStocks: `${adminBase}/stocks.html`
    }
  };

  const config = window.DAILY_SPORTS_CONFIG;

  function hasSupabaseConfig() {
    return !config.supabaseUrl.includes("YOUR_PROJECT") && !config.supabaseAnonKey.includes("YOUR_SUPABASE");
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  }

  function formatDate(value) {
    if (!value) {
      return "-";
    }

    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(value));
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  function updateQueryParams(nextParams) {
    const params = new URLSearchParams(window.location.search);

    Object.entries(nextParams).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        params.delete(key);
        return;
      }

      params.set(key, value);
    });

    const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    window.history.replaceState({}, "", nextUrl);
  }

  function buildWhatsAppLink(productName) {
    const message = `halo, saya ingin pesan ${productName}`;
    return `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function notify(message, type) {
    document.dispatchEvent(new CustomEvent("daily-sports:toast", {
      detail: {
        message,
        type: type || "success"
      }
    }));
  }

  window.DailySportsApp = {
    currentPage,
    isAdminPage,
    hasSupabaseConfig,
    formatCurrency,
    formatDate,
    slugify,
    escapeHtml,
    getQueryParam,
    updateQueryParams,
    buildWhatsAppLink,
    notify,
    fallbackImage,
    config
  };
})();
