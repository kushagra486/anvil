(function(){
  "use strict";

  /* ================= helpers ================= */
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function escapeHtml(s){
    return (s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function timeAgo(ts){
    if(!ts) return '';
    const d = Date.now() - ts;
    const m = Math.floor(d/60000), h = Math.floor(d/3600000), day = Math.floor(d/86400000);
    if(m < 1) return 'just now';
    if(m < 60) return m + 'm ago';
    if(h < 24) return h + 'h ago';
    if(day < 30) return day + 'd ago';
    return new Date(ts).toLocaleDateString();
  }
  function readJSON(key, fallback){
    try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch(e){ return fallback; }
  }
  function writeJSON(key, val){
    try{ localStorage.setItem(key, JSON.stringify(val)); }
    catch(e){ console.error('Could not save to this browser\u2019s storage:', e); }
  }

  function emptyPrompt(){ return { id: null, name: '', system: '', user: '', variables: {}, updatedAt: null }; }
  function emptySkill(){ return { id: null, name: '', description: '', triggers: [''], steps: [''], good: [], bad: [], updatedAt: null }; }

  const state = {
    view: 'home',
    library: readJSON('anvil-library', { prompts: [], skills: [] }),
    draftPrompt: Object.assign(emptyPrompt(), readJSON('anvil-draft-prompt', {})),
    draftSkill: Object.assign(emptySkill(), readJSON('anvil-draft-skill', {})),
    libraryFilter: 'all',
    librarySearch: '',
    saveTimer: null,
  };

  /* ================= embers ================= */
  (function initEmbers(){
    const container = document.getElementById('embers');
    if(!container) return;
    const count = window.innerWidth < 640 ? 10 : 18;
    for(let i = 0; i < count; i++){
      const e = document.createElement('span');
      e.className = 'ember';
      const size = 3 + Math.random() * 5;
      e.style.width = size + 'px';
      e.style.height = size + 'px';
      e.style.left = (10 + Math.random() * 80) + '%';
      e.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
      e.style.animationDuration = (4 + Math.random() * 5) + 's';
      e.style.animationDelay = (Math.random() * 6) + 's';
      container.appendChild(e);
    }
  })();

  /* ================= scroll reveal ================= */
  (function initReveal(){
    const items = document.querySelectorAll('.reveal');
    if(!items.length) return;
    if(!('IntersectionObserver' in window)){
      items.forEach(el => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    items.forEach(el => io.observe(el));
  })();

  /* ================= nav / view switching ================= */
  const tabsEl = document.getElementById('tabs');
  const indicatorEl = document.getElementById('tabIndicator');

  function moveIndicator(tabBtn){
    if(!tabBtn || !indicatorEl) return;
    indicatorEl.style.width = tabBtn.offsetWidth + 'px';
    indicatorEl.style.transform = `translateX(${tabBtn.offsetLeft - 4}px)`;
  }

  function setView(view){
    state.view = view;
    document.querySelectorAll('.tab').forEach(t => {
      const active = t.dataset.view === view;
      t.classList.toggle('active', active);
      if(active) moveIndicator(t);
    });
    document.querySelectorAll('section.view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById('view-' + view);
    if(target) target.classList.add('active');
    if(view === 'library') renderLibrary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if(tabsEl){
    tabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if(!btn) return;
      setView(btn.dataset.view);
    });
    window.addEventListener('resize', () => {
      const active = tabsEl.querySelector('.tab.active');
      moveIndicator(active);
    });
    requestAnimationFrame(() => moveIndicator(tabsEl.querySelector('.tab.active')));
    window.addEventListener('load', () => moveIndicator(tabsEl.querySelector('.tab.active')));
  }

  document.querySelectorAll('[data-view]').forEach(el => {
    if(el.classList.contains('tab')) return;
    el.addEventListener('click', (e) => {
      if(el.tagName === 'A'){ e.preventDefault(); }
      setView(el.dataset.view);
    });
  });

  const enterAppBtn = document.getElementById('enterAppBtn');
  if(enterAppBtn) enterAppBtn.addEventListener('click', () => setView('studio'));

  document.getElementById('newBtn').addEventListener('click', () => {
    if(state.view === 'skills'){
      state.draftSkill = emptySkill();
      hydrateSkillFields();
      renderTriggers(); renderSteps(); renderGood(); renderBad();
      renderMdPreview();
      writeJSON('anvil-draft-skill', state.draftSkill);
    } else {
      setView('studio');
      state.draftPrompt = emptyPrompt();
      hydrateStudioFields();
      renderVariables();
      renderChecklistAndScore();
      resetTestOutput();
      writeJSON('anvil-draft-prompt', state.draftPrompt);
    }
  });

  /* ================= PROMPT STUDIO ================= */
  const promptNameEl = document.getElementById('promptName');
  const systemFieldEl = document.getElementById('systemField');
  const userFieldEl = document.getElementById('userField');
  const variablesListEl = document.getElementById('variablesList');
  const checklistEl = document.getElementById('checklist');
  const scoreNumEl = document.getElementById('scoreNum');
  const scoreTierEl = document.getElementById('scoreTier');
  const needleEl = document.getElementById('needle');
  const gaugeCardEl = document.getElementById('gaugeCard');
  const testOutputEl = document.getElementById('testOutput');

  function hydrateStudioFields(){
    promptNameEl.value = state.draftPrompt.name || '';
    systemFieldEl.value = state.draftPrompt.system || '';
    userFieldEl.value = state.draftPrompt.user || '';
  }

  [promptNameEl, systemFieldEl, userFieldEl].forEach(el => {
    el.addEventListener('input', () => {
      state.draftPrompt.name = promptNameEl.value;
      state.draftPrompt.system = systemFieldEl.value;
      state.draftPrompt.user = userFieldEl.value;
      renderVariables();
      renderChecklistAndScore();
      writeJSON('anvil-draft-prompt', state.draftPrompt);
    });
  });

  function detectVariables(text){
    const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
    const found = [];
    let m;
    while((m = re.exec(text)) !== null){ if(!found.includes(m[1])) found.push(m[1]); }
    return found;
  }

  function renderVariables(){
    const combined = (state.draftPrompt.system || '') + ' ' + (state.draftPrompt.user || '');
    const names = detectVariables(combined);
    const existing = state.draftPrompt.variables || {};
    const next = {};
    names.forEach(n => { next[n] = existing[n] !== undefined ? existing[n] : ''; });
    state.draftPrompt.variables = next;

    if(names.length === 0){
      variablesListEl.innerHTML = '<div class="var-empty">None yet — wrap anything that changes in {{double_braces}}.</div>';
      return;
    }
    variablesListEl.innerHTML = names.map(n => `
      <div class="var-row">
        <span class="var-tag">{{${escapeHtml(n)}}}</span>
        <input type="text" data-var="${escapeHtml(n)}" placeholder="test value" value="${escapeHtml(next[n])}">
      </div>
    `).join('');
    variablesListEl.querySelectorAll('input[data-var]').forEach(inp => {
      inp.addEventListener('input', () => {
        state.draftPrompt.variables[inp.dataset.var] = inp.value;
        writeJSON('anvil-draft-prompt', state.draftPrompt);
      });
    });
  }

  const CRITERIA = [
    { key: 'detail', label: 'Clear and detailed', test: p => (p.user || '').trim().split(/\s+/).filter(Boolean).length >= 25 },
    { key: 'examples', label: 'Includes an example', test: p => /example|e\.g\.|for instance|"[^"]{6,}"/i.test(p.user || '') },
    { key: 'steps', label: 'Encourages step-by-step reasoning', test: p => /step.by.step|first,.*then|\bstep\s*1\b|^\s*1[\.\)]/im.test(p.user || '') },
    { key: 'tags', label: 'Uses structured tags', test: p => /<[a-zA-Z_]+>/.test(p.user || '') },
    { key: 'format', label: 'Specifies length or format', test: p => /\b(words|sentences|paragraphs?|bullet|json|table|format|under \d+|no more than)\b/i.test(p.user || '') },
  ];
  const TIERS = [
    { min: 90, label: 'Forged' },
    { min: 70, label: 'Sharp' },
    { min: 40, label: 'Tempering' },
    { min: 0,  label: 'Raw ore' },
  ];

  function renderChecklistAndScore(){
    const p = state.draftPrompt;
    let passed = 0;
    const rows = CRITERIA.map(c => {
      const ok = c.test(p);
      if(ok) passed++;
      return `<li class="${ok ? 'done' : ''}"><span class="check-dot">${ok ? '✓' : ''}</span>${c.label}</li>`;
    }).join('');
    checklistEl.innerHTML = rows;

    const score = Math.round((passed / CRITERIA.length) * 100);
    const prevScore = Number(scoreNumEl.textContent) || 0;
    scoreNumEl.textContent = score;
    const tier = TIERS.find(t => score >= t.min);
    scoreTierEl.textContent = tier.label;

    const angle = -90 + (score / 100) * 180;
    needleEl.setAttribute('transform', `rotate(${angle} 100 100)`);

    if(score >= 90 && prevScore < 90){
      spark();
    }
  }

  function spark(){
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for(let i = 0; i < 7; i++){
      const s = document.createElement('span');
      s.className = 'spark';
      const angle = Math.random() * Math.PI * 2;
      const dist = 34 + Math.random() * 26;
      s.style.setProperty('--dx', (Math.cos(angle) * dist) + 'px');
      s.style.setProperty('--dy', (-Math.sin(angle) * dist) + 'px');
      gaugeCardEl.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
  }

  function resetTestOutput(){
    testOutputEl.className = 'test-output empty';
    testOutputEl.textContent = "Run a test to see Claude's response here.";
  }

  function substitute(text, vars){
    return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (m, name) => {
      const v = vars[name];
      return (v !== undefined && v !== '') ? v : m;
    });
  }

  document.getElementById('runBtn').addEventListener('click', async () => {
    const p = state.draftPrompt;
    if(!(p.user || '').trim()){
      testOutputEl.className = 'test-output error';
      testOutputEl.textContent = 'Write a prompt before running a test.';
      return;
    }
    testOutputEl.className = 'test-output loading';
    testOutputEl.textContent = 'Running…';

    const finalUser = substitute(p.user, p.variables || {});
    const finalSystem = substitute(p.system || '', p.variables || {});

    try{
      const body = {
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content: finalUser }],
      };
      if(finalSystem.trim()) body.system = finalSystem;

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      const text = (data.content || [])
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('\n')
        .trim();
      testOutputEl.className = 'test-output';
      testOutputEl.textContent = text || 'No text came back — the response may have used a tool call instead.';
    }catch(err){
      testOutputEl.className = 'test-output error';
      testOutputEl.textContent = "Couldn't reach the model. Check your connection and try again.";
    }
  });

  document.getElementById('savePromptBtn').addEventListener('click', () => {
    const p = state.draftPrompt;
    if(!p.name.trim() && !p.user.trim()){ promptNameEl.focus(); return; }
    if(!p.name.trim()) p.name = 'Untitled prompt';
    if(!p.id) p.id = uid();
    p.updatedAt = Date.now();

    const idx = state.library.prompts.findIndex(x => x.id === p.id);
    const copy = JSON.parse(JSON.stringify(p));
    if(idx >= 0) state.library.prompts[idx] = copy; else state.library.prompts.unshift(copy);
    writeJSON('anvil-library', state.library);

    const btn = document.getElementById('savePromptBtn');
    const original = btn.textContent;
    btn.textContent = 'Saved ✓';
    setTimeout(() => { btn.textContent = original; }, 1200);
  });

  /* ================= SKILL BUILDER ================= */
  const skillNameEl = document.getElementById('skillName');
  const skillDescEl = document.getElementById('skillDesc');
  const triggersListEl = document.getElementById('triggersList');
  const stepsListEl = document.getElementById('stepsList');
  const goodListEl = document.getElementById('goodList');
  const badListEl = document.getElementById('badList');
  const mdPreviewEl = document.getElementById('mdPreview');

  function hydrateSkillFields(){
    skillNameEl.value = state.draftSkill.name || '';
    skillDescEl.value = state.draftSkill.description || '';
  }
  [skillNameEl, skillDescEl].forEach(el => {
    el.addEventListener('input', () => {
      state.draftSkill.name = skillNameEl.value;
      state.draftSkill.description = skillDescEl.value;
      renderMdPreview();
      writeJSON('anvil-draft-skill', state.draftSkill);
    });
  });

  function renderListEditor(container, arrKey, placeholder){
    const arr = state.draftSkill[arrKey];
    container.innerHTML = arr.map((val, i) => `
      <div class="list-item">
        <span class="list-num">${i + 1}</span>
        <input type="text" data-arr="${arrKey}" data-idx="${i}" placeholder="${placeholder}" value="${escapeHtml(val)}">
        <button type="button" data-remove="${arrKey}" data-idx="${i}" aria-label="Remove">✕</button>
      </div>
    `).join('');
  }
  function renderTriggers(){ renderListEditor(triggersListEl, 'triggers', 'e.g. user uploads a CSV of transactions'); }
  function renderSteps(){ renderListEditor(stepsListEl, 'steps', 'e.g. Group rows by vendor'); }
  function renderGood(){ renderListEditor(goodListEl, 'good', 'A situation where this works well'); }
  function renderBad(){ renderListEditor(badListEl, 'bad', 'A situation where this should not apply'); }

  function bindListEditor(container, arrKey, rerender){
    container.addEventListener('input', (e) => {
      const inp = e.target.closest('input[data-arr]');
      if(!inp || inp.dataset.arr !== arrKey) return;
      state.draftSkill[arrKey][Number(inp.dataset.idx)] = inp.value;
      renderMdPreview();
      writeJSON('anvil-draft-skill', state.draftSkill);
    });
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-remove]');
      if(!btn || btn.dataset.remove !== arrKey) return;
      state.draftSkill[arrKey].splice(Number(btn.dataset.idx), 1);
      rerender();
      renderMdPreview();
      writeJSON('anvil-draft-skill', state.draftSkill);
    });
  }
  bindListEditor(triggersListEl, 'triggers', renderTriggers);
  bindListEditor(stepsListEl, 'steps', renderSteps);
  bindListEditor(goodListEl, 'good', renderGood);
  bindListEditor(badListEl, 'bad', renderBad);

  document.querySelectorAll('.btn-add').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.add;
      state.draftSkill[key].push('');
      ({ triggers: renderTriggers, steps: renderSteps, good: renderGood, bad: renderBad })[key]();
      const container = { triggers: triggersListEl, steps: stepsListEl, good: goodListEl, bad: badListEl }[key];
      const lastInput = container.querySelector('.list-item:last-child input');
      if(lastInput) lastInput.focus();
      writeJSON('anvil-draft-skill', state.draftSkill);
    });
  });

  function slug(s){
    return (s || 'untitled-skill').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'untitled-skill';
  }
  function buildMarkdown(skill){
    const triggers = skill.triggers.filter(Boolean);
    const steps = skill.steps.filter(Boolean);
    const good = skill.good.filter(Boolean);
    const bad = skill.bad.filter(Boolean);
    let md = `---\nname: ${slug(skill.name)}\ndescription: ${skill.description || '(describe when Claude should use this)'}\n---\n\n# ${skill.name || 'Untitled skill'}\n`;
    if(triggers.length){ md += `\n## When to use this\n` + triggers.map(t => `- ${t}`).join('\n') + '\n'; }
    if(steps.length){ md += `\n## Steps\n` + steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + '\n'; }
    if(good.length || bad.length){
      md += `\n## Examples\n`;
      good.forEach(g => md += `- **Good:** ${g}\n`);
      bad.forEach(b => md += `- **Avoid:** ${b}\n`);
    }
    return md;
  }
  function renderMdPreview(){ mdPreviewEl.textContent = buildMarkdown(state.draftSkill); }

  document.getElementById('copyMdBtn').addEventListener('click', async () => {
    try{
      await navigator.clipboard.writeText(mdPreviewEl.textContent);
      const btn = document.getElementById('copyMdBtn');
      const original = btn.textContent;
      btn.textContent = 'Copied ✓';
      setTimeout(() => { btn.textContent = original; }, 1200);
    }catch(e){ /* clipboard unavailable */ }
  });

  document.getElementById('saveSkillBtn').addEventListener('click', () => {
    const s = state.draftSkill;
    if(!s.name.trim()){ skillNameEl.focus(); return; }
    if(!s.id) s.id = uid();
    s.updatedAt = Date.now();

    const idx = state.library.skills.findIndex(x => x.id === s.id);
    const copy = JSON.parse(JSON.stringify(s));
    if(idx >= 0) state.library.skills[idx] = copy; else state.library.skills.unshift(copy);
    writeJSON('anvil-library', state.library);

    const btn = document.getElementById('saveSkillBtn');
    const original = btn.textContent;
    btn.textContent = 'Saved ✓';
    setTimeout(() => { btn.textContent = original; }, 1200);
  });

  /* ================= LIBRARY ================= */
  const libraryGridEl = document.getElementById('libraryGrid');
  const librarySearchEl = document.getElementById('librarySearch');
  const filterPillsEl = document.getElementById('filterPills');

  librarySearchEl.addEventListener('input', () => {
    state.librarySearch = librarySearchEl.value.toLowerCase();
    renderLibrary();
  });
  filterPillsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if(!btn) return;
    state.libraryFilter = btn.dataset.filter;
    filterPillsEl.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p === btn));
    renderLibrary();
  });

  function renderLibrary(){
    const q = state.librarySearch;
    let items = [];
    if(state.libraryFilter !== 'skills') items = items.concat(state.library.prompts.map(p => ({ type: 'prompt', data: p })));
    if(state.libraryFilter !== 'prompts') items = items.concat(state.library.skills.map(s => ({ type: 'skill', data: s })));
    if(q){
      items = items.filter(it => {
        const hay = it.type === 'prompt' ? (it.data.name + ' ' + it.data.user) : (it.data.name + ' ' + it.data.description);
        return hay.toLowerCase().includes(q);
      });
    }
    items.sort((a, b) => (b.data.updatedAt || 0) - (a.data.updatedAt || 0));

    if(items.length === 0){
      libraryGridEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><span class="mark">⚒</span>Nothing forged yet. Build a prompt or a skill to see it here.</div>`;
      return;
    }

    libraryGridEl.innerHTML = items.map(it => {
      const isPrompt = it.type === 'prompt';
      const snippet = isPrompt ? it.data.user : it.data.description;
      return `
        <div class="lib-card" data-type="${it.type}" data-id="${it.data.id}">
          <div class="lib-card-top">
            <span class="badge ${isPrompt ? 'badge-prompt' : 'badge-skill'}">${isPrompt ? 'Prompt' : 'Skill'}</span>
            <button class="btn-danger" data-del="${it.type}" data-id="${it.data.id}">Delete</button>
          </div>
          <h4>${escapeHtml(it.data.name || 'Untitled')}</h4>
          <p>${escapeHtml((snippet || '').slice(0, 160))}</p>
          <div class="lib-card-bottom"><time>${timeAgo(it.data.updatedAt)}</time></div>
        </div>
      `;
    }).join('');
  }

  libraryGridEl.addEventListener('click', (e) => {
    const delBtn = e.target.closest('button[data-del]');
    if(delBtn){
      e.stopPropagation();
      const type = delBtn.dataset.del, id = delBtn.dataset.id;
      if(type === 'prompt') state.library.prompts = state.library.prompts.filter(p => p.id !== id);
      else state.library.skills = state.library.skills.filter(s => s.id !== id);
      writeJSON('anvil-library', state.library);
      renderLibrary();
      return;
    }
    const card = e.target.closest('.lib-card');
    if(!card) return;
    const type = card.dataset.type, id = card.dataset.id;
    if(type === 'prompt'){
      const p = state.library.prompts.find(x => x.id === id);
      if(!p) return;
      state.draftPrompt = JSON.parse(JSON.stringify(p));
      hydrateStudioFields();
      renderVariables();
      renderChecklistAndScore();
      resetTestOutput();
      writeJSON('anvil-draft-prompt', state.draftPrompt);
      setView('studio');
    } else {
      const s = state.library.skills.find(x => x.id === id);
      if(!s) return;
      state.draftSkill = JSON.parse(JSON.stringify(s));
      hydrateSkillFields();
      renderTriggers(); renderSteps(); renderGood(); renderBad();
      renderMdPreview();
      writeJSON('anvil-draft-skill', state.draftSkill);
      setView('skills');
    }
  });

  document.getElementById('clearAllBtn').addEventListener('click', () => {
    if(!confirm('Clear every saved prompt and skill? This cannot be undone.')) return;
    state.library = { prompts: [], skills: [] };
    writeJSON('anvil-library', state.library);
    renderLibrary();
  });

  /* ================= init ================= */
  hydrateStudioFields();
  hydrateSkillFields();
  renderVariables();
  renderChecklistAndScore();
  renderTriggers(); renderSteps(); renderGood(); renderBad();
  renderMdPreview();
})();
