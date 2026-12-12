/* Santa Força 2.2.2 — autenticação Supabase.
 * O papel sempre é lido de public.profiles; o cliente nunca escolhe permissões.
 */
(() => {
  "use strict";
  const cfg = window.SF_SUPABASE_CONFIG || {};
  let clientPromise = null;
  const configured = () => /^https:\/\//i.test(cfg.projectUrl || "") &&
    typeof cfg.publishableKey === "string" && cfg.publishableKey.trim().length > 10;

  async function getClient() {
    if (!configured()) throw new Error("Supabase não configurado. Confira supabase-config.js.");
    if (!clientPromise) {
      clientPromise = (async () => {
        // Tenta provedores ESM alternativos caso o CDN principal esteja indisponível.
        const sources = [
          "https://esm.sh/@supabase/supabase-js@2",
          "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
          "https://esm.run/@supabase/supabase-js@2"
        ];
        let sdk = null;
        let lastError = null;
        for (const source of sources) {
          try {
            sdk = await import(source);
            if (typeof sdk.createClient === "function") break;
            sdk = null;
            throw new Error("O módulo carregado não exportou createClient.");
          } catch (error) {
            lastError = error;
          }
        }
        if (!sdk) {
          throw new Error(
            "Não foi possível carregar a biblioteca do Supabase. " +
            "Verifique a conexão com a internet ou a disponibilidade dos CDNs. " +
            (lastError?.message || "")
          );
        }
        return sdk.createClient(cfg.projectUrl, cfg.publishableKey, {
          auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
        });
      })().catch(error => {
        // Permite tentar novamente em vez de manter uma Promise rejeitada para sempre.
        clientPromise = null;
        throw error;
      });
    }
    return clientPromise;
  }

  async function profileFor(client, user) {
    const { data, error } = await client.from("profiles")
      .select("user_id, role, display_name, full_name, nickname, athlete_id, birth_date, contact")
      .eq("user_id", user.id).maybeSingle();
    if (error) {
      const parts = [
        error.message,
        error.code ? `Código: ${error.code}` : "",
        error.details ? `Detalhes: ${error.details}` : "",
        error.hint ? `Dica: ${error.hint}` : ""
      ].filter(Boolean);
      throw new Error(`Falha ao consultar public.profiles: ${parts.join(" | ")}`);
    }
    if (!data) throw new Error("A conta foi criada, mas o perfil ainda não apareceu. Verifique o gatilho de profiles.");
    if (!["admin", "student"].includes(data.role)) throw new Error("Papel de acesso inválido no perfil.");
    return data;
  }

  function accountFrom(user, profile) {
    return {
      id: user.id, email: user.email || "", role: profile.role,
      displayName: profile.display_name || profile.full_name || profile.nickname || "",
      fullName: profile.full_name || "", nickname: profile.nickname || "",
      athleteId: profile.athlete_id || null, demo: false
    };
  }

  async function signIn(email, password, requestedRole) {
    const client = await getClient();
    if (!["admin", "student"].includes(requestedRole)) throw new Error("Selecione Administrador ou Atleta.");
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data?.user) throw new Error("E-mail ou senha inválidos, ou conta indisponível.");
    try {
      const profile = await profileFor(client, data.user);
      if (profile.role !== requestedRole) throw new Error(profile.role === "admin"
        ? "Esta conta é administrativa. Selecione Administrador."
        : "Esta conta é de atleta. Selecione Atleta.");
      return accountFrom(data.user, profile);
    } catch (err) {
      await client.auth.signOut();
      throw err;
    }
  }

  // Cadastro público, quando habilitado no Supabase, sempre recebe role=student pelo trigger.
  function authRedirectUrl() {
    const configuredUrl = typeof cfg.authRedirectUrl === "string" ? cfg.authRedirectUrl.trim() : "";
    const current = configuredUrl || window.location.href.split("#")[0];
    try {
      const url = new URL(current);
      const localHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
      if (url.protocol !== "https:" || localHost) return null;
      return url.href;
    } catch { return null; }
  }

  async function signUpAthlete({ email, password, fullName, nickname = "", birthDate = "", contact = "" }) {
    const client = await getClient();
    if (!email || !password || password.length < 8 || !fullName?.trim() || !birthDate || !contact?.trim()) {
      throw new Error("Informe nome, e-mail, senha, data de nascimento e contato.");
    }
    const redirectTo = authRedirectUrl();
    const options = { data: { full_name: fullName.trim(), nickname: nickname.trim(), birth_date: birthDate, contact: contact.trim() } };
    if (redirectTo) options.emailRedirectTo = redirectTo;
    const { data, error } = await client.auth.signUp({ email: email.trim(), password, options });
    if (error) {
      const message = String(error.message || "");
      if (/rate limit|too many requests/i.test(message)) {
        throw new Error("O Supabase limitou temporariamente os envios de e-mail. Aguarde o período de bloqueio ou ajuste o provedor SMTP/limites no painel Supabase; o aplicativo não pode contornar esse limite.");
      }
      throw new Error(error.message || "Não foi possível criar a conta.");
    }
    return { userId: data.user?.id || null, needsEmailConfirmation: !data.session,
      message: "Cadastro recebido. O banco cria automaticamente o perfil e a ficha esportiva do atleta, vinculando os dois registros. O acesso fica disponível após a confirmação do e-mail, se ela estiver habilitada no Supabase." };
  }

  async function resetPassword(email) {
    const client = await getClient();
    if (!email?.trim()) throw new Error("Informe o e-mail da conta.");
    const redirectTo = authRedirectUrl();
    const options = redirectTo ? { redirectTo } : {};
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), options);
    if (error) throw new Error(error.message || "Não foi possível enviar o e-mail de recuperação.");
    return true;
  }

  async function updatePassword(password) {
    const client = await getClient();
    if (!password || password.length < 8) throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new Error(error.message || "Não foi possível atualizar a senha.");
    return true;
  }

  async function signOut() {
    const client = await getClient();
    const { error } = await client.auth.signOut();
    if (error) throw new Error("Falha ao encerrar a sessão no Supabase.");
    window.dispatchEvent(new Event("sf:signed-out"));
  }

  async function restoreSession() {
    if (!configured()) return;
    try {
      const client = await getClient();
      const { data, error } = await client.auth.getSession();
      if (error || !data?.session?.user) return;
      const profile = await profileFor(client, data.session.user);
      window.dispatchEvent(new CustomEvent("sf:authenticated", { detail: accountFrom(data.session.user, profile) }));
    } catch (err) { console.warn("Sessão Santa Força não restaurada:", err?.message || err); }
  }

  async function getClientForApp() { return getClient(); }
  window.SF_AUTH = Object.freeze({
    isConfigured: configured, getClient: getClientForApp, signIn, signUpAthlete,
    resetPassword, updatePassword, signOut, restoreSession
  });
  window.addEventListener("DOMContentLoaded", restoreSession, { once: true });
})();
