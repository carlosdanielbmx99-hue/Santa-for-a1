// Santa Força 2.2.5 — Aplicação Cloud, Ficha Completa, Limite, Chat Realtime e Pendências
(function (global) {
  "use strict";

  const GENERAL_CONVERSATION_ID = "00000000-0000-0000-0000-000000000001";

  const appState = {
    role: "student",
    userId: null,
    athletes: [],
    profiles: [],
    conversations: [],
    messages: [],
    activeConversationId: GENERAL_CONVERSATION_ID,
    projectSettings: {
      id: "default",
      project_name: "Santa Força",
      project_description: "Projeto esportivo social · Esporte, oportunidade e transformação.",
      max_athletes: null
    }
  };

  let unsubscribers = [];

  function isAdmin() {
    return appState.role === "admin";
  }

  function state() {
    return appState;
  }

  function showToast(msg, type = "info") {
    const el = document.getElementById("sfToast");
    if (!el) return;
    el.textContent = msg;
    el.dataset.type = type;
    el.hidden = false;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.hidden = true;
    }, 3800);
  }

  function normalizeAthlete(row) {
    return {
      id: row.id,
      name: row.name || "",
      birthDate: row.birth_date || "",
      contact: row.contact || "",
      category: row.category || "A definir",
      notes: row.notes || "",
      heightCm: row.height_cm != null ? Number(row.height_cm) : null,
      position: row.position || "",
      jerseyNumber: row.jersey_number != null ? Number(row.jersey_number) : null,
      gamesPlayed: Number(row.games_played ?? 0),
      pointsTotal: Number(row.points_total ?? 0),
      assistsTotal: Number(row.assists_total ?? 0),
      reboundsTotal: Number(row.rebounds_total ?? 0)
    };
  }

  function computeAgeFromDate(birthDateStr) {
    if (!birthDateStr) return null;
    const parts = String(birthDateStr).split("-");
    if (parts.length !== 3) return null;
    const bDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const now = new Date();
    let age = now.getFullYear() - bDate.getFullYear();
    const m = now.getMonth() - bDate.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < bDate.getDate())) age--;
    return age >= 0 ? age : null;
  }

  function applyRoleVisibility() {
    const admin = isAdmin();
    document.querySelectorAll("[data-admin-only]").forEach((el) => {
      el.hidden = !admin;
    });
    const roleBadge = document.getElementById("userRoleBadge");
    if (roleBadge) {
      roleBadge.textContent = admin ? "Administrador" : "Atleta";
    }
  }

  function applyProjectSettingsUI() {
    const ps = appState.projectSettings || {};
    const nameVal = ps.project_name || "Santa Força";
    const descVal = ps.project_description || "Projeto esportivo social · Esporte, oportunidade e transformação.";

    const headerTitle = document.getElementById("headerProjectName");
    const headerDesc = document.getElementById("headerProjectDesc");
    if (headerTitle) headerTitle.textContent = nameVal;
    if (headerDesc) headerDesc.textContent = descVal;

    const nameInput = document.getElementById("projectName");
    const descInput = document.getElementById("projectDescription");
    const capSelect = document.getElementById("projectCapacity");
    const customWrap = document.getElementById("projectCustomCapacityWrap");
    const customInput = document.getElementById("projectCustomCapacity");

    if (nameInput) nameInput.value = nameVal;
    if (descInput) descInput.value = descVal;

    if (capSelect) {
      const maxVal = ps.max_athletes;
      if (maxVal === null || maxVal === undefined) {
        capSelect.value = "unlimited";
        if (customWrap) customWrap.hidden = true;
        if (customInput) customInput.value = "";
      } else if (["30", "40", "50"].includes(String(maxVal))) {
        capSelect.value = String(maxVal);
        if (customWrap) customWrap.hidden = true;
      } else {
        capSelect.value = "custom";
        if (customWrap) customWrap.hidden = false;
        if (customInput) customInput.value = String(maxVal);
      }
    }

    const counter = document.getElementById("rosterCounter");
    if (counter) {
      const total = appState.athletes.length;
      const limitLabel = ps.max_athletes == null ? "Sem limite" : `${ps.max_athletes}`;
      counter.textContent = `Atletas: ${total} / ${limitLabel}`;
    }
  }

  function renderAthletes() {
    const listEl = document.getElementById("athletesList");
    if (!listEl) return;
    listEl.innerHTML = "";

    const admin = isAdmin();
    appState.athletes.forEach((ath) => {
      const card = document.createElement("article");
      card.className = "athlete-card";
      const age = computeAgeFromDate(ath.birthDate);
      const ageText = age != null ? `${age} anos` : "Idade pendente";
      const heightText = ath.heightCm != null ? `${ath.heightCm} cm` : "Altura pendente";
      const posText = ath.position || "Posição a definir";
      const jerseyText = ath.jerseyNumber != null ? `#${ath.jerseyNumber}` : "";

      card.innerHTML = `
        <div class="athlete-card-top">
          <div>
            <h4>${escapeHtml(ath.name)} ${jerseyText ? `<span class="jersey-tag">${escapeHtml(jerseyText)}</span>` : ""}</h4>
            <p class="athlete-meta">${escapeHtml(ath.category)} · ${escapeHtml(posText)} · ${escapeHtml(ageText)} · ${escapeHtml(heightText)}</p>
            <p class="athlete-contact">Contato: ${escapeHtml(ath.contact || "Não informado")}</p>
            <p class="athlete-stats">J: ${ath.gamesPlayed} | PTS: ${ath.pointsTotal} | AST: ${ath.assistsTotal} | REB: ${ath.reboundsTotal}</p>
          </div>
          ${admin ? `<button type="button" class="secondary-btn edit-athlete-btn" data-athlete-id="${escapeHtml(ath.id)}">Editar ficha</button>` : ""}
        </div>
      `;

      const editBtn = card.querySelector(".edit-athlete-btn");
      if (editBtn) {
        editBtn.addEventListener("click", () => openAthleteDialog(ath.id));
      }

      listEl.appendChild(card);
    });
  }

  function getAthletePendencies(ath) {
    const missing = [];
    if (!ath.birthDate) missing.push("Sem data de nascimento");
    if (!ath.contact || !String(ath.contact).trim()) missing.push("Sem número de contato");
    if (ath.heightCm == null || Number.isNaN(ath.heightCm)) missing.push("Sem altura");
    if (!ath.category || ath.category === "A definir" || !ath.position || !String(ath.position).trim()) {
      missing.push("Dados esportivos incompletos");
    }
    return missing;
  }

  function renderPendingRosterPanel() {
    const stack = document.querySelector("#settingsSection .settings-stack");
    if (!stack) return;

    let panel = document.getElementById("setting-pending-roster");
    if (!isAdmin()) {
      if (panel) panel.hidden = true;
      return;
    }

    if (!panel) {
      panel = document.createElement("div");
      panel.id = "setting-pending-roster";
      panel.className = "settings-box pending-roster-box";
      stack.appendChild(panel);
    }
    panel.hidden = false;

    const pendingItems = appState.athletes
      .map((ath) => ({ athlete: ath, issues: getAthletePendencies(ath) }))
      .filter((item) => item.issues.length > 0);

    const badgesHtml = pendingItems.length === 0
      ? `<p class="pending-ok">Todas as fichas do elenco estão completas.</p>`
      : `<ul class="pending-list">${pendingItems.map(({ athlete, issues }) => `
          <li class="pending-item">
            <div>
              <strong>${escapeHtml(athlete.name)}</strong>
              <div class="pending-tags">
                ${issues.map((iss, idx) => `<span class="pending-badge ${idx === 0 ? "badge-red" : "badge-gold"}">${escapeHtml(iss)}</span>`).join("")}
              </div>
            </div>
            <button type="button" class="secondary-btn pending-complete-btn" data-pending-id="${escapeHtml(athlete.id)}">Completar ficha</button>
          </li>
        `).join("")}</ul>`;

    panel.innerHTML = `
      <div class="pending-header">
        <h3>Central de Pendências do Elenco</h3>
        <span class="badge ${pendingItems.length > 0 ? "badge-red" : "badge-gold"}">${pendingItems.length} ${pendingItems.length === 1 ? "ficha pendente" : "fichas pendentes"}</span>
      </div>
      ${badgesHtml}
    `;

    panel.querySelectorAll(".pending-complete-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pending-id");
        if (id) openAthleteDialog(id);
      });
    });
  }

  function openAthleteDialog(athleteId = null) {
    const dlg = document.getElementById("athleteDialog");
    if (!dlg) return;

    const ath = athleteId ? appState.athletes.find((a) => String(a.id) === String(athleteId)) : null;

    document.getElementById("athleteDialogTitle").textContent = ath ? `Editar Ficha · ${ath.name}` : "Novo Atleta";
    document.getElementById("athleteId").value = ath ? ath.id : "";
    document.getElementById("athleteName").value = ath ? ath.name : "";
    document.getElementById("athleteAge").value = ath ? ath.birthDate : "";
    document.getElementById("athleteHeight").value = ath && ath.heightCm != null ? ath.heightCm : "";
    document.getElementById("athleteCategory").value = ath && ath.category ? ath.category : "A definir";
    document.getElementById("athletePosition").value = ath && ath.position ? ath.position : "";
    document.getElementById("athleteJersey").value = ath && ath.jerseyNumber != null ? ath.jerseyNumber : "";
    document.getElementById("athleteContact").value = ath ? ath.contact : "";
    document.getElementById("athleteGamesPlayed").value = ath ? ath.gamesPlayed : 0;
    document.getElementById("athletePointsTotal").value = ath ? ath.pointsTotal : 0;
    document.getElementById("athleteAssistsTotal").value = ath ? ath.assistsTotal : 0;
    document.getElementById("athleteReboundsTotal").value = ath ? ath.reboundsTotal : 0;
    document.getElementById("athleteNotes").value = ath ? ath.notes : "";

    const age = computeAgeFromDate(ath ? ath.birthDate : "");
    document.getElementById("athleteCalculatedAge").value = age != null ? `${age} anos` : "";

    if (typeof dlg.showModal === "function") {
      dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
    }
  }

  function closeAthleteDialog() {
    const dlg = document.getElementById("athleteDialog");
    if (!dlg) return;
    if (typeof dlg.close === "function") {
      dlg.close();
    } else {
      dlg.removeAttribute("open");
    }
  }

  async function handleAthleteFormSubmit(e) {
    e.preventDefault();
    if (!isAdmin()) {
      showToast("Apenas administradores podem salvar fichas.", "error");
      return;
    }

    const idVal = document.getElementById("athleteId").value.trim();
    const nameVal = document.getElementById("athleteName").value.trim();
    const birthDateVal = document.getElementById("athleteAge").value || null;
    const heightRaw = document.getElementById("athleteHeight").value;
    const heightVal = heightRaw !== "" ? Number(heightRaw) : null;
    const categoryVal = document.getElementById("athleteCategory").value || "A definir";
    const positionVal = document.getElementById("athletePosition").value || "";
    const jerseyRaw = document.getElementById("athleteJersey").value;
    const jerseyVal = jerseyRaw !== "" ? Number(jerseyRaw) : null;
    const contactVal = document.getElementById("athleteContact").value.trim() || null;
    const gamesVal = Number(document.getElementById("athleteGamesPlayed").value || 0);
    const pointsVal = Number(document.getElementById("athletePointsTotal").value || 0);
    const assistsVal = Number(document.getElementById("athleteAssistsTotal").value || 0);
    const reboundsVal = Number(document.getElementById("athleteReboundsTotal").value || 0);
    const notesVal = document.getElementById("athleteNotes").value.trim();

    if (!nameVal) {
      showToast("Informe o nome do atleta.", "error");
      return;
    }

    const payload = {
      name: nameVal,
      birth_date: birthDateVal,
      height_cm: heightVal,
      category: categoryVal,
      position: positionVal,
      jersey_number: jerseyVal,
      contact: contactVal,
      games_played: gamesVal,
      points_total: pointsVal,
      assists_total: assistsVal,
      rebounds_total: reboundsVal,
      notes: notesVal
    };

    try {
      if (idVal) {
        await global.SF_DATA.updateById("athletes", idVal, payload);
      } else {
        await global.SF_DATA.insert("athletes", payload);
      }
      await refreshAthletesOnly();
      closeAthleteDialog();
      showToast("Ficha do atleta salva com sucesso.", "success");
    } catch (err) {
      showToast(err.message || "Erro ao salvar ficha.", "error");
    }
  }

  async function handleSaveProjectSettings(e) {
    e.preventDefault();
    if (!isAdmin()) {
      showToast("Apenas administradores podem alterar as configurações.", "error");
      return;
    }

    const projectName = document.getElementById("projectName").value.trim() || "Santa Força";
    const projectDescription = document.getElementById("projectDescription").value.trim();
    const capSelect = document.getElementById("projectCapacity");
    const customInput = document.getElementById("projectCustomCapacity");

    let maxAthletes = null;
    if (capSelect) {
      if (capSelect.value === "unlimited") {
        maxAthletes = null;
      } else if (capSelect.value === "custom") {
        const parsed = Number(customInput?.value);
        if (!Number.isFinite(parsed) || parsed < 1) {
          showToast("Informe um número válido de vagas (mínimo 1).", "error");
          return;
        }
        maxAthletes = Math.floor(parsed);
      } else {
        maxAthletes = Number(capSelect.value);
      }
    }

    const authUserId = global.SF_AUTH_USER?.id || appState.userId || null;
    const row = {
      id: "default",
      project_name: projectName,
      project_description: projectDescription,
      max_athletes: maxAthletes,
      updated_at: new Date().toISOString(),
      updated_by: authUserId
    };

    try {
      const savedRows = await global.SF_DATA.upsert("project_settings", row, "id");
      const confirmed = Array.isArray(savedRows) && savedRows[0] ? savedRows[0] : row;
      appState.projectSettings = confirmed;
      applyProjectSettingsUI();
      showToast("Configurações salvas e confirmadas no Supabase.", "success");
    } catch (err) {
      showToast(err.message || "Falha ao salvar configurações.", "error");
    }
  }

  function resolveSenderInfo(senderId) {
    const prof = appState.profiles.find((p) => p.user_id === senderId);
    if (!prof) {
      return { name: "Membro da equipe", roleLabel: "Atleta" };
    }
    const name = prof.display_name || prof.full_name || prof.nickname || "Membro";
    const roleLabel = prof.role === "admin" ? "ADM" : "Atleta";
    return { name, roleLabel };
  }

  function renderConversationsSelect() {
    const sel = document.getElementById("chatConversationSelect");
    if (!sel) return;

    const options = [{ id: GENERAL_CONVERSATION_ID, title: "Grupo Geral · Santa Força" }];
    for (const conv of appState.conversations) {
      if (conv.id !== GENERAL_CONVERSATION_ID) {
        options.push({ id: conv.id, title: conv.title || "Conversa direta" });
      }
    }

    sel.innerHTML = options
      .map((o) => `<option value="${escapeHtml(o.id)}">${escapeHtml(o.title)}</option>`)
      .join("");
    sel.value = appState.activeConversationId || GENERAL_CONVERSATION_ID;
  }

  function renderChatMessages() {
    const box = document.getElementById("chatMessages");
    if (!box) return;

    const convId = appState.activeConversationId || GENERAL_CONVERSATION_ID;
    const msgs = appState.messages.filter((m) => m.conversation_id === convId);

    if (msgs.length === 0) {
      box.innerHTML = `<p class="chat-empty">Nenhuma mensagem ainda neste canal. Envie a primeira mensagem!</p>`;
      return;
    }

    box.innerHTML = msgs
      .map((m) => {
        const sender = resolveSenderInfo(m.sender_id);
        const isMine = m.sender_id === appState.userId;
        const timeStr = m.created_at
          ? new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
          : "";
        return `
          <div class="chat-msg ${isMine ? "chat-msg-mine" : ""}">
            <div class="chat-msg-meta">
              <strong>${escapeHtml(sender.name)}</strong>
              <span class="role-pill">${escapeHtml(sender.roleLabel)}</span>
              <time>${escapeHtml(timeStr)}</time>
            </div>
            <p class="chat-msg-body">${escapeHtml(m.body || "")}</p>
          </div>
        `;
      })
      .join("");

    box.scrollTop = box.scrollHeight;
  }

  async function handleChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    if (!input) return;
    const body = input.value.trim();
    if (!body) return;

    const convId = appState.activeConversationId || GENERAL_CONVERSATION_ID;
    const senderId = global.SF_AUTH_USER?.id || appState.userId;
    if (!senderId) {
      showToast("Sessão não identificada para enviar mensagem.", "error");
      return;
    }

    try {
      await global.SF_DATA.insert("messages", {
        conversation_id: convId,
        sender_id: senderId,
        body
      });
      input.value = "";
    } catch (err) {
      showToast(err.message || "Não foi possível enviar a mensagem.", "error");
    }
  }

  async function refreshAthletesOnly() {
    const rows = await global.SF_DATA.selectAll("athletes", { orderBy: "name", ascending: true });
    appState.athletes = rows.map(normalizeAthlete);
    renderAthletes();
    renderPendingRosterPanel();
    applyProjectSettingsUI();
  }

  function setupRealtimeSubscriptions() {
    unsubscribers.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    unsubscribers = [];

    unsubscribers.push(
      global.SF_DATA.subscribe("messages", async (payload) => {
        if (payload.eventType === "INSERT" && payload.new) {
          const exists = appState.messages.some((m) => m.id === payload.new.id);
          if (!exists) {
            appState.messages.push(payload.new);
            appState.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            renderChatMessages();
          }
        } else {
          appState.messages = await global.SF_DATA.selectAll("messages", { orderBy: "created_at", ascending: true });
          renderChatMessages();
        }
      })
    );

    unsubscribers.push(
      global.SF_DATA.subscribe("athletes", async () => {
        await refreshAthletesOnly();
      })
    );

    unsubscribers.push(
      global.SF_DATA.subscribe("project_settings", async () => {
        const rows = await global.SF_DATA.selectAll("project_settings", { eq: { id: "default" } });
        if (rows[0]) {
          appState.projectSettings = rows[0];
          applyProjectSettingsUI();
        }
      })
    );
  }

  async function loadCloudState(sessionUser) {
    appState.userId = sessionUser?.id || null;
    global.SF_AUTH_USER = sessionUser || null;

    const profiles = await global.SF_DATA.selectAll("profiles");
    appState.profiles = profiles;
    const myProfile = profiles.find((p) => p.user_id === appState.userId);
    appState.role = myProfile?.role === "admin" ? "admin" : "student";
    global.SF_ACTIVE_ACCOUNT = { role: appState.role, userId: appState.userId };

    const [settingsRows, athletesRows, convRows, msgRows] = await Promise.all([
      global.SF_DATA.selectAll("project_settings", { eq: { id: "default" } }),
      global.SF_DATA.selectAll("athletes", { orderBy: "name", ascending: true }),
      global.SF_DATA.selectAll("conversations"),
      global.SF_DATA.selectAll("messages", { orderBy: "created_at", ascending: true })
    ]);

    if (settingsRows[0]) {
      appState.projectSettings = settingsRows[0];
    }
    appState.athletes = athletesRows.map(normalizeAthlete);
    appState.conversations = convRows;
    appState.messages = msgRows;

    applyRoleVisibility();
    applyProjectSettingsUI();
    renderAthletes();
    renderPendingRosterPanel();
    renderConversationsSelect();
    renderChatMessages();
    setupRealtimeSubscriptions();
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function switchTab(tabName) {
    const athletesList = document.getElementById("athletesList");
    const chatSection = document.getElementById("chatSection");
    const settingsSection = document.getElementById("settingsSection");

    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));

    if (tabName === "chat") {
      if (athletesList) athletesList.hidden = true;
      if (settingsSection) settingsSection.hidden = true;
      if (chatSection) chatSection.hidden = false;
      document.getElementById("navChat")?.classList.add("active");
      renderChatMessages();
    } else if (tabName === "settings") {
      if (!isAdmin()) {
        switchTab("athletes");
        return;
      }
      if (athletesList) athletesList.hidden = true;
      if (chatSection) chatSection.hidden = true;
      if (settingsSection) settingsSection.hidden = false;
      document.getElementById("navSettings")?.classList.add("active");
      renderPendingRosterPanel();
    } else {
      if (chatSection) chatSection.hidden = true;
      if (settingsSection) settingsSection.hidden = true;
      if (athletesList) athletesList.hidden = false;
      document.getElementById("navAthletes")?.classList.add("active");
    }
  }

  function bindEvents() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("createAccountForm");
    const logoutBtn = document.getElementById("logoutBtn");
    const openNewBtn = document.getElementById("openNewAthleteBtn");
    const closeDlgBtn = document.getElementById("closeAthleteDialog");
    const cancelDlgBtn = document.getElementById("cancelAthleteBtn");
    const athleteForm = document.getElementById("athleteForm");
    const projectForm = document.getElementById("setting-project");
    const chatForm = document.getElementById("chatForm");
    const convSelect = document.getElementById("chatConversationSelect");

    loginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;
        const data = await global.SF_AUTH.signInWithEmail(email, password);
        await enterAuthenticatedApp(data.user);
      } catch (err) {
        showToast(err.message || "Falha ao entrar.", "error");
      }
    });

    registerForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fullName = document.getElementById("registerFullName").value;
        const nickname = document.getElementById("registerNickname").value;
        const birthDate = document.getElementById("registerBirthDate").value;
        const contact = document.getElementById("registerContact").value;
        const email = document.getElementById("registerEmail").value;
        const password = document.getElementById("registerPassword").value;

        const res = await global.SF_AUTH.signUpAthlete({
          email,
          password,
          fullName,
          nickname,
          birthDate,
          contact
        });
        showToast(res.message || "Conta criada com sucesso.", "success");
        registerForm.reset();
        registerForm.hidden = true;
        document.getElementById("loginForm").hidden = false;
      } catch (err) {
        showToast(err.message || "Erro ao criar conta.", "error");
      }
    });

    logoutBtn?.addEventListener("click", async () => {
      await global.SF_AUTH.signOut();
      unsubscribers.forEach((fn) => {
        try { fn(); } catch (_) {}
      });
      unsubscribers = [];
      document.getElementById("dashboardSection").hidden = true;
      document.getElementById("bottomNav").hidden = true;
      document.getElementById("authSection").hidden = false;
    });

    openNewBtn?.addEventListener("click", () => openAthleteDialog(null));
    closeDlgBtn?.addEventListener("click", closeAthleteDialog);
    cancelDlgBtn?.addEventListener("click", closeAthleteDialog);
    athleteForm?.addEventListener("submit", handleAthleteFormSubmit);
    projectForm?.addEventListener("submit", handleSaveProjectSettings);
    chatForm?.addEventListener("submit", handleChatSubmit);

    convSelect?.addEventListener("change", () => {
      appState.activeConversationId = convSelect.value || GENERAL_CONVERSATION_ID;
      renderChatMessages();
    });

    document.getElementById("navAthletes")?.addEventListener("click", () => switchTab("athletes"));
    document.getElementById("navChat")?.addEventListener("click", () => switchTab("chat"));
    document.getElementById("navSettings")?.addEventListener("click", () => switchTab("settings"));
  }

  async function enterAuthenticatedApp(user) {
    document.getElementById("authSection").hidden = true;
    document.getElementById("dashboardSection").hidden = false;
    document.getElementById("bottomNav").hidden = false;
    await loadCloudState(user);
    switchTab("athletes");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    bindEvents();
    try {
      const client = await global.SF_AUTH.getClient();
      global.SF_SUPABASE_CLIENT = client;
      const session = await global.SF_AUTH.getSession();
      if (session?.user) {
        await enterAuthenticatedApp(session.user);
      }
    } catch (err) {
      console.warn("Inicialização pendente:", err.message);
    }
  });

  global.SF_CLOUD_APP = {
    state,
    isAdmin,
    loadCloudState,
    openAthleteDialog,
    closeAthleteDialog,
    renderPendingRosterPanel
  };
})(window);
