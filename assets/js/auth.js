(function () {
  const App = window.DailySportsApp;
  const UI = window.DailySportsUI;
  const Supabase = window.DailySportsSupabase;
  const state = {
    session: null,
    user: null,
    profile: null
  };

  function canUseAuth() {
    return Supabase && Supabase.isConfigured;
  }

  function normalizeProfileError(error) {
    if (error?.message?.includes("public.profiles") || error?.message?.includes("schema cache")) {
      return new Error("Tabel public.profiles belum ada di Supabase. Jalankan database/schema.sql lalu coba login lagi.");
    }

    return error;
  }

  async function ensureProfile(user) {
    if (!user || !canUseAuth()) {
      return null;
    }

    const supabase = Supabase.ensureClient();
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw normalizeProfileError(error);
    }

    if (profile) {
      return profile;
    }

    const payload = {
      id: user.id,
      name: user.user_metadata?.name || user.email?.split("@")[0] || "Daily Sports User",
      role: "user"
    };

    const { data: insertedProfile, error: insertError } = await supabase
      .from("profiles")
      .upsert(payload)
      .select("*")
      .single();

    if (insertError) {
      throw normalizeProfileError(insertError);
    }

    return insertedProfile;
  }

  async function hydrateAuth() {
    if (!canUseAuth()) {
      UI.updateAuthNavigation(null);
      UI.updateAdminIdentity(null);
      return null;
    }

    const supabase = Supabase.ensureClient();
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    state.session = data.session;
    state.user = data.session?.user || null;
    state.profile = state.user ? await ensureProfile(state.user) : null;

    UI.updateAuthNavigation(state.profile);
    UI.updateAdminIdentity(state.profile);

    return state.profile;
  }

  function redirectByRole(profile) {
    if (!profile) {
      window.location.href = App.config.routes.login;
      return;
    }

    window.location.href = profile.role === "admin"
      ? App.config.routes.adminDashboard
      : App.config.routes.home;
  }

  async function handleLogin(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = form.querySelector('button[type="submit"]');
    const email = form.email.value.trim();
    const password = form.password.value;

    try {
      UI.setButtonLoading(submitButton, true, "Sedang login...");
      UI.setFeedback("#auth-feedback", "Memeriksa akun...", "neutral");

      const supabase = Supabase.ensureClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        throw error;
      }

      const profile = await ensureProfile(data.user);
      UI.setFeedback("#auth-feedback", "Login berhasil. Mengarahkan...", "success");
      App.notify("Login berhasil.", "success");
      redirectByRole(profile);
    } catch (error) {
      UI.setFeedback("#auth-feedback", error.message, "error");
      App.notify(error.message, "error");
    } finally {
      UI.setButtonLoading(submitButton, false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = form.querySelector('button[type="submit"]');
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;

    try {
      UI.setButtonLoading(submitButton, true, "Mendaftarkan akun...");
      UI.setFeedback("#auth-feedback", "Membuat akun baru...", "neutral");

      const supabase = Supabase.ensureClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name
          }
        }
      });

      if (error) {
        throw error;
      }

      if (data.user && data.session) {
        await ensureProfile(data.user);
      }

      if (data.session) {
        UI.setFeedback("#auth-feedback", "Registrasi berhasil. Mengarahkan ke marketplace...", "success");
        App.notify("Akun berhasil dibuat.", "success");
        redirectByRole({ role: "user" });
        return;
      }

      UI.setFeedback(
        "#auth-feedback",
        "Registrasi berhasil. Silakan cek email untuk verifikasi lalu login.",
        "success"
      );
      App.notify("Registrasi berhasil. Cek email verifikasi kamu.", "success");
    } catch (error) {
      UI.setFeedback("#auth-feedback", error.message, "error");
      App.notify(error.message, "error");
    } finally {
      UI.setButtonLoading(submitButton, false);
    }
  }

  async function signOut() {
    if (!canUseAuth()) {
      window.location.href = App.config.routes.login;
      return;
    }

    const supabase = Supabase.ensureClient();
    await supabase.auth.signOut();
    state.session = null;
    state.user = null;
    state.profile = null;
    UI.updateAuthNavigation(null);
    UI.updateAdminIdentity(null);
    App.notify("Kamu sudah logout.", "success");
    window.location.href = App.config.routes.login;
  }

  async function requireAdmin() {
    const profile = await hydrateAuth();

    if (!profile) {
      window.location.href = App.config.routes.login;
      return null;
    }

    if (profile.role !== "admin") {
      App.notify("Halaman admin hanya bisa diakses akun admin.", "error");
      window.location.href = App.config.routes.home;
      return null;
    }

    return profile;
  }

  function bindForms() {
    const loginForm = document.querySelector("#login-form");
    const registerForm = document.querySelector("#register-form");

    if (loginForm) {
      loginForm.addEventListener("submit", handleLogin);
    }

    if (registerForm) {
      registerForm.addEventListener("submit", handleRegister);
    }
  }

  function bindLogout() {
    document.addEventListener("click", function (event) {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const button = target.closest("[data-logout]");

      if (!button) {
        return;
      }

      signOut().catch(function (error) {
        App.notify(error.message, "error");
      });
    });
  }

  function watchAuthState() {
    if (!canUseAuth()) {
      return;
    }

    const supabase = Supabase.ensureClient();

    supabase.auth.onAuthStateChange(function (_event, session) {
      state.session = session;
      state.user = session?.user || null;

      Promise.resolve(state.user ? ensureProfile(state.user) : null)
        .then(function (profile) {
          state.profile = profile;
          UI.updateAuthNavigation(profile);
          UI.updateAdminIdentity(profile);
        })
        .catch(function () {
          UI.updateAuthNavigation(null);
        });
    });
  }

  document.addEventListener("DOMContentLoaded", async function () {
    bindForms();
    bindLogout();
    watchAuthState();

    if (!canUseAuth()) {
      return;
    }

    const profile = await hydrateAuth().catch(function (error) {
      App.notify(error.message, "error");
      return null;
    });

    if ((App.currentPage === "login" || App.currentPage === "register") && profile) {
      redirectByRole(profile);
      return;
    }

  });

  window.DailySportsAuth = {
    getState: function () {
      return {
        session: state.session,
        user: state.user,
        profile: state.profile
      };
    },
    hydrateAuth,
    ensureProfile,
    requireAdmin,
    signOut
  };
})();
