/* Santa Força — camada de dados remotos. RLS no Supabase é a autoridade final. */
(() => {
  "use strict";
  const TABLES = new Set([
    "profiles","athletes","trainings","attendance","games","notices","competitions","sf_project_settings",
    "player_game_stats","physical_assessments","training_plans","exercise_library",
    "team_lineups","tactical_plays","sf_reminders","team_media","team_documents",
    "game_score_events","conversations","conversation_members","messages","sf_project_settings"
  ]);
  const ADMIN_WRITE = new Set([
    "athletes","trainings","attendance","games","notices","competitions",
    "player_game_stats","physical_assessments","training_plans","exercise_library",
    "team_lineups","tactical_plays","sf_reminders","team_media","team_documents","game_score_events"
  ]);
  const MEMBER_READ = new Set([
    "profiles","athletes","trainings","attendance","games","notices","competitions",
    "player_game_stats","physical_assessments","exercise_library","training_plans",
    "team_lineups","tactical_plays","sf_reminders","conversations","conversation_members","messages"
  ]);
  const account = () => window.SF_AUTH_USER || null;
  async function client() {
    if (!window.SF_AUTH?.isConfigured?.()) throw new Error("Conecte o Supabase antes de acessar os dados.");
    if (!account() || account().demo) throw new Error("Entre com uma conta autenticada para acessar dados online.");
    return window.SF_AUTH.getClient();
  }
  function assertTable(table) {
    if (!TABLES.has(table)) throw new Error("Tabela não permitida nesta versão.");
  }
  async function list(table, options = {}) {
    assertTable(table);
    if (!MEMBER_READ.has(table)) throw new Error("Acesso de leitura não disponível.");
    const sb = await client();
    let q = sb.from(table).select(options.select || "*");
    if (options.filters) for (const [column, value] of Object.entries(options.filters)) q = q.eq(column, value);
    if (options.order) q = q.order(options.order.column, { ascending: options.order.ascending !== false });
    if (Number.isInteger(options.limit)) q = q.limit(Math.min(options.limit, 500));
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }
  async function insert(table, rows) {
    assertTable(table);
    if (!account() || account().role !== "admin" || !ADMIN_WRITE.has(table)) throw new Error("Somente o administrador pode cadastrar estes dados.");
    const sb = await client();
    const { data, error } = await sb.from(table).insert(rows).select();
    if (error) throw error;
    return data;
  }
  async function update(table, id, changes, idColumn = "id") {
    assertTable(table);
    if (table === "profiles") {
      const forbidden = ["role","athlete_id","user_id","id"];
      if (Object.keys(changes || {}).some(k => forbidden.includes(k))) throw new Error("Campos de permissão e vínculo não podem ser alterados pelo aplicativo.");
      if (account()?.role !== "student" && account()?.role !== "admin") throw new Error("Sessão inválida.");
      const sb = await client();
      const { data, error } = await sb.from("profiles").update(changes).eq("user_id", id).select().single();
      if (error) throw error;
      return data;
    }
    if (account()?.role !== "admin" || !ADMIN_WRITE.has(table)) throw new Error("Somente o administrador pode editar estes dados.");
    const sb = await client();
    const { data, error } = await sb.from(table).update(changes).eq(idColumn, id).select().single();
    if (error) throw error;
    return data;
  }
  async function upsert(table, rows, onConflict) {
    assertTable(table);
    if (account()?.role !== "admin" || !ADMIN_WRITE.has(table)) throw new Error("Somente o administrador pode gravar estes dados.");
    if (!onConflict) throw new Error("Informe a chave de conflito para evitar registros duplicados.");
    const sb = await client();
    const { data, error } = await sb.from(table).upsert(rows, { onConflict }).select();
    if (error) throw error;
    return data || [];
  }
  async function remove(table, id, idColumn = "id") {
    assertTable(table);
    if (account()?.role !== "admin" || !ADMIN_WRITE.has(table)) throw new Error("Somente o administrador pode excluir estes dados.");
    const sb = await client();
    const { error } = await sb.from(table).delete().eq(idColumn, id);
    if (error) throw error;
    return true;
  }
  async function removeWhere(table, filters) {
    assertTable(table);
    if (account()?.role !== "admin" || !ADMIN_WRITE.has(table)) throw new Error("Somente o administrador pode excluir estes dados.");
    if (!filters || !Object.keys(filters).length) throw new Error("A exclusão exige pelo menos um filtro específico.");
    const sb = await client();
    let query = sb.from(table).delete();
    for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
    const { error } = await query;
    if (error) throw error;
    return true;
  }
  async function uploadPrivate(file, folder = "team") {
    if (account()?.role !== "admin") throw new Error("Somente o administrador pode enviar arquivos.");
    const maxBytes = 50 * 1024 * 1024;
    if (!(file instanceof File) || !file.size || file.size > maxBytes) throw new Error("Arquivo inválido ou maior que 50 MB.");
    const allowed = ["image/jpeg","image/png","image/webp","application/pdf","text/plain","video/mp4","video/webm","video/quicktime"];
    if (!allowed.includes(file.type)) throw new Error("Formato não permitido. Use JPG, PNG, WEBP, MP4, WEBM ou MOV.");
    const isVideo = file.type.startsWith("video/");
    if (isVideo && file.size > 50 * 1024 * 1024) throw new Error("O vídeo ultrapassa o limite de 50 MB.");
    const sb = await client();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${folder}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
    const { data, error } = await sb.storage.from("sf-team-media").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return { path: data.path, fileName: file.name, mimeType: file.type, fileSize: file.size };
  }
  async function createSignedUrl(path, expiresIn = 3600) {
    if (!path) return null;
    const sb = await client();
    const { data, error } = await sb.storage.from("sf-team-media").createSignedUrl(path, expiresIn);
    if (error) throw error;
    return data?.signedUrl || null;
  }
  async function removePrivate(path) {
    if (account()?.role !== "admin") throw new Error("Somente o administrador pode remover arquivos.");
    if (!path) return true;
    const sb = await client();
    const { error } = await sb.storage.from("sf-team-media").remove([path]);
    if (error) throw error;
    return true;
  }
  async function downloadPrivate(path) {
    const sb = await client();
    const { data, error } = await sb.storage.from("sf-team-media").download(path);
    if (error) throw error;
    return data;
  }
  function subscribe(table, callback, filter) {
    assertTable(table);
    let channel;
    return client().then(sb => {
      channel = sb.channel(`sf-${table}-${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, callback)
        .subscribe();
      return () => { if (channel) sb.removeChannel(channel); };
    });
  }
  window.SF_DATA = Object.freeze({ list, insert, upsert, update, remove, removeWhere, uploadPrivate, createSignedUrl, removePrivate, downloadPrivate, subscribe });
})();
