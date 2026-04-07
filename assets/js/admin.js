(function () {
  const App = window.DailySportsApp;
  const UI = window.DailySportsUI;
  const Auth = window.DailySportsAuth;
  const Products = window.DailySportsProducts;
  const Supabase = window.DailySportsSupabase;

  async function fetchDashboardCounts() {
    const supabase = Supabase.ensureClient();
    const productCountQuery = supabase.from("products").select("*", { count: "exact", head: true });
    const categoryCountQuery = supabase.from("categories").select("*", { count: "exact", head: true });
    const lowStockQuery = supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .lte("stock", App.config.lowStockThreshold);

    const [productCount, categoryCount, lowStock] = await Promise.all([
      productCountQuery,
      categoryCountQuery,
      lowStockQuery
    ]);

    return {
      products: productCount.count || 0,
      categories: categoryCount.count || 0,
      lowStock: lowStock.count || 0
    };
  }

  async function fetchProductsWithCategory() {
    return Products.fetchProducts();
  }

  async function fetchRecentStockLogs(limit) {
    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase
      .from("stock_logs")
      .select("id, type, quantity, note, created_at, products(name)")
      .order("created_at", { ascending: false })
      .limit(limit || 8);

    if (error) {
      throw error;
    }

    return data || [];
  }

  async function fetchProductById(id) {
    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name, slug, description, price, stock, image_url, category_id")
      .eq("id", id)
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async function renderDashboard() {
    const statsContainer = document.querySelector("#dashboard-stats");
    const recentProductsList = document.querySelector("#recent-products-list");
    const lowStockList = document.querySelector("#low-stock-list");
    const recentStockLogs = document.querySelector("#recent-stock-logs");

    const [counts, products, logs] = await Promise.all([
      fetchDashboardCounts(),
      fetchProductsWithCategory(),
      fetchRecentStockLogs(5)
    ]);

    const totalUnits = products.reduce(function (sum, product) {
      return sum + Number(product.stock || 0);
    }, 0);

    statsContainer.innerHTML = [
      { label: "Produk", value: counts.products, detail: "Total item terdaftar di katalog" },
      { label: "Kategori", value: counts.categories, detail: "Kategori yang aktif dipakai" },
      { label: "Total Unit", value: totalUnits, detail: "Akumulasi stok semua produk" },
      { label: "Low Stock", value: counts.lowStock, detail: `Stok <= ${App.config.lowStockThreshold}` }
    ].map(function (item) {
      return `
        <article class="stat-card">
          <p class="text-sm uppercase tracking-[0.28em] text-slate-400">${item.label}</p>
          <p class="mt-4 text-4xl font-semibold text-white">${item.value}</p>
          <p class="mt-3 text-sm leading-7 text-slate-400">${item.detail}</p>
        </article>
      `;
    }).join("");

    recentProductsList.innerHTML = products.slice(0, 5).length
      ? products.slice(0, 5).map(function (product) {
        return `
          <div class="rounded-[22px] border border-white/10 bg-white/5 p-4">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="text-lg font-semibold text-white">${App.escapeHtml(product.name)}</p>
                <p class="mt-1 text-sm text-slate-400">${App.escapeHtml(product.categories?.name || "Tanpa kategori")}</p>
              </div>
              <span class="text-sm font-semibold text-primary">${App.formatCurrency(product.price)}</span>
            </div>
          </div>
        `;
      }).join("")
      : UI.renderEmptyState("Belum ada produk", "Tambahkan produk pertama dari admin.");

    const lowStockProducts = products.filter(function (product) {
      return Number(product.stock || 0) <= App.config.lowStockThreshold;
    }).slice(0, 5);

    lowStockList.innerHTML = lowStockProducts.length
      ? lowStockProducts.map(function (product) {
        return `
          <div class="rounded-[22px] border border-white/10 bg-white/5 p-4">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="font-semibold text-white">${App.escapeHtml(product.name)}</p>
                <p class="mt-1 text-sm text-slate-400">${App.escapeHtml(product.categories?.name || "Tanpa kategori")}</p>
              </div>
              <span class="badge">${product.stock}</span>
            </div>
          </div>
        `;
      }).join("")
      : UI.renderEmptyState("Stok aman", "Belum ada produk yang masuk kategori stok menipis.");

    recentStockLogs.innerHTML = logs.length
      ? logs.map(function (log) {
        return `
          <div class="rounded-[22px] border border-white/10 bg-white/5 p-4">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="font-semibold text-white">${App.escapeHtml(log.products?.name || "Produk")}</p>
                <p class="mt-1 text-sm text-slate-400">${App.escapeHtml(log.note || "Update stok")}</p>
              </div>
              <div class="text-right">
                <p class="font-semibold ${log.type === "out" ? "text-orange-300" : "text-primary"}">${log.type === "out" ? "-" : "+"}${log.quantity}</p>
                <p class="mt-1 text-xs text-slate-500">${App.formatDate(log.created_at)}</p>
              </div>
            </div>
          </div>
        `;
      }).join("")
      : UI.renderEmptyState("Belum ada log stok", "Perubahan stok akan muncul di sini.");
  }

  async function renderAdminProducts() {
    const tableBody = document.querySelector("#admin-products-table");
    const meta = document.querySelector("#admin-product-meta");
    const searchInput = document.querySelector("#admin-product-search");
    const products = await fetchProductsWithCategory();
    let keyword = "";

    function renderRows() {
      const filtered = products.filter(function (product) {
        const haystack = `${product.name} ${product.description} ${product.categories?.name || ""}`.toLowerCase();
        return !keyword || haystack.includes(keyword.toLowerCase());
      });

      meta.textContent = `${filtered.length} produk ditampilkan`;

      tableBody.innerHTML = filtered.length
        ? filtered.map(function (product) {
          return `
            <tr class="border-b border-white/10">
              <td class="px-4 py-4">
                <div class="flex items-center gap-4">
                  <img src="${product.image_url || App.fallbackImage}" alt="${App.escapeHtml(product.name)}" class="h-14 w-14 rounded-2xl object-cover">
                  <div>
                    <p class="font-semibold text-white">${App.escapeHtml(product.name)}</p>
                    <p class="mt-1 text-xs text-slate-400">${App.escapeHtml(product.slug)}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-4 text-slate-300">${App.escapeHtml(product.categories?.name || "-")}</td>
              <td class="px-4 py-4 text-slate-300">${App.formatCurrency(product.price)}</td>
              <td class="px-4 py-4 text-slate-300">${product.stock}</td>
              <td class="px-4 py-4">
                <div class="flex flex-wrap gap-2">
                  <a href="${App.config.routes.adminEditProduct}?id=${product.id}" class="btn-secondary text-sm">Edit</a>
                  <button type="button" data-delete-product="${product.id}" data-image-url="${product.image_url || ""}" class="btn-danger text-sm">Hapus</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")
        : `<tr><td colspan="5" class="px-4 py-6">${UI.renderEmptyState("Belum ada produk", "Tambahkan produk pertama dari halaman add product.")}</td></tr>`;
    }

    searchInput?.addEventListener("input", function (event) {
      keyword = event.target.value.trim();
      renderRows();
    });

    tableBody.addEventListener("click", async function (event) {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const button = target.closest("[data-delete-product]");

      if (!button) {
        return;
      }

      const productId = button.dataset.deleteProduct;
      const imageUrl = button.dataset.imageUrl;

      if (!window.confirm("Hapus produk ini?")) {
        return;
      }

      try {
        const supabase = Supabase.ensureClient();
        const { error } = await supabase.from("products").delete().eq("id", productId);

        if (error) {
          throw error;
        }

        await Supabase.removeProductImage(imageUrl);
        App.notify("Produk berhasil dihapus.", "success");
        window.location.reload();
      } catch (error) {
        App.notify(error.message, "error");
      }
    });

    renderRows();
  }

  async function populateCategorySelect(selectElement, selectedValue) {
    const categories = await Products.fetchCategories();

    selectElement.innerHTML = categories.length
      ? categories.map(function (category) {
        return `<option value="${category.id}" ${String(selectedValue) === String(category.id) ? "selected" : ""}>${App.escapeHtml(category.name)}</option>`;
      }).join("")
      : '<option value="">Belum ada kategori</option>';
  }

  function bindImagePreview() {
    const input = document.querySelector("#product-image");
    const preview = document.querySelector("#image-preview");

    if (!input || !preview) {
      return;
    }

    input.addEventListener("change", function (event) {
      const file = event.target.files?.[0];

      if (!file) {
        return;
      }

      preview.src = URL.createObjectURL(file);
    });
  }

  async function createStockLog(productId, type, quantity, note) {
    const supabase = Supabase.ensureClient();
    const { error } = await supabase.from("stock_logs").insert({
      product_id: productId,
      type,
      quantity,
      note
    });

    if (error) {
      throw error;
    }
  }

  async function handleProductForm(isEdit) {
    const form = document.querySelector("#product-form");
    const categorySelect = document.querySelector("#product-category");
    const feedback = document.querySelector("#product-form-feedback");
    const preview = document.querySelector("#image-preview");
    const meta = document.querySelector("#edit-product-meta");

    if (!form || !categorySelect) {
      return;
    }

    let existingProduct = null;

    await populateCategorySelect(categorySelect);
    bindImagePreview();

    if (isEdit) {
      const id = App.getQueryParam("id");

      if (!id) {
        UI.setFeedback(feedback, "ID produk tidak ditemukan di URL.", "error");
        return;
      }

      existingProduct = await fetchProductById(id);
      await populateCategorySelect(categorySelect, existingProduct.category_id);

      form.name.value = existingProduct.name;
      form.description.value = existingProduct.description;
      form.price.value = existingProduct.price;
      form.stock.value = existingProduct.stock;
      preview.src = existingProduct.image_url || App.fallbackImage;

      if (meta) {
        meta.textContent = `Slug saat ini: ${existingProduct.slug}`;
      }
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const submitButton = form.querySelector('button[type="submit"]');
      const imageFile = form.image.files?.[0];

      try {
        UI.setButtonLoading(submitButton, true, isEdit ? "Menyimpan perubahan..." : "Menyimpan produk...");
        UI.setFeedback(feedback, "Memproses data produk...", "neutral");

        const supabase = Supabase.ensureClient();
        let imageUrl = existingProduct?.image_url || "";

        if (imageFile) {
          imageUrl = await Supabase.uploadProductImage(imageFile);
        }

        const nextSlugBase = App.slugify(form.name.value);
        const originalSlugBase = existingProduct ? App.slugify(existingProduct.name) : "";
        const nextSlug = isEdit && originalSlugBase === nextSlugBase
          ? existingProduct.slug
          : `${nextSlugBase}-${Date.now().toString().slice(-6)}`;

        const payload = {
          name: form.name.value.trim(),
          slug: nextSlug,
          description: form.description.value.trim(),
          price: Number(form.price.value),
          stock: Number(form.stock.value),
          category_id: Number(form.category_id.value),
          image_url: imageUrl
        };

        if (isEdit && existingProduct) {
          const { error } = await supabase.from("products").update(payload).eq("id", existingProduct.id);

          if (error) {
            throw error;
          }

          if (imageFile && existingProduct.image_url && existingProduct.image_url !== imageUrl) {
            await Supabase.removeProductImage(existingProduct.image_url);
          }

          const stockDifference = Number(form.stock.value) - Number(existingProduct.stock);

          if (stockDifference !== 0) {
            await createStockLog(
              existingProduct.id,
              stockDifference > 0 ? "in" : "out",
              Math.abs(stockDifference),
              "Penyesuaian stok dari form edit produk"
            );
          }

          App.notify("Produk berhasil diperbarui.", "success");
        } else {
          const { data, error } = await supabase.from("products").insert(payload).select("id").single();

          if (error) {
            throw error;
          }

          if (payload.stock > 0) {
            await createStockLog(data.id, "in", payload.stock, "Stok awal saat produk dibuat");
          }

          App.notify("Produk berhasil ditambahkan.", "success");
        }

        window.location.href = App.config.routes.adminProducts;
      } catch (error) {
        UI.setFeedback(feedback, error.message, "error");
        App.notify(error.message, "error");
      } finally {
        UI.setButtonLoading(submitButton, false);
      }
    });
  }

  async function renderCategoriesPage() {
    const form = document.querySelector("#category-form");
    const tableBody = document.querySelector("#category-list");
    const feedback = document.querySelector("#category-form-feedback");

    async function loadCategories() {
      const categories = await Products.fetchCategories();
      tableBody.innerHTML = categories.length
        ? categories.map(function (category) {
          return `
            <tr class="border-b border-white/10">
              <td class="px-4 py-4">
                <input type="text" value="${App.escapeHtml(category.name)}" data-category-name="${category.id}" class="field min-w-[220px]">
              </td>
              <td class="px-4 py-4 text-slate-300">${App.escapeHtml(category.slug)}</td>
              <td class="px-4 py-4">
                <div class="flex flex-wrap gap-2">
                  <button type="button" data-save-category="${category.id}" class="btn-secondary text-sm">Simpan</button>
                  <button type="button" data-delete-category="${category.id}" class="btn-danger text-sm">Hapus</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")
        : `<tr><td colspan="3" class="px-4 py-6">${UI.renderEmptyState("Belum ada kategori", "Tambahkan kategori pertama dari form di samping.")}</td></tr>`;
    }

    await loadCategories();

    form?.addEventListener("submit", async function (event) {
      event.preventDefault();
      const submitButton = form.querySelector('button[type="submit"]');

      try {
        UI.setButtonLoading(submitButton, true, "Menyimpan...");
        const supabase = Supabase.ensureClient();
        const name = form.name.value.trim();
        const slug = App.slugify(name);

        const { error } = await supabase.from("categories").insert({
          name,
          slug
        });

        if (error) {
          throw error;
        }

        form.reset();
        UI.setFeedback(feedback, "Kategori berhasil ditambahkan.", "success");
        App.notify("Kategori berhasil ditambahkan.", "success");
        await loadCategories();
      } catch (error) {
        UI.setFeedback(feedback, error.message, "error");
        App.notify(error.message, "error");
      } finally {
        UI.setButtonLoading(submitButton, false);
      }
    });

    tableBody.addEventListener("click", async function (event) {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const saveButton = target.closest("[data-save-category]");
      const deleteButton = target.closest("[data-delete-category]");
      const supabase = Supabase.ensureClient();

      try {
        if (saveButton) {
          const categoryId = saveButton.dataset.saveCategory;
          const input = document.querySelector(`[data-category-name="${categoryId}"]`);
          const name = input.value.trim();

          const { error } = await supabase
            .from("categories")
            .update({
              name,
              slug: App.slugify(name)
            })
            .eq("id", categoryId);

          if (error) {
            throw error;
          }

          App.notify("Kategori berhasil diperbarui.", "success");
          await loadCategories();
        }

        if (deleteButton) {
          if (!window.confirm("Hapus kategori ini?")) {
            return;
          }

          const categoryId = deleteButton.dataset.deleteCategory;
          const { error } = await supabase.from("categories").delete().eq("id", categoryId);

          if (error) {
            throw error;
          }

          App.notify("Kategori berhasil dihapus.", "success");
          await loadCategories();
        }
      } catch (error) {
        App.notify(error.message, "error");
      }
    });
  }

  async function renderStocksPage() {
    const productList = document.querySelector("#stock-product-list");
    const logList = document.querySelector("#stock-log-list");
    const meta = document.querySelector("#stock-page-meta");

    async function loadStockPage() {
      const [products, logs] = await Promise.all([
        fetchProductsWithCategory(),
        fetchRecentStockLogs(8)
      ]);

      meta.textContent = `${products.length} produk siap diupdate`;

      productList.innerHTML = products.length
        ? products.map(function (product) {
          return `
            <article class="rounded-[24px] border border-white/10 bg-white/5 p-5">
              <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p class="text-lg font-semibold text-white">${App.escapeHtml(product.name)}</p>
                  <p class="mt-1 text-sm text-slate-400">${App.escapeHtml(product.categories?.name || "Tanpa kategori")}</p>
                </div>
                <span class="badge">Stok ${product.stock}</span>
              </div>
              <form data-stock-form="${product.id}" data-current-stock="${product.stock}" class="mt-5 grid gap-3 md:grid-cols-[1fr,140px,1fr,auto]">
                <select name="type" class="field">
                  <option value="in">Tambah stok</option>
                  <option value="out">Kurangi stok</option>
                </select>
                <input name="quantity" type="number" min="1" class="field" placeholder="Qty" required>
                <input name="note" type="text" class="field" placeholder="Catatan perubahan stok">
                <button type="submit" class="btn-primary">Update</button>
              </form>
            </article>
          `;
        }).join("")
        : UI.renderEmptyState("Belum ada produk", "Tambahkan produk terlebih dahulu untuk mulai mengelola stok.");

      logList.innerHTML = logs.length
        ? logs.map(function (log) {
          return `
            <div class="rounded-[22px] border border-white/10 bg-white/5 p-4">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="font-semibold text-white">${App.escapeHtml(log.products?.name || "Produk")}</p>
                  <p class="mt-1 text-sm text-slate-400">${App.escapeHtml(log.note || "Tanpa catatan")}</p>
                </div>
                <div class="text-right">
                  <p class="font-semibold ${log.type === "out" ? "text-orange-300" : "text-primary"}">${log.type === "out" ? "-" : "+"}${log.quantity}</p>
                  <p class="mt-1 text-xs text-slate-500">${App.formatDate(log.created_at)}</p>
                </div>
              </div>
            </div>
          `;
        }).join("")
        : UI.renderEmptyState("Belum ada log stok", "Riwayat perubahan stok akan muncul setelah ada update.");
    }

    await loadStockPage();

    productList.addEventListener("submit", async function (event) {
      const form = event.target;

      if (!(form instanceof HTMLFormElement) || !form.matches("[data-stock-form]")) {
        return;
      }

      event.preventDefault();

      const submitButton = form.querySelector('button[type="submit"]');
      const productId = Number(form.dataset.stockForm);
      const currentStock = Number(form.dataset.currentStock);
      const quantity = Number(form.quantity.value);
      const type = form.type.value;
      const note = form.note.value.trim() || "Update stok dari halaman stocks";
      const nextStock = type === "out" ? currentStock - quantity : currentStock + quantity;

      if (nextStock < 0) {
        App.notify("Stok tidak boleh kurang dari nol.", "error");
        return;
      }

      try {
        UI.setButtonLoading(submitButton, true, "Menyimpan...");
        const supabase = Supabase.ensureClient();
        const { error } = await supabase
          .from("products")
          .update({
            stock: nextStock
          })
          .eq("id", productId);

        if (error) {
          throw error;
        }

        await createStockLog(productId, type, quantity, note);
        App.notify("Stok berhasil diperbarui.", "success");
        await loadStockPage();
      } catch (error) {
        App.notify(error.message, "error");
      } finally {
        UI.setButtonLoading(submitButton, false);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async function () {
    if (!App.isAdminPage || !Supabase || !Supabase.isConfigured) {
      return;
    }

    const adminProfile = await Auth.requireAdmin().catch(function (error) {
      App.notify(error.message, "error");
      return null;
    });

    if (!adminProfile) {
      return;
    }

    try {
      if (App.currentPage === "admin-dashboard") {
        await renderDashboard();
      }

      if (App.currentPage === "admin-products") {
        await renderAdminProducts();
      }

      if (App.currentPage === "admin-add-product") {
        await handleProductForm(false);
      }

      if (App.currentPage === "admin-edit-product") {
        await handleProductForm(true);
      }

      if (App.currentPage === "admin-categories") {
        await renderCategoriesPage();
      }

      if (App.currentPage === "admin-stocks") {
        await renderStocksPage();
      }
    } catch (error) {
      App.notify(error.message, "error");
    }
  });
})();
