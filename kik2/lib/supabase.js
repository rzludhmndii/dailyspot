(function () {
  const App = window.DailySportsApp;

  function createClientInstance() {
    if (!window.supabase || !App.hasSupabaseConfig()) {
      return null;
    }

    return window.supabase.createClient(
      App.config.supabaseUrl,
      App.config.supabaseAnonKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );
  }

  let client = createClientInstance();

  function getClient() {
    if (!client) {
      client = createClientInstance();
    }

    return client;
  }

  function ensureClient() {
    const supabase = getClient();

    if (!supabase) {
      throw new Error("Konfigurasi Supabase belum diisi. Silakan update assets/js/config.js.");
    }

    return supabase;
  }

  async function uploadProductImage(file) {
    const supabase = ensureClient();
    const extension = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
    const path = `products/${fileName}`;

    const { data, error } = await supabase.storage
      .from(App.config.storageBucket)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: true
      });

    if (error) {
      throw error;
    }

    const { data: publicUrl } = supabase.storage
      .from(App.config.storageBucket)
      .getPublicUrl(data.path);

    return publicUrl.publicUrl;
  }

  function getStoragePathFromUrl(publicUrl) {
    const marker = `/storage/v1/object/public/${App.config.storageBucket}/`;
    const position = publicUrl.indexOf(marker);

    if (position === -1) {
      return null;
    }

    return decodeURIComponent(publicUrl.slice(position + marker.length));
  }

  async function removeProductImage(publicUrl) {
    if (!publicUrl) {
      return;
    }

    const supabase = ensureClient();
    const path = getStoragePathFromUrl(publicUrl);

    if (!path) {
      return;
    }

    await supabase.storage.from(App.config.storageBucket).remove([path]);
  }

  window.DailySportsSupabase = {
    getClient,
    ensureClient,
    uploadProductImage,
    removeProductImage,
    isConfigured: App.hasSupabaseConfig()
  };
})();
