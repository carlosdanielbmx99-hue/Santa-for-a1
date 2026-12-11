// Santa Força 2.2.5 — Autenticação Supabase
(function (global) {
  "use strict";

  function getConfig() {
    return global.SF_SUPABASE_CONFIG || {
      url: global.SUPABASE_URL || "",
      anonKey: global.SUPABASE_ANON_KEY || ""
    };
  }

  function authRedirectUrl() {
    try {
      return new URL(window.location.href).origin + window.location.pathname;
    } catch (_) {
      return undefined;
    }
  }

  let _client = null;

  async function getClient() {
    if (_client) return _client;
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) {
      throw new Error("Configuração do Supabase ausente.");
    }
    if (!global.supabase || typeof global.supabase.createClient !== "function") {
      throw new Error("SDK do Supabase não carregado.");
    }
    _client = global.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return _client;
  }

  async function signInWithEmail(email, password) {
    const client = await getClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || "")
    });
    if (error) throw new Error(error.message || "Falha ao entrar.");
    return data;
  }

  async function signUpAthlete({ email, password, fullName, nickname = "", birthDate = "", contact = "" }) {
    const client = await getClient();
    if (!email || !password || password.length < 8 || !fullName?.trim()) {
      throw new Error("Informe nome completo, e-mail e senha com pelo menos 8 caracteres.");
    }
    if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      throw new Error("Informe uma data de nascimento válida.");
    }
    if (!contact?.trim()) {
      throw new Error("Informe um número de contato.");
    }

    // Valida capacidade configurada no Supabase antes de registrar
    const { data: hasSpace, error: capErr } = await client.rpc("sf_check_athlete_capacity");
    if (!capErr && hasSpace === false) {
      throw new Error("O limite máximo de atletas configurado pelo administrador foi atingido.");
    }

    const redirectTo = authRedirectUrl();
    const options = {
      data: {
        full_name: fullName.trim(),
        nickname: nickname.trim(),
        birth_date: birthDate,
        contact: contact.trim()
      }
    };
    if (redirectTo) options.emailRedirectTo = redirectTo;

    const { data, error } = await client.auth.signUp({ email: email.trim(), password, options });
    if (error) throw new Error(error.message || "Não foi possível criar a conta.");

    return {
      userId: data.user?.id || null,
      needsEmailConfirmation: !data.session,
      message: "Conta e ficha esportiva criadas no Supabase com sucesso."
    };
  }

  async function signOut() {
    const client = await getClient();
    const { error } = await client.auth.signOut();
    if (error) throw new Error(error.message || "Erro ao sair.");
  }

  async function getSession() {
    const client = await getClient();
    const { data } = await client.auth.getSession();
    return data?.session || null;
  }

  global.SF_AUTH = {
    getClient,
    signInWithEmail,
    signUpAthlete,
    signOut,
    getSession
  };
})(window);
