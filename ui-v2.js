/* Santa Força 2.2.5 — camada de interface e navegação */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));

  function renderDashboardV2() {
    const data = window.SF_APP_DATA || read('santa-forca-demo-v1', { athletes: [], trainings: [], attendance: {} }) || {};
    const athletes = Array.isArray(data.athletes) ? data.athletes : [];
    const trainings = Array.isArray(data.trainings) ? data.trainings : [];
    const attendance = data.attendance && typeof data.attendance === 'object' ? data.attendance : {};

    let present = 0;
    let absent = 0;
    Object.values(attendance).forEach(record =>
      Object.values(record || {}).forEach(value => {
        if (value === 'presente') present++;
        if (value === 'ausente') absent++;
      })
    );

    const participation = $('dashboardParticipation');
    if (participation) {
      participation.textContent = (present + absent)
        ? `${present} presentes · ${absent} ausências`
        : 'Sem chamadas registradas';
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcoming = trainings
      .filter(t => !t.archivedAt && (!t.date || t.date >= todayStr))
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || ''));

    const title = $('dashboardNextTitle');
    const meta = $('dashboardNextMeta');
    if (title && meta) {
      if (upcoming.length) {
        const t = upcoming[0];
        title.textContent = t.name || 'Treinamento';
        const date = t.date
          ? new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
          : 'Data a definir';
        meta.textContent = [date, t.time || 'Horário a definir', t.place || 'Local a definir'].join(' · ');
      } else {
        title.textContent = 'Nenhum treinamento agendado';
        meta.textContent = 'Agende uma atividade para acompanhar aqui.';
      }
    }

    const recent = [];
    if (window.SF_AUTH_USER?.role === 'admin') {
      athletes
        .slice()
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        .slice(0, 4)
        .forEach(a => recent.push({ sort: a.createdAt || '', icon: '♟', title: 'Atleta cadastrado', detail: a.name || 'Participante' }));
    }

    trainings
      .slice()
      .sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')))
      .slice(0, 5)
      .forEach(t =>
        recent.push({
          sort: t.createdAt || t.date || '',
          icon: '🏀',
          title: 'Treinamento programado',
          detail: (t.name || 'Atividade') + (t.date ? ' · ' + new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR') : '')
        })
      );

    const trainingById = new Map(trainings.map(t => [t.id, t.name || 'Treinamento']));
    const attendanceRows = Array.isArray(data.attendanceRows) ? data.attendanceRows : [];
    const orderedAttendance = attendanceRows
      .slice()
      .sort((a, b) => String(b.marked_at || '').localeCompare(String(a.marked_at || '')));

    orderedAttendance.slice(0, 4).forEach(row => {
      const own = window.SF_AUTH_USER?.role === 'student';
      const athlete = athletes.find(a => a.id === row.athlete_id);
      recent.push({
        sort: row.marked_at || '',
        icon: '✓',
        title: row.status === 'present' ? 'Presença registrada' : 'Ausência registrada',
        detail: (own ? 'Sua participação' : (athlete?.name || 'Atleta')) + ' · ' + (trainingById.get(row.training_id) || 'Treinamento')
      });
    });

    const personalAttendance = $('dashboardPersonalAttendance');
    if (personalAttendance) {
      if (window.SF_AUTH_USER?.role === 'student') {
        personalAttendance.innerHTML =
          orderedAttendance
            .slice(0, 5)
            .map(row => {
              const date = row.marked_at ? new Date(row.marked_at).toLocaleDateString('pt-BR') : 'Data não informada';
              const label = row.status === 'present' ? 'Presente' : 'Ausente';
              return `<div class="personal-attendance-row"><span><b>${esc(trainingById.get(row.training_id) || 'Treinamento')}</b><small>${esc(date)}</small></span><strong data-status="${esc(row.status)}">${label}</strong></div>`;
            })
            .join('') || '<div class="empty-state">Sua frequência ainda não possui registros.</div>';
      } else {
        personalAttendance.innerHTML = '';
      }
    }

    const notices = Array.isArray(window.SF_CLOUD_NOTICES) ? window.SF_CLOUD_NOTICES : read('sf-notices', []);
    (Array.isArray(notices) ? notices : []).slice(0, 3).forEach(n =>
      recent.push({
        sort: n.publishedAt || n.date || '',
        icon: '✦',
        title: 'Comunicado publicado',
        detail: n.title || ''
      })
    );

    recent.sort((a, b) => String(b.sort || '').localeCompare(String(a.sort || '')));

    const box = $('dashboardRecent');
    if (box) {
      if (recent.length) {
        box.innerHTML = recent
          .slice(0, 4)
          .map(
            item =>
              `<article class="dashboard-recent-item"><span class="recent-item-icon">${item.icon}</span><div><b>${esc(item.title)}</b><small>${esc(item.detail)}</small></div><i>•</i></article>`
          )
          .join('');
      } else {
        box.innerHTML =
          '<div class="empty-state">Nenhuma atividade registrada ainda. Cadastre atletas ou agende um treinamento para começar.</div>';
      }
    }

    const noticeCount = Array.isArray(notices) ? notices.length : 0;
    ['topNotificationCount', 'dashboardNotificationCount'].forEach(id => {
      const badge = $(id);
      if (badge) {
        badge.textContent = String(noticeCount);
        badge.hidden = noticeCount === 0;
      }
    });
  }

  document.querySelectorAll('#bottomNav [data-page]').forEach(button =>
    button.addEventListener('click', () => {
      const page = button.dataset.page;
      if (page === 'chat') {
        const panel = $('chatWindow');
        if (panel) {
          panel.hidden = false;
          panel.setAttribute('aria-hidden', 'false');
          panel.classList.add('open');
          panel.classList.remove('minimized');
        }
      }
      if (page === 'profile') window.sfEnhancements?.loadProfile?.();
      if (page === 'calendar') window.sfEnhancements?.renderCalendar?.();
    })
  );

  const chat = $('chatWindow');
  if (chat) {
    const host = $('chatPageHost');
    if (host && chat.parentElement !== host) host.append(chat);
    chat.classList.remove('minimized');
  }
  const fab = $('chatFab');
  if (fab) fab.hidden = true;

  const settings = $('page-settings');
  if (settings) {
    const stack = settings.querySelector('.settings-stack');
    if (stack && !$('settingsSearch')) {
      const wrap = document.createElement('div');
      wrap.className = 'settings-search-wrap';
      wrap.innerHTML =
        '<span aria-hidden="true">⌕</span><input id="settingsSearch" type="search" placeholder="Buscar configurações..." aria-label="Buscar configurações">';
      stack.prepend(wrap);
      $('settingsSearch').addEventListener('input', e => {
        const q = e.target.value.trim().toLocaleLowerCase('pt-BR');
        stack.querySelectorAll('details.settings-accordion').forEach(section => {
          const match = section.textContent.toLocaleLowerCase('pt-BR').includes(q);
          section.hidden = !!q && !match;
          if (q && match) section.open = true;
        });
      });
    }
    if (stack && !$('sfAdminTools')) {
      const details = document.createElement('details');
      details.className = 'settings-accordion';
      details.id = 'sfAdminTools';
      details.innerHTML =
        '<summary class="settings-summary">Gestão administrativa</summary><div class="panel"><p class="eyebrow">FERRAMENTAS DO ADMINISTRADOR</p><h3>Gerenciar o projeto</h3><div class="dashboard-shortcut-grid settings-admin-grid"><button type="button" data-go="athletes"><span>♟</span><b>Atletas</b><small>Cadastros e participantes</small></button><button type="button" data-go="trainings"><span>🏀</span><b>Treinamentos</b><small>Agenda e atividades</small></button><button type="button" data-go="attendance"><span>✓</span><b>Frequência</b><small>Lista de presença</small></button><button type="button" data-go="reports"><span>▤</span><b>Relatórios</b><small>Indicadores e exportação</small></button><button type="button" data-go="games"><span>🏆</span><b>Jogos</b><small>Partidas e resultados</small></button><button type="button" data-go="notices"><span>✦</span><b>Comunicados</b><small>Avisos do projeto</small></button></div></div>';
      stack.append(details);
    }
  }

  $('topNotifications')?.addEventListener('click', () => window.showPage?.('notifications'));
  document.querySelectorAll('[data-open-setting]').forEach(button =>
    button.addEventListener('click', () => {
      const target = $(button.dataset.openSetting);
      if (target) {
        target.open = true;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    })
  );

  window.addEventListener('sf:data-restored', () => {
    renderDashboardV2();
    window.sfEnhancements?.loadProfile?.();
    window.sfEnhancements?.renderCalendar?.();
  });
  window.addEventListener('sf:cloud-loaded', renderDashboardV2);
  window.addEventListener('sf:cloud-failed', renderDashboardV2);
  window.addEventListener('sf:signed-out', renderDashboardV2);

  if ($('dashboardGreeting')) {
    const p = read('sf-profile', {});
    $('dashboardGreeting').textContent = 'Olá, ' + (p.nickname || p.fullName || 'Gustavo') + '!';
  }
  if (window.renderDashboard) {
    const legacy = window.renderDashboard;
    window.renderDashboard = function () {
      legacy();
      renderDashboardV2();
    };
  }
  window.sfUIv2 = { refresh: renderDashboardV2 };
  renderDashboardV2();
})();
