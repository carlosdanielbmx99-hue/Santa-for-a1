// Santa Força 2.2.5 — Camada de Dados Supabase
(function (global) {
  "use strict";

  const TABLES = new Set([
    "athletes",
    "profiles",
    "project_settings",
    "conversations",
    "conversation_members",
    "messages"
  ]);

  const ADMIN_WRITE = new Set([
    "athletes",
    "profiles",
    "project_settings",
    "conversations",
    "conversation_members",
    "messages"
  ]);

  const AUTHENTICATED_WRITE = new Set([
    "messages",
    "conversations",
    "conversation_members"
  ]);

  function account() {
    return global.SF_ACTIVE_ACCOUNT || { role: "student", userId: null };
  }

  function client() {
    if (!global.SF_SUPABASE_CLIENT) {
      throw new Error("Cliente Supabase não inicializado.");
    }
    return global.SF_SUPABASE_CLIENT;
  }

  function ensureTable(table) {
    if (!TABLES.has(table)) {
      throw new Error(`Tabela não permitida: ${table}`);
    }
  }

  async function selectAll(table, { orderBy = null, ascending = true, eq = null } = {}) {
    ensureTable(table);
    let query = client().from(table).select("*");
    if (eq && typeof eq === "object") {
      for (const [k, v] of Object.entries(eq)) {
        query = query.eq(k, v);
      }
    }
    if (orderBy) {
      query = query.order(orderBy, { ascending });
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message || `Falha ao ler ${table}.`);
    return data || [];
  }

  async function insert(table, rows) {
    ensureTable(table);
    if (!account()) throw new Error("Sessão inválida.");
    if (!AUTHENTICATED_WRITE.has(table) && (account().role !== "admin" || !ADMIN_WRITE.has(table))) {
      throw new Error("Somente o administrador pode cadastrar estes dados.");
    }
    const payload = Array.isArray(rows) ? rows : [rows];
    const { data, error } = await client().from(table).insert(payload).select();
    if (error) throw new Error(error.message || `Falha ao inserir em ${table}.`);
    return data || [];
  }

  async function upsert(table, rows, onConflict = "id") {
    ensureTable(table);
    if (!account()) throw new Error("Sessão inválida.");
    if (!AUTHENTICATED_WRITE.has(table) && (account().role !== "admin" || !ADMIN_WRITE.has(table))) {
      throw new Error("Somente o administrador pode atualizar estes dados.");
    }
    const payload = Array.isArray(rows) ? rows : [rows];
    const { data, error } = await client().from(table).upsert(payload, { onConflict }).select();
    if (error) throw new Error(error.message || `Falha ao salvar em ${table}.`);
    return data || [];
  }

  async function updateById(table, id, patch) {
    ensureTable(table);
    if (!account()) throw new Error("Sessão inválida.");
    if (account().role !== "admin" || !ADMIN_WRITE.has(table)) {
      throw new Error("Somente o administrador pode editar estes dados.");
    }
    const { data, error } = await client().from(table).update(patch).eq("id", id).select();
    if (error) throw new Error(error.message || `Falha ao atualizar ${table}.`);
    return data?.[0] || null;
  }

  function subscribe(table, callback, filter = null) {
    ensureTable(table);
    const channelName = `sf-rt-${table}-${filter ? filter.replace(/[^a-zA-Z0-9_-]/g, "_") : "all"}-${Date.now()}`;
    const pgConfig = { event: "*", schema: "public", table };
    if (filter) pgConfig.filter = filter;

    const channel = client()
      .channel(channelName)
      .on("postgres_changes", pgConfig, (payload) => {
        if (typeof callback === "function") callback(payload);
      })
      .subscribe();

    return () => {
      try {
        client().removeChannel(channel);
      } catch (_) {}
    };
  }

  global.SF_DATA = {
    selectAll,
    insert,
    upsert,
    updateById,
    subscribe
  };
})(window);
