/* Correções incrementais Santa Força 2.2.4. Depende de SF_AUTH e SF_DATA já carregados. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const admin = () => window.SF_AUTH_USER?.role === 'admin';
  const client = () => window.SF_AUTH.getClient();
  const notify = msg => { const t=$('toast'); if(t){t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200)} else alert(msg); };
  const limitValue = () => $('projectCapacity')?.value === 'Sem limite definido' ? null : Number.parseInt(($('projectCapacity')?.value||'').match(/\d+/)?.[0]||'30',10);
  async function loadSettings(){
    if(!window.SF_AUTH_USER || !window.SF_DATA) return;
    try {
      const rows=await window.SF_DATA.list('sf_project_settings',{select:'project_name,project_description,athlete_limit'});
      const r=rows[0]; if(!r)return;
      if($('projectName'))$('projectName').value=r.project_name||'Santa Força';
      if($('projectDescription'))$('projectDescription').value=r.project_description||'';
      if($('projectCapacity'))$('projectCapacity').value=r.athlete_limit==null?'Sem limite definido':`${r.athlete_limit} atletas`;
    } catch(e){ console.warn('Configurações remotas indisponíveis:',e.message); }
  }
  async function saveSettings(){
    if(!admin()) return notify('Somente o administrador pode alterar as configurações do projeto.');
    const b=$('saveProjectSettings'); b.disabled=true;
    try {
      const sb=await client();
      const payload={id:true,project_name:$('projectName').value.trim(),project_description:$('projectDescription').value.trim(),athlete_limit:limitValue(),updated_at:new Date().toISOString(),updated_by:window.SF_AUTH_USER.id};
      const {data,error}=await sb.from('sf_project_settings').upsert(payload,{onConflict:'id'}).select().single();
      if(error)throw error; if(!data)throw new Error('O Supabase não confirmou a gravação.');
      try {localStorage.setItem('sf-project-name',payload.project_name);localStorage.setItem('sf-project-description',payload.project_description);localStorage.setItem('sf-project-capacity',payload.athlete_limit==null?'Sem limite definido':`${payload.athlete_limit} atletas`)}catch{}
      notify('Configurações confirmadas pelo Supabase.');
    } catch(e){ notify(`Falha ao salvar no Supabase: ${e.message||e}`); }
    finally {b.disabled=false;}
  }
  function mountPending(){
    if(!admin() || $('sfRosterPending'))return;
    const stack=document.querySelector('#page-settings .settings-stack'); if(!stack)return;
    const d=document.createElement('details'); d.className='settings-accordion'; d.id='sfRosterPending';
    d.innerHTML='<summary class="settings-summary">Central de Pendências do Elenco</summary><div class="panel"><p class="eyebrow">QUALIDADE DAS FICHAS</p><h3>Central de Pendências do Elenco</h3><p id="sfPendingCount" class="muted">Carregando fichas...</p><div id="sfPendingList"></div><button type="button" class="secondary-btn" id="sfPendingRefresh">Atualizar pendências</button></div>';
    stack.append(d);
    const refresh=async()=>{
      const list=$('sfPendingList'),count=$('sfPendingCount'); list.textContent='Consultando fichas no Supabase...';
      try {
        const rows=await window.SF_DATA.list('athletes',{select:'id,name,birth_date,contact,height,category,position,jersey_number'});
        const missing=r=>{const m=[];if(!r.birth_date)m.push('Data de nascimento');if(!r.contact)m.push('Contato');if(!r.height)m.push('Altura');if(!r.category||r.category==='A definir')m.push('Categoria esportiva');if(!r.position)m.push('Posição');return m};
        const incomplete=rows.map(r=>({r,missing:missing(r)})).filter(x=>x.missing.length);
        count.textContent=`${incomplete.length} de ${rows.length} fichas com pendências.`;
        list.innerHTML=incomplete.length?incomplete.map(({r,missing:m})=>`<article class="person-card"><div class="card-main"><strong>${String(r.name||'Atleta').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</strong><small>Faltando: ${m.join(', ')}</small></div><button class="secondary-btn" type="button" data-pending-edit="${r.id}">Editar ficha</button></article>`).join(''):'<div class="empty-state">Todas as fichas estão completas nos campos monitorados.</div>';
        list.querySelectorAll('[data-pending-edit]').forEach(b=>b.onclick=async()=>{const r=rows.find(x=>x.id===b.dataset.pendingEdit);if(!r)return;window.showPage?.('athletes');document.querySelector('[data-add-athlete],#addAthlete')?.click();if($('athleteId')){$('athleteId').value=r.id;$('athleteName').value=r.name||'';$('athleteAge').value=r.birth_date||'';$('athleteContact').value=r.contact||'';$('athleteHeight').value=r.height||'';$('athleteCategory').value=r.category||'A definir';$('athleteDialogTitle').textContent='Editar atleta';$('athleteDialog').showModal();}});
      } catch(e){count.textContent='Não foi possível consultar as fichas.';list.textContent=e.message||String(e)}
    };
    $('sfPendingRefresh').onclick=refresh; d.addEventListener('toggle',()=>{if(d.open)refresh()});
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if($('saveProjectSettings'))$('saveProjectSettings').onclick=saveSettings;
    mountPending(); loadSettings();
  });
  window.addEventListener('sf:authenticated',()=>{loadSettings();mountPending()});
})();
