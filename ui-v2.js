/* Santa Força 2.0 — camada de interface e navegação */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const read=(key,fallback)=>{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback}catch{return fallback}};
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 function getSourceGames(){
  if(window.SF_CLOUD_READY===true){
   return Array.isArray(window.SF_APP_DATA?.games)?window.SF_APP_DATA.games:[];
  }
  return read('sf-games',[]);
 }
 function getSourceNotices(){
  if(window.SF_CLOUD_READY===true){
   return Array.isArray(window.SF_APP_DATA?.notices)?window.SF_APP_DATA.notices:[];
  }
  return read('sf-notices',[]);
 }
 function getMetrics(){
  const games=getSourceGames();const completed=(Array.isArray(games)?games:[]).filter(g=>g.us!==null&&g.them!==null&&g.us!==''&&g.them!==''&&Number.isFinite(Number(g.us))&&Number.isFinite(Number(g.them)));
  return {wins:completed.filter(g=>Number(g.us)>Number(g.them)).length,points:completed.reduce((sum,g)=>sum+(Number(g.us)||0),0),matches:completed.length};
 }
 function renderDashboardV2(){
  const isCloud=window.SF_CLOUD_READY===true;
  const data=isCloud?(window.SF_APP_DATA||{athletes:[],trainings:[],attendance:{}}):(read('santa-forca-demo-v1',{athletes:[],trainings:[],attendance:{}})||{});
  const athletes=Array.isArray(data.athletes)?data.athletes:[];const trainings=Array.isArray(data.trainings)?data.trainings:[];const metrics=getMetrics();
  const wins=$('dashboardWins'),points=$('dashboardPoints'),team=$('dashboardTeamCount');if(wins)wins.textContent=String(metrics.wins);if(points)points.textContent=String(metrics.points);if(team)team.textContent=String(athletes.length);
  const upcoming=trainings.filter(t=>!t.archivedAt&&(!t.date||t.date>=new Date().toISOString().slice(0,10))).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'').localeCompare(b.time||''));
  const title=$('dashboardNextTitle'),meta=$('dashboardNextMeta');if(title&&meta){if(upcoming.length){const t=upcoming[0];title.textContent=t.name||'Treinamento';const date=t.date?new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'}):'Data a definir';meta.textContent=[date,t.time||'Horário a definir',t.place||'Local a definir'].join(' · ')}else{title.textContent='Nenhum treinamento agendado';meta.textContent='Agende uma atividade para acompanhar aqui.'}}
  const recent=[];
  athletes.slice(-4).forEach(a=>recent.push({sort:a.createdAt||'',icon:'♟',title:'Atleta cadastrado',detail:a.name||'Participante'}));
  trainings.slice(-5).forEach(t=>recent.push({sort:(t.date||''),icon:'🏀',title:'Treinamento programado',detail:(t.name||'Atividade')+(t.date?' · '+new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR'): '')}));
  const notices=getSourceNotices();(Array.isArray(notices)?notices:[]).slice(-3).forEach(n=>recent.push({sort:n.date||'',icon:'✦',title:'Comunicado publicado',detail:n.title||''}));
  const box=$('dashboardRecent');if(box){if(recent.length){box.innerHTML=recent.slice(-4).reverse().map(item=>`<article class="dashboard-recent-item"><span class="recent-item-icon">${item.icon}</span><div><b>${esc(item.title)}</b><small>${esc(item.detail)}</small></div><i>•</i></article>`).join('')}else box.innerHTML='<div class="empty-state">Nenhuma atividade registrada ainda. Cadastre atletas ou agende um treinamento para começar.</div>'}
  const noticeCount=Array.isArray(notices)?notices.length:0;['topNotificationCount','dashboardNotificationCount'].forEach(id=>{const badge=$(id);if(badge){badge.textContent=String(noticeCount);badge.hidden=noticeCount===0}});
 }
 // Corrige a navegação para que o conteúdo sempre corresponda ao item selecionado.
 document.querySelectorAll('#bottomNav [data-page]').forEach(button=>button.addEventListener('click',()=>{
  const page=button.dataset.page;
  if(page==='chat'){const panel=$('chatWindow');if(panel){panel.hidden=false;panel.setAttribute('aria-hidden','false');panel.classList.add('open');panel.classList.remove('minimized')}}
  if(page==='profile')window.sfEnhancements?.loadProfile?.();
  if(page==='calendar')window.sfEnhancements?.renderCalendar?.();
 }));
 document.querySelectorAll('[data-go="profile"]').forEach(button=>button.addEventListener('click',()=>window.sfEnhancements?.loadProfile?.()));
 document.querySelectorAll('[data-go="calendar"]').forEach(button=>button.addEventListener('click',()=>window.sfEnhancements?.renderCalendar?.()));
 // The former floating chat window is now a regular full-page destination.
 const chat=$('chatWindow');if(chat){const host=$('chatPageHost');if(host&&chat.parentElement!==host)host.append(chat);chat.classList.remove('minimized');}
 const fab=$('chatFab');if(fab)fab.hidden=true;
 // Search settings sections without creating non-functional controls.
 const settings=$('page-settings');if(settings){const stack=settings.querySelector('.settings-stack');if(stack&&!$('settingsSearch')){const wrap=document.createElement('div');wrap.className='settings-search-wrap';wrap.innerHTML='<span aria-hidden="true">⌕</span><input id="settingsSearch" type="search" placeholder="Buscar configurações..." aria-label="Buscar configurações">';stack.prepend(wrap);$('settingsSearch').addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase('pt-BR');stack.querySelectorAll('details.settings-accordion').forEach(section=>{const match=section.textContent.toLocaleLowerCase('pt-BR').includes(q);section.hidden=!!q&&!match;if(q&&match)section.open=true})})}}
 // Make management-only destinations discoverable from settings while keeping the five-item mobile nav.
 if(settings){const stack=settings.querySelector('.settings-stack');if(stack&&!$('sfAdminTools')){const details=document.createElement('details');details.className='settings-accordion';details.id='sfAdminTools';details.innerHTML='<summary class="settings-summary">Gestão administrativa</summary><div class="panel"><p class="eyebrow">FERRAMENTAS DO ADMINISTRADOR</p><h3>Gerenciar o projeto</h3><div class="dashboard-shortcut-grid settings-admin-grid"><button type="button" data-go="athletes"><span>♟</span><b>Atletas</b><small>Cadastros e participantes</small></button><button type="button" data-go="trainings"><span>🏀</span><b>Treinamentos</b><small>Agenda e atividades</small></button><button type="button" data-go="attendance"><span>✓</span><b>Frequência</b><small>Lista de presença</small></button><button type="button" data-go="reports"><span>▤</span><b>Relatórios</b><small>Indicadores e exportação</small></button><button type="button" data-go="games"><span>🏆</span><b>Jogos</b><small>Partidas e resultados</small></button><button type="button" data-go="notices"><span>✦</span><b>Comunicados</b><small>Avisos do projeto</small></button></div></div>';stack.append(details);details.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>window.showPage?.(b.dataset.go)))} }
 // Keep the top notification affordance and page actions wired to actual destinations.
 $('topNotifications')?.addEventListener('click',()=>window.showPage?.('notifications'));
 document.querySelectorAll('[data-open-setting]').forEach(button=>button.addEventListener('click',()=>{const target=$(button.dataset.openSetting);if(target){target.open=true;target.scrollIntoView({behavior:'smooth',block:'start'})}}));
 window.addEventListener('sf:data-restored',()=>{renderDashboardV2();window.sfEnhancements?.loadProfile?.();window.sfEnhancements?.renderCalendar?.()});
 window.addEventListener('sf:module-status',()=>renderDashboardV2());
 window.addEventListener('sf:cloud-loaded',()=>renderDashboardV2());
 window.addEventListener('sf:cloud-failed',()=>renderDashboardV2());
 if($('dashboardGreeting')){const p=read('sf-profile',{});$('dashboardGreeting').textContent='Olá, '+(p.nickname||p.fullName||'Gustavo')+'!'}
 if(window.renderDashboard){const legacy=window.renderDashboard;window.renderDashboard=function(){legacy();renderDashboardV2()}}
 window.sfUIv2={refresh:renderDashboardV2};
 renderDashboardV2();
})();
