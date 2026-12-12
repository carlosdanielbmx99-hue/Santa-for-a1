/* Santa Força — integração dos fluxos principais com o Supabase.
 * A origem remota é obrigatória para registros compartilhados. O cache local legado
 * nunca é promovido automaticamente para a nuvem e nunca substitui uma consulta que falhou.
 */
(() => {
  "use strict";

  const DB_KEY = "santa-forca-demo-v1";
  const $ = (id) => document.getElementById(id);
  const state = () => window.SF_APP_DATA || null;
  const isAdmin = () => window.SF_AUTH_USER?.role === "admin";
  const isStudent = () => window.SF_AUTH_USER?.role === "student";
  let busy = false;
  const MODULE_NAMES = ["athletes", "trainings", "attendance", "games", "notices"];
  window.SF_MODULE_STATUS = window.SF_MODULE_STATUS || {};
  MODULE_NAMES.forEach((name) => {
    if (!window.SF_MODULE_STATUS[name]) {
      window.SF_MODULE_STATUS[name] = { status: "loading", error: null };
    }
  });

  function setModuleStatus(name, status, error = null) {
    if (!MODULE_NAMES.includes(name)) return;
    window.SF_MODULE_STATUS[name] = {
      status,
      error: status === "error" ? String(error || "Erro desconhecido") : null
    };
    window.dispatchEvent(new CustomEvent("sf:module-status", {
      detail: { module: name, ...window.SF_MODULE_STATUS[name] }
    }));
  }

  function renderGamesContainerState() {
    const box = $("gameList") || $("gamesList");
    if (!box) return;
    const st = window.SF_MODULE_STATUS.games;
    if (st.status === "loading") {
      box.innerHTML = `<div class="sf-module-state">Carregando jogos...</div>`;
    } else if (st.status === "error") {
      box.innerHTML = `<div class="sf-module-state sf-module-state--error">Erro ao carregar jogos: ${st.error}</div>`;
    }
  }

  function renderNoticesContainerState() {
    const box = $("noticeList") || $("noticesList");
    if (!box) return;
    const st = window.SF_MODULE_STATUS.notices;
    if (st.status === "loading") {
      box.innerHTML = `<div class="sf-module-state">Carregando comunicados...</div>`;
    } else if (st.status === "error") {
      box.innerHTML = `<div class="sf-module-state sf-module-state--error">Erro ao carregar comunicados: ${st.error}</div>`;
    }
  }

  let cloudNotices = [];
  let cloudGames = [];
  let cloudAttendanceRows = [];
  let noticeUnsubscribe = null;
  let noticeSubscriptionPromise = null;
  let noticeSubscriptionGeneration = 0;

  // Mantém os comunicados sincronizados entre aparelhos usando Supabase Realtime.
  // A tabela notices continua sendo a fonte oficial; localStorage não é usado aqui.
  async function refreshCloudNotices() {
    const rows = await listRemote("notices", {
      order: { column: "published_at", ascending: false },
      limit: 100
    });
    const appState = state();
    if (!appState || !window.SF_AUTH_USER || window.SF_AUTH_USER.demo) return;
    cloudNotices = rows.map(mapNotice);
    appState.notices = cloudNotices;
    window.SF_CLOUD_NOTICES = cloudNotices;
    setModuleStatus("notices", "ready", null);
    if (window.sfEnhancements?.setCloudData) {
      window.sfEnhancements.setCloudData({
        trainings: [...(appState.trainings || []), ...(appState.archivedTrainings || [])],
        games: cloudGames,
        notices: cloudNotices,
        notifications: cloudNotices.map(n => ({ title: n.title, body: n.body, date: n.date }))
      });
    }
    if (typeof window.SF_APP_REFRESH === "function") window.SF_APP_REFRESH();
    if (window.sfUIv2?.refresh) window.sfUIv2.refresh();
    renderNoticesContainerState();
    window.dispatchEvent(new CustomEvent("sf:notices-updated", { detail: { count: cloudNotices.length } }));
  }

  function stopNoticeRealtime() {
    noticeSubscriptionGeneration += 1;
    const stop = noticeUnsubscribe;
    noticeUnsubscribe = null;
    noticeSubscriptionPromise = null;
    if (typeof stop === "function") {
      try { stop(); } catch (error) { console.warn("Falha ao encerrar canal de avisos", error); }
    }
  }

  async function startNoticeRealtime() {
    if (!window.SF_CLOUD_READY || !window.SF_DATA?.subscribe || noticeUnsubscribe || noticeSubscriptionPromise) return;
    const generation = ++noticeSubscriptionGeneration;
    noticeSubscriptionPromise = window.SF_DATA.subscribe("notices", () => {
      refreshCloudNotices().catch(error => {
        console.error("Santa Força: falha ao atualizar avisos em tempo real", error);
        setModuleStatus("notices", "error", error?.message || String(error));
        renderNoticesContainerState();
      });
    });
    try {
      const stop = await noticeSubscriptionPromise;
      if (generation !== noticeSubscriptionGeneration || !window.SF_AUTH_USER) {
        if (typeof stop === "function") stop();
      } else {
        noticeUnsubscribe = stop;
      }
    } catch (error) {
      console.error("Santa Força: não foi possível iniciar o Realtime dos avisos", error);
      banner(failMessage(error, "Não foi possível ativar a atualização automática dos comunicados."), "error");
    } finally {
      if (generation === noticeSubscriptionGeneration) noticeSubscriptionPromise = null;
    }
  }

  function banner(message, kind = "info") {
    const el = $("cloudStateBanner");
    if (!el) return;
    el.hidden = false;
    el.dataset.kind = kind;
    el.textContent = message;
  }

  function failMessage(error, fallback) {
    const msg = String(error?.message || "").trim();
    return msg ? `${fallback} ${msg}` : fallback;
  }

  function ageFromBirthDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return "";
    const now = new Date();
    let age = now.getFullYear() - date.getFullYear();
    const beforeBirthday = now.getMonth() < date.getMonth() ||
      (now.getMonth() === date.getMonth() && now.getDate() < date.getDate());
    if (beforeBirthday) age -= 1;
    return age >= 0 && age <= 110 ? String(age) : "";
  }

  function mapAthlete(row) {
    return {
      id: row.id,
      name: row.name || "",
      age: ageFromBirthDate(row.birth_date),
      birthDate: row.birth_date || "",
      category: row.category || "A definir",
      modality: row.modality || "Basquete",
      position: row.position || "",
      height: row.height ?? row.height_cm ?? "",
      photoPath: row.photo_path || "",
      photoUrl: "",
      contact: row.contact || "",
      notes: row.notes || "",
      createdAt: row.created_at || ""
    };
  }

  function mapTraining(row) {
    return {
      id: row.id,
      name: row.title || "Treinamento",
      date: row.training_date || "",
      time: row.training_time ? String(row.training_time).slice(0, 5) : "",
      place: row.place || "",
      focus: row.focus || "",
      archivedAt: row.archived_at || null,
      createdAt: row.created_at || ""
    };
  }

  function mapGame(row, includeRoster = true) {
    const roster = includeRoster ? (Array.isArray(row.roster) ? row.roster.join(", ") : (row.roster || "")) : "";
    return {
      id: row.id,
      opponent: row.opponent || "Adversário",
      date: row.game_date || "",
      time: row.game_time ? String(row.game_time).slice(0, 5) : "",
      place: row.place || "",
      us: row.home_score ?? null,
      them: row.away_score ?? null,
      roster
    };
  }

  function mapNotice(row) {
    const date = row.published_at ? new Date(row.published_at).toLocaleDateString("pt-BR") : "";
    return { id: row.id, title: row.title || "Comunicado", body: row.body || "", date, publishedAt: row.published_at || "" };
  }

  function convertAttendance(rows) {
    const grouped = {};
    for (const row of rows) {
      if (!grouped[row.training_id]) grouped[row.training_id] = {};
      grouped[row.training_id][row.athlete_id] = row.status === "present" ? "presente" : "ausente";
    }
    return grouped;
  }

  async function listRemote(table, options = {}) {
    if (!window.SF_DATA) throw new Error("A camada de dados Supabase não foi carregada.");
    return window.SF_DATA.list(table, options);
  }

  async function loadCloudState() {
    const appState = state();
    const account = window.SF_AUTH_USER;
    if (!appState || !account || account.demo) return;
    if (busy) return;
    busy = true;
    window.SF_CLOUD_READY = false;
    // Limpa o estado legado em memória assim que uma conta real entra. Isso evita
    // exibir por alguns instantes dados locais de outra conta enquanto a nuvem carrega.
    appState.athletes = [];
    appState.trainings = [];
    appState.archivedAthletes = [];
    appState.archivedTrainings = [];
    appState.attendance = {};
    appState.attendanceRows = [];
    appState.games = [];
    appState.notices = [];
    cloudAttendanceRows = [];
    cloudGames = [];
    cloudNotices = [];
    window.SF_CLOUD_NOTICES = [];
    if (window.sfEnhancements?.setCloudData) window.sfEnhancements.setCloudData({ trainings: [], games: [], notices: [], notifications: [] });
    if (typeof window.SF_APP_REFRESH === "function") window.SF_APP_REFRESH();
    if (window.sfUIv2?.refresh) window.sfUIv2.refresh();
    banner("Conectando ao Supabase e carregando os dados compartilhados…", "info");

    try {
      const student = account.role === "student";
      // Conta de atleta não depende de aprovação nem de vínculo administrativo.
      // Sem athlete_id, libera os módulos compartilhados, mas não consulta fichas/frequências de terceiros.
      const athleteQuery = student
        ? (account.athleteId
          ? listRemote("athletes", { select: "id,name,birth_date,category,modality,position,height,photo_path,contact,notes,created_at", filters: { id: account.athleteId } })
          : Promise.resolve([]))
        : listRemote("athletes", { order: { column: "name", ascending: true } });
      const attendanceQuery = student
        ? (account.athleteId
          ? listRemote("attendance", { filters: { athlete_id: account.athleteId }, order: { column: "marked_at", ascending: false } })
          : Promise.resolve([]))
        : listRemote("attendance", { order: { column: "marked_at", ascending: false } });

      MODULE_NAMES.forEach((m) => setModuleStatus(m, "loading", null));
      renderGamesContainerState();
      renderNoticesContainerState();

      const [athleteRes, trainingRes, attendanceRes, gameRes, noticeRes] = await Promise.allSettled([
        athleteQuery,
        listRemote("trainings", { order: { column: "training_date", ascending: true } }),
        attendanceQuery,
        listRemote("games", {
          select: student ? "id,opponent,game_date,game_time,place,home_score,away_score,created_at" : "*",
          order: { column: "game_date", ascending: true }
        }),
        listRemote("notices", { order: { column: "published_at", ascending: false }, limit: 100 })
      ]);

      if (athleteRes.status === "fulfilled") {
        appState.athletes = athleteRes.value.map(mapAthlete);
        setModuleStatus("athletes", "ready", null);
        const withPhotos = await Promise.all(appState.athletes.map(async athlete => {
          if (!athlete.photoPath || !window.SF_DATA?.createSignedUrl) return athlete;
          try { athlete.photoUrl = await window.SF_DATA.createSignedUrl(athlete.photoPath, 3600); } catch (photoError) { console.warn("Santa Força: não foi possível carregar a foto do atleta", photoError); }
          return athlete;
        }));
        appState.athletes = withPhotos;
      } else {
        appState.athletes = [];
        setModuleStatus("athletes", "error", athleteRes.reason?.message || String(athleteRes.reason));
      }

      if (trainingRes.status === "fulfilled") {
        appState.trainings = trainingRes.value.filter(row => !row.archived_at).map(mapTraining);
        appState.archivedTrainings = trainingRes.value.filter(row => !!row.archived_at).map(mapTraining);
        setModuleStatus("trainings", "ready", null);
      } else {
        appState.trainings = [];
        appState.archivedTrainings = [];
        setModuleStatus("trainings", "error", trainingRes.reason?.message || String(trainingRes.reason));
      }

      appState.archivedAthletes = [];

      if (attendanceRes.status === "fulfilled") {
        appState.attendance = convertAttendance(attendanceRes.value);
        cloudAttendanceRows = attendanceRes.value;
        appState.attendanceRows = attendanceRes.value;
        setModuleStatus("attendance", "ready", null);
      } else {
        appState.attendance = {};
        cloudAttendanceRows = [];
        appState.attendanceRows = [];
        setModuleStatus("attendance", "error", attendanceRes.reason?.message || String(attendanceRes.reason));
      }

      if (gameRes.status === "fulfilled") {
        cloudGames = gameRes.value.map(row => mapGame(row, !student));
        appState.games = cloudGames;
        setModuleStatus("games", "ready", null);
      } else {
        cloudGames = [];
        appState.games = [];
        setModuleStatus("games", "error", gameRes.reason?.message || String(gameRes.reason));
      }

      if (noticeRes.status === "fulfilled") {
        cloudNotices = noticeRes.value.map(mapNotice);
        appState.notices = cloudNotices;
        setModuleStatus("notices", "ready", null);
      } else {
        cloudNotices = [];
        appState.notices = [];
        setModuleStatus("notices", "error", noticeRes.reason?.message || String(noticeRes.reason));
      }

      window.SF_CLOUD_READY = true;
      window.SF_CLOUD_NOTICES = cloudNotices;
      if (window.sfEnhancements?.setCloudData) {
        window.sfEnhancements.setCloudData({
          trainings: [...appState.trainings, ...appState.archivedTrainings],
          games: cloudGames,
          notices: cloudNotices,
          notifications: cloudNotices.map(n => ({ title: n.title, body: n.body, date: n.date }))
        });
      }
      if (typeof window.SF_APP_REFRESH === "function") window.SF_APP_REFRESH();
      renderGamesContainerState();
      renderNoticesContainerState();
      if (window.sfUIv2?.refresh) window.sfUIv2.refresh();
      banner(`Dados sincronizados com o Supabase. ${student ? (account.athleteId ? "Você está vendo sua ficha e frequência, além dos conteúdos compartilhados." : "Sua conta está ativa. Agenda, jogos e comunicados compartilhados estão disponíveis; a ficha e a frequência aparecerão quando houver identificação segura do cadastro.") : "Cadastros, agenda e chamadas foram carregados do banco."}`, "success");
      window.dispatchEvent(new CustomEvent("sf:cloud-loaded", { detail: { role: account.role } }));
      startNoticeRealtime();
    } catch (error) {
      window.SF_CLOUD_READY = false;
      appState.athletes = [];
      appState.trainings = [];
      appState.archivedAthletes = [];
      appState.archivedTrainings = [];
      appState.attendance = {};
      appState.attendanceRows = [];
      cloudAttendanceRows = [];
      cloudGames = [];
      appState.games = [];
      appState.notices = [];
      window.SF_CLOUD_NOTICES = [];
      if (window.sfEnhancements?.setCloudData) window.sfEnhancements.setCloudData({ trainings: [], games: [], notices: [], notifications: [] });
      if (typeof window.SF_APP_REFRESH === "function") window.SF_APP_REFRESH();
      window.dispatchEvent(new CustomEvent("sf:cloud-failed", { detail: { message: error?.message || "Falha de sincronização" } }));
      banner(failMessage(error, "Não foi possível carregar os dados compartilhados. O aplicativo não exibirá o cache local como se fosse a base oficial. Verifique a sessão, o esquema e as políticas RLS do Supabase."), "error");
      console.error("Santa Força: falha ao carregar dados do Supabase", error);
    } finally {
      busy = false;
    }
  }

  function requireAdmin() {
    if (!isAdmin()) throw new Error("Esta operação está disponível somente para o administrador.");
    if (!window.SF_CLOUD_READY) throw new Error("Os dados do Supabase ainda não foram carregados. Tente novamente após a sincronização.");
  }

  async function saveAthlete(form) {
    requireAdmin();
    const id = $("athleteId").value;
    const name = $("athleteName").value.trim();
    if (!name) throw new Error("Informe o nome do atleta.");
    const photoFile = $("athletePhoto")?.files?.[0] || null;
    let photoPath = null;
    if (photoFile) {
      if (!["image/jpeg","image/png","image/webp"].includes(photoFile.type) || photoFile.size > 2 * 1024 * 1024) {
        throw new Error("A foto deve ser JPG, PNG ou WEBP e ter no máximo 2 MB.");
      }
      const uploaded = await window.SF_DATA.uploadPrivate(photoFile, "athlete-photos");
      photoPath = uploaded.path;
    }
    const payload = {
      name,
      birth_date: $("athleteAge").value || null,
      height: $("athleteHeight").value ? Number($("athleteHeight").value) : null,
      category: $("athleteCategory").value || null,
      modality: $("athleteModality").value.trim() || "Basquete",
      position: $("athletePosition").value.trim() || null,
      contact: $("athleteContact").value.trim() || null,
      notes: $("athleteNotes").value.trim() || null
    };
    if (photoPath) payload.photo_path = photoPath;
    if (id) await window.SF_DATA.update("athletes", id, payload);
    else await window.SF_DATA.insert("athletes", payload);
    $("athleteDialog").close();
    form.reset();
    await loadCloudState();
    banner("Ficha do atleta salva no Supabase.", "success");
  }

  async function saveTraining(form) {
    requireAdmin();
    const id = $("trainingId").value;
    const name = $("trainingName").value.trim();
    const date = $("trainingDate").value;
    if (!name || !date) throw new Error("Informe o nome e a data do treinamento.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("A data está em formato inválido. Selecione novamente a data do treinamento.");
    const payload = {
      title: name,
      training_date: date,
      training_time: $("trainingTime").value || null,
      place: $("trainingPlace").value.trim() || null,
      focus: $("trainingFocus").value.trim() || null,
      archived_at: null
    };
    if (id) await window.SF_DATA.update("trainings", id, payload);
    else await window.SF_DATA.insert("trainings", payload);
    $("trainingDialog").close();
    form.reset();
    await loadCloudState();
    banner("Treinamento publicado no Supabase e disponível na agenda compartilhada.", "success");
  }

  async function archiveTraining(id) {
    requireAdmin();
    const item = state()?.trainings.find(training => training.id === id);
    if (!item || !window.confirm(`Arquivar “${item.name}”? O histórico de frequência será preservado.`)) return;
    await window.SF_DATA.update("trainings", id, { archived_at: new Date().toISOString() });
    await loadCloudState();
    banner("Treinamento arquivado. O histórico de chamadas foi preservado.", "success");
  }

  async function saveAttendance(button) {
    requireAdmin();
    const trainingId = $("attendanceTraining")?.value;
    const athleteId = button.dataset.athlete;
    if (!trainingId || !athleteId) throw new Error("Selecione um treinamento e um atleta.");
    const status = button.dataset.mark === "presente" ? "present" : "absent";
    button.disabled = true;
    try {
      await window.SF_DATA.upsert("attendance", {
        training_id: trainingId,
        athlete_id: athleteId,
        status,
        marked_by: window.SF_AUTH_USER.id
      }, "training_id,athlete_id");
      await loadCloudState();
    } finally { button.disabled = false; }
  }

  async function clearAttendance() {
    requireAdmin();
    const trainingId = $("attendanceTraining")?.value;
    if (!trainingId) return;
    if (!window.confirm("Remover todos os registros desta chamada? Esta ação não poderá ser desfeita.")) return;
    await window.SF_DATA.removeWhere("attendance", { training_id: trainingId });
    await loadCloudState();
  }

  async function saveNotice(form) {
    requireAdmin();
    const authUserId = window.SF_AUTH_USER?.id;
    if (!authUserId) {
      throw new Error("É necessário estar autenticado com um usuário válido para salvar o comunicado.");
    }
    const id = form.dataset.editId;
    const payload = {
      title: $("noticeTitle").value.trim(),
      body: $("noticeBody").value.trim(),
      published_by: authUserId
    };
    if (!payload.title || !payload.body) throw new Error("Preencha o título e a mensagem do comunicado.");
    if (id) await window.SF_DATA.update("notices", id, payload);
    else await window.SF_DATA.insert("notices", payload);
    $("noticeDialog").close();
    form.reset();
    delete form.dataset.editId;
    await loadCloudState();
  }

  async function deleteNotice(id) {
    requireAdmin();
    if (!window.confirm("Excluir este comunicado publicado?")) return;
    await window.SF_DATA.remove("notices", id);
    await loadCloudState();
  }

  async function saveGame(form) {
    requireAdmin();
    const id = form.dataset.editId;
    const opponent = $("gameOpponent").value.trim();
    const date = $("gameDate").value;
    if (!opponent || !date) throw new Error("Informe o adversário e a data do jogo.");
    const roster = $("gameRoster").value.trim();
    const payload = {
      opponent,
      game_date: date,
      game_time: $("gameTime").value || null,
      place: $("gamePlace").value.trim() || null,
      home_score: $("gameUs").value === "" ? null : Number($("gameUs").value),
      away_score: $("gameThem").value === "" ? null : Number($("gameThem").value),
      roster: roster ? roster.split(",").map(value => value.trim()).filter(Boolean) : []
    };
    if (id) await window.SF_DATA.update("games", id, payload);
    else await window.SF_DATA.insert("games", payload);
    $("gameDialog").close();
    form.reset();
    delete form.dataset.editId;
    await loadCloudState();
  }

  async function deleteGame(id) {
    requireAdmin();
    if (!window.confirm("Excluir este jogo do calendário compartilhado?")) return;
    await window.SF_DATA.remove("games", id);
    await loadCloudState();
  }

  async function finishLiveGame() {
    requireAdmin();
    let match = null;
    try { match = JSON.parse(localStorage.getItem("sf-live-match") || "null"); } catch { /* estado inválido */ }
    if (!match || !match.opponent || !match.date) throw new Error("Não existe uma partida válida em andamento para finalizar.");
    const payload = {
      opponent: String(match.opponent).trim(),
      game_date: match.date,
      game_time: null,
      place: match.place ? String(match.place).trim() : null,
      home_score: Number.isFinite(Number(match.home)) ? Number(match.home) : null,
      away_score: Number.isFinite(Number(match.away)) ? Number(match.away) : null,
      roster: []
    };
    if (!payload.opponent || !payload.game_date) throw new Error("Adversário e data são obrigatórios.");
    if (!match.gameId) throw new Error("Este placar não está vinculado a um evento do calendário. Cancele e inicie a partida selecionando um evento.");
    await window.SF_DATA.update("games", match.gameId, {
      home_score: payload.home_score,
      away_score: payload.away_score
    });
    localStorage.removeItem("sf-live-match");
    await loadCloudState();
    window.sfModulesV21?.render?.("live-score");
    banner("Resultado atualizado no evento original do calendário. Nenhuma partida duplicada foi criada.", "success");
  }

  function showFormError(form, error) {
    const dialog = form?.closest("dialog");
    if (!dialog) return;
    let box = dialog.querySelector("[data-sf-form-error]");
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-sf-form-error", "");
      box.setAttribute("role", "alert");
      box.setAttribute("aria-live", "assertive");
      box.style.cssText = "display:block;margin:10px 0;padding:12px;border:1px solid #a94b4b;border-radius:10px;background:#321b1b;color:#ffd0cc;font-size:13px;line-height:1.45;overflow-wrap:anywhere";
      const submit = form.querySelector('[type="submit"]');
      if (submit?.parentElement) submit.parentElement.insertBefore(box, submit);
      else form.appendChild(box);
    }
    box.textContent = `Não foi possível salvar: ${error?.message || String(error || "Erro desconhecido")}`;
    box.hidden = false;
    if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  }

  function runSafely(action, form = null) {
    return Promise.resolve().then(action).catch(error => {
      console.error("Santa Força: operação Supabase não concluída", error);
      if (form) showFormError(form, error);
      banner(failMessage(error, "A operação não foi confirmada pelo Supabase."), "error");
      return false;
    });
  }

  // Intercepta os formulários antes dos handlers legados locais. Nenhum sucesso é
  // informado enquanto o Supabase não confirmar a gravação.
  document.addEventListener("submit", event => {
    const form = event.target;
    const handlers = {
      athleteForm: saveAthlete,
      trainingForm: saveTraining,
      noticeForm: saveNotice,
      gameForm: saveGame
    };
    const handler = form && handlers[form.id];
    if (!handler) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!window.SF_CLOUD_READY) {
      banner("A gravação foi bloqueada porque a conexão com o Supabase ainda não está pronta.", "error");
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    const oldError = form.querySelector("[data-sf-form-error]");
    if (oldError) oldError.remove();
    if (submit) submit.disabled = true;
    runSafely(() => handler(form), form).finally(() => { if (submit) submit.disabled = false; });
  }, true);

  // Ações da lista também usam a base remota; exclusão de atleta fica bloqueada
  // porque a tabela atual não possui arquivamento e o histórico usa FK RESTRICT.
  document.addEventListener("click", event => {
    const target = event.target;
    const athleteDelete = target.closest?.("[data-delete-athlete]");
    const trainingDelete = target.closest?.("[data-delete-training]");
    const mark = target.closest?.("[data-mark]");
    const clear = target.closest?.("#clearCall");
    const noticeDelete = target.closest?.("[data-del-notice]");
    const gameDelete = target.closest?.("[data-del-game]");
    const liveFinish = target.closest?.('[data-sf-action="finish-live"]');

    if (athleteDelete) {
      event.preventDefault(); event.stopImmediatePropagation();
      banner("A exclusão/arquivamento de atletas foi bloqueada: o esquema remoto atual não tem archived_at e o histórico de chamadas referencia a ficha. Nenhum dado foi removido.", "info");
      return;
    }
    const action = trainingDelete ? () => archiveTraining(trainingDelete.dataset.deleteTraining)
      : mark ? () => saveAttendance(mark)
      : clear ? () => clearAttendance()
      : noticeDelete ? () => deleteNotice(noticeDelete.dataset.delNotice)
      : gameDelete ? () => deleteGame(gameDelete.dataset.delGame)
      : liveFinish ? () => finishLiveGame()
      : null;
    if (action) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (!window.SF_CLOUD_READY) {
        banner("A conexão com o Supabase ainda não está pronta. A ação não foi salva localmente.", "error");
        return;
      }
      runSafely(action);
    }
  }, true);

  window.addEventListener("sf:app-auth-ready", loadCloudState);
  window.addEventListener("sf:signed-out", () => {
    stopNoticeRealtime();
    window.SF_CLOUD_READY = false;
    cloudAttendanceRows = []; cloudGames = []; cloudNotices = [];
    window.SF_CLOUD_NOTICES = [];
    const appState = state();
    if (appState) {
      appState.athletes = []; appState.trainings = []; appState.archivedAthletes = [];
      appState.archivedTrainings = []; appState.attendance = {}; appState.attendanceRows = []; cloudAttendanceRows = []; cloudGames = []; appState.games = []; appState.notices = [];
      window.SF_CLOUD_NOTICES = [];
      if (window.sfEnhancements?.setCloudData) window.sfEnhancements.setCloudData({ trainings: [], games: [], notices: [], notifications: [] });
      if (typeof window.SF_APP_REFRESH === "function") window.SF_APP_REFRESH();
    }
    banner("Entre com sua conta para carregar os dados do projeto.", "info");
  });

  const style = document.createElement("style");
  style.textContent = `
    .cloud-state-banner{margin:0 0 16px;padding:12px 14px;border:1px solid #5c5034;border-radius:12px;background:#1b1a16;color:#e7d8ab;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
    .cloud-state-banner[data-kind="success"]{border-color:#356b51;background:#14251d;color:#bde7cd}
    .cloud-state-banner[data-kind="error"]{border-color:#754040;background:#2b1919;color:#ffc7c0}
    .cloud-state-banner[hidden]{display:none!important}
    body.sf-role-student #page-games [data-edit-game],body.sf-role-student #page-games [data-del-game]{display:none!important}
    #athleteList [data-delete-athlete]{display:none!important}
    .dashboard-personal-attendance{display:grid;gap:8px;margin-top:14px}
    .personal-attendance-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;background:#121416;border:1px solid #34302a;border-radius:10px}
    .personal-attendance-row span{display:grid;gap:3px;min-width:0}
    .personal-attendance-row b{font-size:12px;overflow-wrap:anywhere}
    .personal-attendance-row small{color:#9a9da3;font-size:10px}
    .personal-attendance-row strong{font-size:11px;color:#e5c978;white-space:nowrap}
    .personal-attendance-row strong[data-status="absent"]{color:#efa1a1}
  `;
  document.head.append(style);
  window.SF_CLOUD_APP = Object.freeze({ reload: loadCloudState, isReady: () => !!window.SF_CLOUD_READY });
  window.SF_CLOUD_READY = false;
})();
