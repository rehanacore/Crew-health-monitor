
'use strict';
const WORD = {ok:'Normal',warn:'Warning',bad:'Critical'};
const ALERT_WORD = {warn:'Warning',bad:'Critical'};
const COLOR = {ok:'var(--ok)',warn:'var(--warn)',bad:'var(--bad)'};
const PAGES = ['today','checkin','body','trends','learn','crew','guide'];
const VIEW = {page:'today', astro:0, region:'heart'};
const TREND_IDS = ['hr','bp','glu','temp','spo2','sleep','ex','mood','rad','co2','o2','ctemp','hum','kpa'];

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pill = (s,t) => `<span class="pill" data-s="${s}">${t||WORD[s]}</span>`;
const ago = n => n===0 ? 'Today' : n===1 ? 'Yesterday' : n+' days ago';
const tellWho = r => r.notify===3 ? 'the flight surgeon' : 'your crew';

/* ---------- icons (simple line icons) ---------- */
const ICON = {
  hr:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.500 3c-1.760 0-3 .5-4.500 2-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7Z"/><path d="M3.200 12H9l1.500-2 2 4 1.500-2h3.800"/>',
  bp:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  glu:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500s-3.500-4-4-6.500c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/>',
  temp:'<path d="M14 4v10.540a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  spo2:'<path d="M17.700 7.700a2.500 2.500 0 1 1 1.800 4.300H2"/><path d="M9.600 4.600A2 2 0 1 1 11 8H2"/><path d="M12.600 19.400A2 2 0 1 0 14 16H2"/>',
  sleep:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  ex:'<path d="m6.500 6.500 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>',
  mood:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.500 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
  rad:'<circle cx="12" cy="12" r="2"/><path d="M12 10 8.500 3.600A10 10 0 0 1 15.500 3.600Z"/><path d="m13.700 13 7.200.1A10 10 0 0 1 17.400 19.600Z"/><path d="m10.300 13-3.700 6.600A10 10 0 0 1 3.100 13.100Z"/>',
  co2:'<path d="M17.700 7.700a2.500 2.500 0 1 1 1.800 4.300H2"/><path d="M12.600 19.400A2 2 0 1 0 14 16H2"/>',
  o2:'<path d="M17.700 7.700a2.500 2.500 0 1 1 1.800 4.300H2"/><path d="M9.600 4.600A2 2 0 1 1 11 8H2"/><path d="M12.600 19.400A2 2 0 1 0 14 16H2"/>',
  ctemp:'<path d="M14 4v10.540a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  hum:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500s-3.500-4-4-6.500c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/>',
  kpa:'<path d="m12 14 4-4"/><path d="M3.340 19a10 10 0 1 1 17.320 0"/>',
  lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>',
  orbit:'<circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><path d="M10.400 6.100A8 8 0 1 0 17.900 13.600"/>',
  brain:'<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.770 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.770 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>',
  clip:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  gauge:'<path d="m12 14 4-4"/><path d="M3.340 19a10 10 0 1 1 17.320 0"/>',
  scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  chart:'<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  radio:'<path d="M4.900 19.100a10 10 0 0 1 0-14.200"/><path d="M7.800 16.200a6 6 0 0 1 0-8.400"/><circle cx="12" cy="12" r="2"/><path d="M16.200 7.800a6 6 0 0 1 0 8.400"/><path d="M19.100 4.900a10 10 0 0 1 0 14.200"/>',
  star:'<path d="m12 2 3.100 6.300 6.900 1-5 4.900 1.200 6.800L12 17.700 5.800 21l1.200-6.800-5-4.900 6.900-1z"/>',
  flame:'<path d="M8.500 14.500A2.500 2.500 0 0 0 11 12c0-1.400-.5-2-1-3-1.100-2.100-.2-4 2-6 .5 2.500 2 4.900 4 6.500 2 1.600 3 3.500 3 5.500a7 7 0 1 1-14 0c0-1.200.4-2.400 1-3 0 1.100.8 2.500 2.500 2.500z"/>'
};
const ico = (k,cls) => `<svg class="ico ${cls||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]||''}</svg>`;

/* ---------- shared pieces ---------- */
function spark(a,id){
  const k = CARD_META[id].keys[0], c = INDS[k], d0 = c.domain[0], d1 = c.domain[1];
  const pts = a.H[k].map((v,i)=>{
    const x = i*100/(DAYS-1);
    const y = 28 - (Math.min(d1,Math.max(d0,v))-d0)/(d1-d0)*26;
    return x.toFixed(1)+','+y.toFixed(1);
  }).join(' ');
  return `<svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" style="stroke:${COLOR[stat(a,id)]}"/></svg>`;
}
function cardHTML(a,id){
  const m = CARD_META[id], s = stat(a,id), v = cardValue(a,id);
  const unit = id==='mood' ? '/ 5 · ' + MOODW[a.H.mood[DAYS-1]] : m.unit;
  return `<li class="card" data-s="${s}"><span class="c-label">${m.label}</span>`+
    `<div class="c-val"><span class="num">${v}</span><span class="unit">${unit}</span></div>`+
    `${pill(s)}${spark(a,id)}<span class="c-hint">${m.hint}</span></li>`;
}
function triageHTML(tr){
  const t = TRI[tr.level];
  return `<div class="triage" data-l="${tr.level}" role="status">`+
    `<div class="tri-top"><span class="tri-step">Level ${tr.level} of 3</span><span class="tri-label">${t.label}</span></div>`+
    `<p>${t.text}</p>`+
    (tr.reasons.length ? `<ul class="reasons">${tr.reasons.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>` : '')+
    `<div class="ladder" aria-hidden="true">${[0,1,2,3].map(i=>`<span data-on="${i<=tr.level?1:0}"></span>`).join('')}</div></div>`;
}
function protoHTML(id){
  const p = PROTO[id]; if(!p) return '';
  return `<div class="proto"><div><span class="k kc">Likely causes</span><p>${p.c}</p></div>`+
    `<div><span class="k kg">Do now</span><ol class="fix">${p.n.map(x=>`<li>${x}</li>`).join('')}</ol></div>`+
    (p.s?`<div><span class="k kc">Space-specific tip</span><p>${p.s}</p></div>`:'')+
    `<div><span class="k kc">Check again</span><p>${p.r}</p></div>`+
    (p.t?`<div><span class="k kc">Further treatment (needs flight surgeon approval)</span><p>${p.t} Do not take any medicine without that approval.</p></div>`:'')+
    `<div class="callbox"><span class="k">Get help if</span>${p.e}</div>`+
    `<div><span class="k kw">Avoid</span><p>${p.a}</p></div>`+
    `<p class="src">Based on: ${(typeof SRC!=='undefined' && SRC[id]) || 'Prototype rule, to be reviewed by medical experts'}</p></div>`;
}
function stepsHTML(r){
  if(!PROTO[r.id]) return '';
  return `<details class="fixd"${LINK.on?'':' open'}><summary>What to do</summary>${protoHTML(r.id)}</details>`;
}
function alertRow(r){
  return `<li class="alert"><span class="pill" data-s="${r.level}">${ALERT_WORD[r.level]}</span><b>${esc(r.title)}</b>`+
    `<span class="who">${LINK.on?'Tell '+tellWho(r):'Ground offline: act now'}</span><span class="adv">${esc(r.advice)}</span>${stepsHTML(r)}</li>`;
}
function alertList(rules, emptyText){
  return rules.length ? rules.map(alertRow).join('') : `<li><p class="empty">${emptyText}</p></li>`;
}
function todoHTML(a){
  const items = CARD_ALL.filter(id=>stat(a,id)!=='ok');
  if(!items.length) return '<p class="empty" style="margin-top:14px">Nothing to fix today. Keep exercising, sleeping and eating well.</p>';
  return `<h3 style="margin-top:16px">What to do</h3><ul class="todo">`+items.map(id=>{
    const g = GUIDE[id], s = stat(a,id);
    return `<li><b>${CARD_META[id].label}</b> ${pill(s)}<ul class="acts" style="margin-top:8px">${g.acts.map(x=>`<li>${x}</li>`).join('')}</ul>`+
      `<p class="call ${s==='bad'?'bad':''}">${g.call}</p></li>`;
  }).join('')+`</ul>`;
}
const NOM = ['Nominal','Take care','Tell crew','Call surgeon'];

/* ---------- header ---------- */
function renderHeader(){
  const tr = triage(ME), t = TRI[tr.level], el = $('crew-status');
  el.dataset.s = t.s;
  el.textContent = NOM[tr.level];
}

/* ---------- page 1: today ---------- */
const ROUTINE = [
  {t:'06:00', n:'Wake up and post-sleep check', d:true},
  {t:'06:30', n:'Drink 500 mL of water', d:true},
  {t:'07:00', n:'Morning health check-in', auto:true},
  {t:'07:30', n:'Breakfast with vitamin D', d:false},
  {t:'11:00', n:'Treadmill session (60 min)', d:false},
  {t:'16:00', n:'Resistance training on ARED (60 min)', d:false},
  {t:'19:30', n:'Call home or crew time', d:false},
  {t:'21:30', n:'Lights out, eye mask on', d:false}
];
const routineDone = r => r.auto ? !!ME.submitted : !!r.d;
function renderRoutine(){
  const done = ROUTINE.filter(routineDone).length;
  $('t-count').textContent = done + '/' + ROUTINE.length;
  $('t-bar').setAttribute('aria-valuenow', String(done));
  $('t-bar').firstElementChild.style.width = Math.round(done/ROUTINE.length*100) + '%';
  $('t-tasks').innerHTML = ROUTINE.map((r,i)=>{
    const d = routineDone(r);
    return `<li><button type="button" class="rt" data-task="${i}" aria-pressed="${d}"><span class="ck" aria-hidden="true"></span><span class="tm">${r.t}</span><span class="nm">${r.n}</span></button></li>`;
  }).join('');
}
function progressHTML(){
  const p = points(ME), lv = levelOf(p), st = streak(ME), bs = badges(ME);
  const pct = lv.to ? Math.round((p-lv.from)/(lv.to-lv.from)*100) : 100;
  const left = lv.to ? Math.max(0,lv.to-p) : 0;
  return `<div class="tiles2"><div class="tile"><span class="k">Points</span><b class="cy">${p}</b></div>`+
    `<div class="tile amber"><span class="k">Streak</span><b>${ico('flame','fl')}${st}<small> days</small></b></div></div>`+
    `<div class="bar thin" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to the next level"><i style="width:${pct}%"></i></div>`+
    `<div class="lvl"><span>${lv.name}</span><span>${lv.next ? left+' points to '+lv.next : 'Top level'}</span></div>`+
    `<div class="eyebrow" style="margin:10px 0 6px">Badges</div>`+
    `<ul class="badges2">${bs.map(b=>`<li class="badge" data-on="${b.on?1:0}" title="${esc(b.d)}">${ico('star')}<span>${b.n}</span></li>`).join('')}</ul>`+
    (ME.submitted ? '' : `<p class="note-box">Save today's check-in to extend your streak and earn points.</p>`);
}
function envHTML(){
  const E = ENVS[STATE.env];
  return `<dl class="kv"><dt>Gravity</dt><dd>${E.gravity}</dd><dt>Radiation</dt><dd>${E.radText}</dd>`+
    (E.extra||[]).map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')+
    `<dt>Watch closely</dt><dd>${E.watch.map(watchLabel).join(', ')}</dd></dl>`+
    `<ul class="acts">${E.notes.map(n=>`<li>${n}</li>`).join('')}</ul>`;
}
function renderTodayStatic(){
  document.querySelectorAll('#scenarios button').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.scn===ME.scn)));
  $('t-envs').innerHTML = Object.keys(ENVS).map(k=>`<button class="seg" type="button" data-env="${k}" aria-pressed="${k===STATE.env}">${ENVS[k].short}</button>`).join('');
  $('t-env').innerHTML = envHTML();
  $('t-progress').innerHTML = progressHTML();
  renderRoutine();
}
function greet(){
  const h = new Date().getHours();
  return (h<12 ? 'Good morning' : h<18 ? 'Good afternoon' : 'Good evening') + ', Astronaut ' + ME.id + '.';
}
function statusHTML(tr){
  const t = TRI[tr.level];
  const beat = 'L40 40 L52 30 L64 40 L96 40 L108 48 L122 8 L136 62 L146 40 L190 40 L204 28 L218 40';
  const wave = 'M0 40 ' + beat + ' L240 40 ' + beat.replace(/L(\d+) /g,(m,x)=>'L'+(Number(x)+240)+' ') + ' L480 40 ' + beat.replace(/L(\d+) /g,(m,x)=>'L'+(Number(x)+480)+' ') + ' L720 40';
  return `<div class="eyebrow">Today's status</div><h3 class="ph">Crew member &middot; Astronaut ${ME.id}, ${ME.role}</h3>`+
    `<div class="st-row" data-l="${tr.level}"><div class="st-icon">${ico('hr')}</div>`+
    `<div class="st-text" role="status"><span class="eyebrow">Level ${tr.level} of 3</span><div class="st-label">${t.label}</div><p>${t.text}</p></div></div>`+
    (tr.reasons.length ? `<ul class="reasons">${tr.reasons.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>` : '')+
    `<div class="levels" data-l="${tr.level}" aria-hidden="true">${TRI.map((x,i)=>`<div data-on="${i===tr.level?1:0}"><b>${i}</b><span>${x.label}</span></div>`).join('')}</div>`+
    `<svg class="wave" data-l="${tr.level}" viewBox="0 0 720 70" preserveAspectRatio="none" aria-hidden="true"><path d="${wave}"/></svg>`+
    `<div class="btnrow"><button class="seg primary" type="button" data-go="checkin">${ico('clip','sm')}Start check-in</button><button class="seg" type="button" data-go="body">Open body scan</button></div>`;
}
function renderTodayLive(){
  const tr = triage(ME);
  $('t-greet').textContent = greet();
  $('t-status').innerHTML = statusHTML(tr);
  $('t-body').innerHTML = CARD_BODY.map(id=>cardHTML(ME,id)).join('');
  $('t-cabin').innerHTML = CARD_CABIN.map(id=>cardHTML(ME,id)).join('');
  if(!LINK.on && tr.level>=1) $('t-status').insertAdjacentHTML('beforeend','<p class="onboard">Ground not reachable. Do not wait for a reply. Follow the onboard steps below.</p>');
  if(!$('t-alerts').querySelector('details[open]') || !LINK.on) $('t-alerts').innerHTML = alertList(tr.rules, 'No active warnings. Your readings are inside their normal ranges.');
}
function renderToday(){ renderTodayStatic(); renderTodayLive(); renderLinkUI(); }

/* ---------- page 2: check-in ---------- */
const FIELD = {
  hr:{l:'Heart rate', h:'Resting, after 5 min seated'},
  sys:{l:'Blood pressure (top)', h:'Systolic'},
  dia:{l:'Blood pressure (bottom)', h:'Diastolic'},
  glu:{l:'Blood sugar', h:'Before breakfast'},
  temp:{l:'Temperature', h:'Oral or forehead'},
  spo2:{l:'Oxygen (SpO2)', h:'Finger pulse oximeter'},
  sleep:{l:'Sleep', h:'Last sleep period'},
  ex:{l:'Exercise', h:'Yesterday, all devices'}
};
let formBuilt = false;
function buildForm(){
  if(formBuilt) return;
  formBuilt = true;
  $('ci-fields').innerHTML = USER_KEYS.filter(k=>k!=='mood').map(k=>{
    const c = INDS[k], f = FIELD[k];
    return `<div class="field"><div class="lrow"><label class="flabel" for="f-${k}">${f.l}</label><span class="unit">${c.unit}</span></div>`+
      `<input type="number" id="f-${k}" data-k="${k}" inputmode="decimal" step="${c.dec?'0.1':'1'}" min="${c.min}" max="${c.max}" aria-describedby="e-${k}">`+
      `<div class="lrow"><span class="fhint">${f.h}. Normal ${c.hint}</span><span class="pill sm" id="p-${k}" data-s="none">Enter</span></div><span class="err" id="e-${k}" role="alert"></span></div>`;
  }).join('');
  $('ci-mood').innerHTML = [1,2,3,4,5].map(n=>`<input type="radio" name="mood" id="mood${n}" value="${n}"><label for="mood${n}"><b>${n}</b><span>${MOODW[n]}</span></label>`).join('');
}
function readNum(k){
  const el = $('f-'+k), raw = el.value.trim();
  if(raw==='') return {empty:true};
  const v = Number(raw);
  if(!isFinite(v)) return {bad:true};
  const c = INDS[k];
  if(v<c.min || v>c.max) return {bad:true};
  return {v};
}
function updatePill(k){
  const r = readNum(k), p = $('p-'+k);
  if(r.empty){ p.dataset.s = 'none'; p.textContent = 'Enter'; return; }
  if(r.bad){ p.dataset.s = 'none'; p.textContent = 'Check'; return; }
  const s = statusOf(k, r.v);
  p.dataset.s = s; p.textContent = WORD[s];
}
function setForm(vals){
  USER_KEYS.forEach(k=>{
    if(k==='mood'){
      const r = $('mood'+vals.mood); if(r) r.checked = true;
    } else {
      $('f-'+k).value = INDS[k].dec ? Number(vals[k]).toFixed(INDS[k].dec) : String(vals[k]);
      $('f-'+k).removeAttribute('aria-invalid'); $('e-'+k).textContent = '';
      updatePill(k);
    }
  });
  $('e-mood').textContent = ''; $('e-form').textContent = '';
}
function todayVals(a){
  const o = {}; USER_KEYS.forEach(k=>{ o[k] = a.H[k][DAYS-1]; }); return o;
}
function resultPlaceholder(){
  $('ci-result').innerHTML = `<div class="placeholder"><span class="ring" aria-hidden="true"></span><p>Save your check-in to see each reading rated as normal, warning or critical, with advice.</p></div>`;
}
function onSubmit(e){
  e.preventDefault();
  const vals = {}; let first = null;
  USER_KEYS.forEach(k=>{
    if(k==='mood') return;
    const r = readNum(k), el = $('f-'+k), err = $('e-'+k), c = INDS[k];
    if(r.empty){ err.textContent = 'Enter ' + FIELD[k].l.toLowerCase() + ' in ' + c.unit + '.'; el.setAttribute('aria-invalid','true'); if(!first) first = el; }
    else if(r.bad){ err.textContent = 'Enter a number between ' + c.min + ' and ' + c.max + ' ' + c.unit + '.'; el.setAttribute('aria-invalid','true'); if(!first) first = el; }
    else { err.textContent = ''; el.removeAttribute('aria-invalid'); vals[k] = r.v; }
  });
  const m = document.querySelector('input[name="mood"]:checked');
  if(!m){ $('e-mood').textContent = 'Choose how you feel today.'; if(!first) first = $('mood3'); } else { $('e-mood').textContent = ''; vals.mood = Number(m.value); }
  if(first){
    $('e-form').textContent = 'Fix the highlighted boxes and save again.';
    first.focus();
    return;
  }
  $('e-form').textContent = '';
  const firstSave = !ME.submitted;
  const before = points(ME);
  USER_KEYS.forEach(k=>{ ME.H[k][DAYS-1] = k==='mood' ? vals[k] : q(k,vals[k]); });
  ME.H.logged[DAYS-1] = true;
  ME.submitted = true;
  logRec('checkin','Check-in saved'+(LINK.on?' and report sent to flight surgeon':' on device. Report will be sent when the link returns.'));
  trackAlerts();
  renderResult(firstSave ? points(ME) - before : null);
  renderHeader();
  const res = $('ci-panel');
  if(window.innerWidth<860 && res.scrollIntoView) res.scrollIntoView({behavior:'smooth', block:'start'});
}
function renderResult(gained){
  const tr = triage(ME);
  const rows = CARD_BODY.map(id=>{
    const s = stat(ME,id), m = CARD_META[id];
    const unit = id==='mood' ? '/ 5' : m.unit;
    return `<div class="res-row"><span>${m.label}</span><span class="v">${cardValue(ME,id)} ${unit}</span>${pill(s)}</div>`;
  }).join('');
  $('ci-result').innerHTML = `<p class="points">${gained===null?'Check-in updated · today is already counted':'Check-in saved · +'+gained+' points'} · ${streak(ME)} day streak</p>`+`<p class="note-box">${LINK.on?'Report sent to the flight surgeon (simulated).':'Ground offline. Saved on this device and sent when the link returns.'}</p>`+
    triageHTML(tr)+`<div class="res-list" style="margin-top:14px">${rows}</div>`+todoHTML(ME)+
    `<div class="btnrow"><button class="seg" type="button" data-go="body">See your body</button><button class="seg" type="button" data-go="today">Back to today</button></div>`;
}

/* ---------- page 3: body ---------- */
function renderBodyChips(){
  $('b-chips').innerHTML = REGION_ORDER.filter(k=>k!=='whole').map(k=>`<button class="seg" type="button" data-region="${k}" aria-pressed="${k===VIEW.region}">${REGIONS[k].name.replace(' and ',' & ')}</button>`).join('')+
    `<button class="seg" type="button" data-region="whole" aria-pressed="${VIEW.region==='whole'}">Whole body</button>`;
}
function renderBodyFigure(){
  document.querySelectorAll('svg.fig .region').forEach(g=>{
    const k = g.dataset.region;
    g.dataset.s = regionStatus(ME,k);
    g.setAttribute('aria-pressed', String(k===VIEW.region));
  });
  const tag = $('b-tag');
  document.querySelectorAll('svg.fig .dot').forEach(d=>{
    const k = d.dataset.for;
    d.dataset.s = regionStatus(ME,k);
    d.classList.toggle('on', k===VIEW.region);
    if(k===VIEW.region && tag){
      const x = +d.getAttribute('cx'), y = +d.getAttribute('cy');
      const t = tag.querySelector('text'); t.textContent = k==='bones' ? 'BONES' : REGIONS[k].name.split(' ')[0].toUpperCase();
      tag.querySelector('rect').setAttribute('width', t.textContent.length*10+22);
      tag.querySelector('text').setAttribute('x', (t.textContent.length*10+22)/2);
      tag.setAttribute("transform", `translate(${x+16} ${y})`);
      tag.style.display = '';
    }
  });
  if(tag && VIEW.region==='whole') tag.style.display = 'none';
  const tr = triage(ME), lv = $('b-level');
  lv.dataset.s = TRI[tr.level].s; lv.textContent = 'Level ' + tr.level;
  $('b-scan').textContent = 'Scan · Astronaut ' + ME.id;
}
function renderBodyDetail(){
  const k = VIEW.region, R = REGIONS[k], s = regionStatus(ME,k);
  const lines = R.keys.map(id=>{
    const st = stat(ME,id), m = CARD_META[id];
    const hint = st==='ok' ? 'In range.' : (st==='warn' ? 'A little outside the normal range.' : 'In the critical range.');
    return `<div class="reading-line"><span>${m.label}</span><span class="v" data-s="${st}">${cardValue(ME,id)}</span><span class="unit">${id==='mood'?'/ 5':m.unit}</span><small>${hint}</small></div>`;
  }).join('');
  const calls = R.keys.filter(id=>stat(ME,id)!=='ok').map(id=>`<p class="callbox ${stat(ME,id)==='warn'?'warn':''}"><span class="k">${CARD_META[id].label}: when to get help</span>${GUIDE[id].call}</p>`).join('');
  $('b-detail').innerHTML = `<div class="ph-row"><div><div class="eyebrow">Selected region</div><h3 class="ph">${R.name}</h3></div>${pill(s)}</div>`+
    `<div class="cols4"><div><span class="k kc">What it does</span><p>${R.does}</p></div>`+
    `<div><span class="k kc">In space</span><p>${R.space}</p></div>`+
    `<div><span class="k kc kg">What you can do</span><ul class="acts">${R.acts.map(x=>`<li>${x}</li>`).join('')}</ul></div>`+
    `<div><span class="k kc">Your readings</span>${lines}${R.note?`<p class="muted sm">${R.note}</p>`:''}</div></div>`+calls+
    `<div class="btnrow"><button class="seg" type="button" data-go="learn">Open the full guide</button></div>`;
}

function renderBodyHud(){
  const H = ME.H;
  const hrv = cardValue(ME,'hr'), sp = cardValue(ME,'spo2');
  const beat = 'M0 30 L30 30 L38 24 L46 30 L70 30 L76 36 L84 4 L92 52 L98 30 L130 30 L140 22 L150 30 L400 30';
  const C = 2*Math.PI*40, f = Math.max(0,Math.min(1,(+sp)/100))*C;
  const gauge = `<svg class="gauge" viewBox="0 0 110 110" role="img" aria-label="Oxygen ${sp} percent"><circle cx="55" cy="55" r="40" fill="none" stroke="rgba(120,170,230,.2)" stroke-width="8"/><circle cx="55" cy="55" r="40" fill="none" stroke="${COLOR[stat(ME,'spo2')]}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${f.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/><circle cx="55" cy="55" r="31" fill="none" stroke="rgba(120,190,255,.35)" stroke-width="1" stroke-dasharray="3 5"/><text x="55" y="58" text-anchor="middle" font-size="22" fill="${COLOR[stat(ME,'spo2')]}" font-family="var(--mono)">${sp}%</text><text x="55" y="75" text-anchor="middle" font-size="8" fill="#8ea5cf" font-family="var(--mono)">SPO2</text></svg>`;
  const tile = id => { const m=CARD_META[id], s=stat(ME,id); return `<div class="vt" data-s="${s}"><span class="k">${m.label}</span><b>${cardValue(ME,id)}<small>${id==='mood'?'/5':m.unit}</small></b></div>`; };
  // sleep bars, last 7 days
  const sl = H.sleep.slice(-7), sMax = 10, bw = 38;
  const sbars = `<svg class="mini big" viewBox="0 0 300 140" aria-label="Sleep hours for the last 7 days" role="img">`+
    [0,3,6,10].map(v=>{ const y = 112-(v/sMax)*100; return `<line x1="28" x2="296" y1="${y}" y2="${y}" stroke="rgba(120,170,230,.15)"/><text x="22" y="${y+3}" text-anchor="end" class="ax">${v}</text>`; }).join('')+
    sl.map((v,i)=>{ const h = Math.max(2,v/sMax*100); const x = 34+i*(bw+1.5); return `<rect x="${x}" y="${(112-h).toFixed(1)}" width="${bw-6}" height="${h.toFixed(1)}" rx="1.5" fill="#3b82f6"/><text x="${x+(bw-6)/2}" y="128" text-anchor="middle" class="ax">${i===6?'Now':'D-'+(6-i)}</text>`; }).join('')+`</svg>`;
  // heart rate 14 days area
  const hr = H.hr.slice(-14), lo = 40, hi = 140;
  const px = i => 30+i*(266/13), py = v => 112-(Math.min(hi,Math.max(lo,v))-lo)/(hi-lo)*100;
  const line = hr.map((v,i)=>(i?'L':'M')+px(i).toFixed(1)+' '+py(v).toFixed(1)).join(' ');
  const harea = `<svg class="mini big" viewBox="0 0 300 140" aria-label="Heart rate for the last 14 days" role="img"><defs><linearGradient id="hrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".4"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs>`+
    [65,90,115,140].map(v=>{ const y = py(v); return `<line x1="28" x2="296" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(120,170,230,.15)"/><text x="22" y="${(y+3).toFixed(1)}" text-anchor="end" class="ax">${v}</text>`; }).join('')+
    `<path d="${line} L296 112 L30 112 Z" fill="url(#hrg)"/><path d="${line}" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linejoin="round"/></svg>`;
  $('b-hud').innerHTML =
    `<div class="panel ecgcard"><div class="eyebrow">Live</div><h3 class="ph">ECG &middot; Lead II</h3>`+
      `<div class="ecgrow"><span class="pulsedot" data-s="${stat(ME,'hr')}"></span><svg class="ecg" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="${beat}"/></svg><div class="hud-big" data-s="${stat(ME,'hr')}">${hrv}<small>bpm</small></div></div></div>`+
    `<div class="panel"><div class="eyebrow">Respiratory</div><h3 class="ph">Oxygen</h3><div class="gwrap">${gauge}</div></div>`+
    `<div class="panel"><div class="eyebrow">Vitals</div><h3 class="ph">Snapshot</h3><div class="vts">${['bp','temp','glu','mood'].map(tile).join('')}</div></div>`+
    `<div class="panel"><div class="eyebrow">7 days</div><h3 class="ph">Sleep (hours)</h3>${sbars}</div>`+
    `<div class="panel"><div class="eyebrow">14 days</div><h3 class="ph">Heart rate</h3>${harea}</div>`;
}
function renderBody(){ renderBodyHud(); renderBodyChips(); renderBodyFigure(); renderBodyDetail(); }
function renderBodyLive(){
  renderBodyFigure();
  renderBodyHud();
  if(!$('b-detail').contains(document.activeElement)) renderBodyDetail();
}

/* ---------- page 4: trends ---------- */
function curve(p){
  let d = 'M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1);
  for(let i=0;i<p.length-1;i++){
    const a = p[i-1]||p[i], b = p[i], c = p[i+1], e = p[i+2]||c;
    d += ` C${(b[0]+(c[0]-a[0])/6).toFixed(1)} ${(b[1]+(c[1]-a[1])/6).toFixed(1)} ${(c[0]-(e[0]-b[0])/6).toFixed(1)} ${(c[1]-(e[1]-b[1])/6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}
function trendCard(a,id){
  const m = CARD_META[id], k0 = m.keys[0], c0 = INDS[k0];
  const dom = id==='bp' ? [50,160] : c0.domain, step = id==='bp' ? 30 : c0.step;
  const W = 520, Ht = 220, M = {l:42,r:14,t:10,b:28};
  const d0 = dom[0], d1 = dom[1];
  const x = i => M.l + i*(W-M.l-M.r)/(DAYS-1);
  const y = v => M.t + (1-(Math.min(d1,Math.max(d0,v))-d0)/(d1-d0))*(Ht-M.t-M.b);
  const dec = step%1 ? 1 : 0;
  let g = '';
  for(let v=d0; v<=d1+1e-9; v+=step){
    const yy = y(v).toFixed(1);
    g += `<line x1="${M.l}" x2="${W-M.r}" y1="${yy}" y2="${yy}" stroke="rgba(120,170,230,.14)"/><text class="ax" x="${M.l-8}" y="${(+yy+4).toFixed(1)}" text-anchor="end">${v.toFixed(dec)}</text>`;
  }
  let bands = '';
  m.keys.forEach(k=>{
    const nr = INDS[k].normal, top = y(nr[1]), bot = y(nr[0]);
    bands += `<rect x="${M.l}" y="${top.toFixed(1)}" width="${W-M.l-M.r}" height="${Math.max(1,bot-top).toFixed(1)}" fill="var(--ok)" fill-opacity=".14" stroke="var(--ok)" stroke-opacity=".5" stroke-dasharray="4 3"/>`;
  });
  const xl = [0,3,6,9,12].map(i=>`<text class="ax" x="${x(i).toFixed(1)}" y="${Ht-8}" text-anchor="middle">D-${13-i}</text>`).join('');
  let lines = '', hits = '';
  m.keys.forEach((k,si)=>{
    const col = si===0 ? '#22d3ee' : '#8b9cff';
    const data = a.H[k], pts = data.map((v,i)=>[x(i),y(v)]);
    const path = curve(pts);
    if(si===0 && m.keys.length===1) lines += `<defs><linearGradient id="ga-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".38"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs><path d="${path} L${x(DAYS-1).toFixed(1)} ${Ht-M.b} L${x(0).toFixed(1)} ${Ht-M.b} Z" fill="url(#ga-${id})"/>`;
    lines += `<path d="${path}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    lines += data.map((v,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i===DAYS-1?5.5:2.6}" fill="${i===DAYS-1?COLOR[statusOf(k,v)]:col}"${i===DAYS-1?' stroke="#06101f" stroke-width="2"':''}><title>${i===DAYS-1?'Today':'D-'+(DAYS-1-i)}: ${fmt(k,v)} ${c0.unit}</title></circle>`).join('');
    hits += data.map((v,i)=>`<circle class="hit" data-pt="${id}" data-i="${i}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="13" fill="transparent" tabindex="0" role="button" aria-label="${i===DAYS-1?'Today':'Day minus '+(DAYS-1-i)}: ${fmt(k,v)} ${c0.unit}"/>`).join('');
  });
  const s = stat(a,id);
  return `<div class="panel tc"><div class="ph-row"><div><div class="eyebrow">${m.unit==='out of 5'?'1 to 5':m.unit}</div><h3 class="ph">${m.label}</h3></div>`+
    `<div class="tcv"><b>${cardValue(a,id)}</b>${pill(s)}</div></div>`+
    `<svg viewBox="0 0 ${W} ${Ht}" class="tsvg" role="img" aria-label="${m.label} over the last 14 days for astronaut ${a.id}, today ${cardValue(a,id)} ${m.unit}">${bands}${g}${xl}${lines}<circle class="selring" id="sr-${id}" r="9" fill="none" stroke="#fff" stroke-width="2" style="display:none;pointer-events:none"/>${hits}</svg><div class="readout" id="ro-${id}" aria-live="polite">Tap a dot to see that day's reading.</div></div>`;
}
function renderTrends(){
  $('tr-astro').innerHTML = CREW.map((a,i)=>`<button class="seg" type="button" data-astro="${i}" aria-pressed="${i===VIEW.astro}">Astronaut ${a.id}</button>`).join('');
  renderTrendBody();
}
function renderTrendBody(){
  const a = CREW[VIEW.astro];
  $('tr-who').textContent = `Astronaut ${a.id} · ${a.role}`;
  $('tr-grid').innerHTML = TREND_IDS.map(id=>trendCard(a,id)).join('');
  $('tr-alerts').innerHTML = alertList(activeRules(a.H), 'No active warnings for this astronaut.');
}

/* ---------- page 5: learn (written once) ---------- */
const CABIN_REF = [
  ['Cabin CO2','mmHg','0 to 2.5','Above 2.5 to 3','Above 3'],
  ['Oxygen (O2) partial pressure','mmHg','145 to 155','127 to below 145, or above 155 to 356','Below 127, or above 356'],
  ['Cabin temperature','°C','18 to 27 (comfort range*)','Outside the comfort range','Mission-approved thermal limit exceeded'],
  ['Cabin relative humidity','% RH','25 to 75 (comfort range*)','Outside the comfort range','Mission-approved humidity limit exceeded'],
  ['Cabin air pressure','kPa','Above 34.5 to 103','Approaching either boundary','34.5 or below, or above 103'],
  ['O2 consumption','kg/min × 10⁻⁴','Activity-specific reference','Unexpected change from the activity baseline','Mission-defined metabolic alarm exceeded'],
  ['CO2 production','kg/min × 10⁻⁴','Activity-specific reference','Unexpected change from the activity baseline','Mission-defined metabolic alarm exceeded']
];
const META_REF = [['Sleep','3.60','4.55'],['Normal activity','5.68','7.20'],['Exercise','39.40','49.85']];
const HZ_ICON = ['rad','lock','globe','orbit','brain'];
function renderLearn(){
  $('l-inds').innerHTML = CARD_ALL.map(id=>{
    const m = CARD_META[id], g = GUIDE[id];
    const rng = id==='bp' ? '90 to 119 over 60 to 79 mmHg' : INDS[m.keys[0]].hint + ' ' + m.unit;
    return `<details class="ind"><summary>${ico(id,'ib')}<span class="nm">${m.label}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary><div class="ind-body">`+
      `<div class="icol"><div><span class="k kc">Why it matters</span><p>${g.why}</p></div>`+
      `<div><span class="k kc">How it is measured in space</span><p>${g.how}</p></div>`+
      `<div><span class="k kc kg">What you can do</span><ul class="acts">${g.acts.map(x=>`<li>${x}</li>`).join('')}</ul></div></div>`+
      `<div class="icol"><div><span class="k kc">What space does</span><p>${g.space}</p></div>`+
      `<div class="callbox"><span class="k">When to get help</span>${g.call}</div>`+
      `<p class="muted sm">Normal ${rng}</p></div></div></details>`;
  }).join('');
  $('l-hz').innerHTML = HAZARDS.map((h,i)=>`<li class="hz2">${ico(HZ_ICON[i]||'rad','hi')}<span class="hn">0${i+1}</span><h4>${h.n}</h4><p>${h.what}</p><span class="k kc">What it does to the body</span><p>${h.body}</p><span class="k kc kg">What we monitor</span><ul class="acts">${h.watch.map(x=>`<li>${x}</li>`).join('')}</ul></li>`).join('');
  $('l-fix').innerHTML = RULES.map(r=>`<li class="fixrow"><div class="fixhead"><span class="pill" data-s="${r.level}">${ALERT_WORD[r.level]}</span><b>${esc(r.title)}</b><span class="who">Tell ${tellWho(r)}</span></div>${protoHTML(r.id)}</li>`).join('');
  $('l-cabin').innerHTML = `<thead><tr><th>Reading</th><th>Unit</th><th class="ok">Normal</th><th class="wa">Warning</th><th class="ba">Critical</th></tr></thead><tbody>`+CABIN_REF.map(r=>`<tr><td>${r[0]}</td><td class="m">${r[1]}</td><td class="m ok">${r[2]}</td><td class="m wa">${r[3]}</td><td class="m ba">${r[4]}</td></tr>`).join('')+`</tbody>`;
  $('l-meta').innerHTML = `<thead><tr><th>Activity</th><th>O2 consumption</th><th>CO2 production</th></tr></thead><tbody>`+META_REF.map(r=>`<tr><td>${r[0]}</td><td class="m">${r[1]}</td><td class="m">${r[2]}</td></tr>`).join('')+`</tbody>`;
  $('l-envs').innerHTML = `<thead><tr><th>Place</th><th>Gravity</th><th>Radiation</th><th>Watch closely</th></tr></thead><tbody>`+
    Object.keys(ENVS).map(k=>{ const E = ENVS[k]; return `<tr><td>${E.name}</td><td>${E.gravity}</td><td>${E.radText}</td><td>${E.watch.map(watchLabel).join(', ')}</td></tr>`; }).join('')+`</tbody>`;
}

/* ---------- page 6: crew on the ground ---------- */
function renderCrew(){
  const list = $('c-list');
  const rows = CREW.map((a,i)=>({a:a,i:i,tr:triage(a)})).sort((p,q2)=>q2.tr.level-p.tr.level || p.i-q2.i);
  const need = rows.filter(x=>x.tr.level>=2);
  $('c-sum').innerHTML = `<div class="tile"><span class="k">Crew on board</span><b>${CREW.length}</b></div>`+
    `<div class="tile ${need.length?'alert':''}"><span class="k">Need attention</span><b>${need.length}</b></div>`+
    `<div class="tile"><span class="k">Signal delay</span><b>0.4 <small>s</small></b></div>`;
  if(!list.contains(document.activeElement)){
    const ACT = ['No action','Monitor','Tell crew','Call surgeon'], ACTS = ['ok','warn','warn','bad'];
    list.innerHTML = rows.map((x,n)=>{
      const a = x.a, tr = x.tr, t = TRI[tr.level];
      const tiles = ['hr','bp','glu','temp','spo2','sleep','ex','mood'].map(id=>`<div class="ct" data-s="${stat(a,id)}"><span class="l">${CARD_META[id].label}</span><span class="v">${cardValue(a,id)}<small>${id==='mood'?'/5':CARD_META[id].unit}</small></span></div>`).join('');
      const note = tr.reasons.length ? tr.reasons[0] : 'All readings are inside their normal ranges.';
      return `<li class="crow" data-s="${t.s}" data-l="${tr.level}"><div class="cwho"><span class="idx">0${n+1}</span><span class="avatar" aria-hidden="true">${a.id}</span>`+
        `<div class="id"><b>Astronaut ${a.id}${a===ME?' <em>(you)</em>':''}</b><span class="role">${a.role}</span><span class="lvl2">Level ${tr.level} &middot; ${t.label}</span></div></div>`+
        `<div class="cmain"><div class="ctiles">${tiles}</div>`+
        `<div class="cnote"><span class="note"><b>Note</b> &middot; ${esc(note)}</span>${pill(ACTS[tr.level],ACT[tr.level])}<button class="seg" type="button" data-open="${x.i}">View trends</button></div></div></li>`;
    }).join('');
  }
  $('c-queue').innerHTML = need.length
    ? need.map(x=>`<p class="grp">Astronaut ${x.a.id} · ${x.a.role} ${pill(TRI[x.tr.level].s,TRI[x.tr.level].label)}</p><ul class="reasons">${x.tr.reasons.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`).join('')
    : '<p class="empty">Nobody needs attention. The whole crew is inside normal ranges.</p>';
  const hist = history();
  $('c-history').innerHTML = hist.length
    ? hist.map(e=>`<li class="alert"><span class="when">${ago(e.ago)}</span><span class="pill" data-s="${e.rule.level}">${ALERT_WORD[e.rule.level]}</span><b>${esc(e.rule.title)}</b><span class="who">Astronaut ${e.a.id}</span></li>`).join('')
    : '<li><p class="empty">No warnings in the last 14 days.</p></li>';
}
function renderRules(){
  $('c-rules').innerHTML = RULES.map(alertRow).join('');
}

/* ---------- page 7: how it works ---------- */
const G_STEPS = [
  ['clip','Check in','Each morning the astronaut enters 8 readings from onboard devices and a mood rating. It takes about 2 minutes.'],
  ['gauge','Rate each reading','Every value is compared to a safe range and marked normal, warning or critical.'],
  ['scan','Work out the level','No flags means All clear. One warning flag means Take care. Two or more means Tell your crew. Many flags, or a danger rule, means Contact the flight surgeon.'],
  ['chart','Watch the trend','14-day charts show slow drift, like shrinking sleep, before it turns into a problem.'],
  ['radio','Alert the ground','The flight surgeon sees the whole crew, sorted by who needs help first.']
];
const TEAM = [
  ['Rehana Bano','Team Lead and building the app'],
  ['Vanshika Sharma','Researcher'],
  ['Purvi Garg','Data Person'],
  ['Tanisha Garg','Alerts Person'],
  ['Tanvi Sharma','Designer'],
  ['Sarita','Presenter']
];
function rangeDanger(k){
  const c = INDS[k], parts = [];
  const noLow = {rad:1,co2:1,ex:1}, noHigh = {spo2:1,sleep:1,mood:1,ex:1};
  if(!noLow[k]) parts.push('below ' + c.careful[0]);
  if(!noHigh[k]) parts.push('above ' + c.careful[1]);
  return parts.length ? parts.join(' or ') : 'Never red';
}
function rangeCareful(k){
  const c = INDS[k], p = [];
  if(c.careful[0] < c.normal[0]) p.push(c.careful[0] + ' to under ' + c.normal[0]);
  if(c.careful[1] > c.normal[1]) p.push('over ' + c.normal[1] + ' to ' + c.careful[1]);
  return p.length ? p.join(' or ') : 'None';
}
function renderGuide(){
  const rows = KEYS.filter(k=>CABIN_KEYS.indexOf(k)<0 || k==='rad' || k==='co2').map(k=>{
    const c = INDS[k];
    return `<tr><td>${c.label}</td><td class="m">${c.unit}</td><td class="m ok">${c.hint}</td><td class="m wa">${rangeCareful(k)}</td><td class="m ba">${rangeDanger(k)}</td></tr>`;
  }).join('');
  $('range-table').innerHTML = `<thead><tr><th>Reading</th><th>Unit</th><th class="ok">Normal</th><th class="wa">Warning</th><th class="ba">Critical</th></tr></thead><tbody>${rows}</tbody>`;
  $('g-steps').innerHTML = G_STEPS.map((s,i)=>`<li class="sc">${ico(s[0],'si')}<span class="sn">0${i+1}</span><h4>${s[1]}</h4><p>${s[2]}</p></li>`).join('');
  $('g-team').innerHTML = TEAM.map(t=>`<li><span><b>${t[0]}</b><em>${t[1]}</em></span></li>`).join('');
}

/* ---------- pages and events ---------- */
function renderPage(page){
  if(page==='today') renderToday();
  else if(page==='checkin'){ buildForm(); }
  else if(page==='body') renderBody();
  else if(page==='trends') renderTrends();
  else if(page==='crew') renderCrew();
  renderHeader();
}
function renderLive(){
  const p = VIEW.page;
  renderHeader();
  if(p==='today') renderTodayLive();
  else if(p==='body') renderBodyLive();
  else if(p==='crew') renderCrew();
}
function show(page){
  if(PAGES.indexOf(page)<0) page = 'today';
  VIEW.page = page;
  document.querySelectorAll('section[data-page]').forEach(s=>{ s.hidden = s.dataset.page!==page; });
  document.querySelectorAll('#nav a').forEach(a=>{
    if(a.dataset.go===page) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
  renderPage(page);
  window.scrollTo(0,0);
}
function go(page){
  try{ if(location.hash!=='#'+page) location.hash = page; }catch(e){}
  show(page);
}

document.addEventListener('click', e=>{
  const t = e.target;
  const g = t.closest('[data-go]');
  if(g){ e.preventDefault(); go(g.dataset.go); return; }
  const sc = t.closest('button[data-scn]');
  if(sc){
    load(ME, sc.dataset.scn);
    buildForm(); setForm(todayVals(ME));
    resultPlaceholder();
    trackAlerts(); renderToday(); renderHeader();
    return;
  }
  const en = t.closest('button[data-env]');
  if(en){ STATE.env = en.dataset.env; regenCabin(); renderToday(); renderHeader(); return; }
  const rs = t.closest('button[data-reset]');
  if(rs){ buildForm(); setForm(todayVals(ME)); return; }
  const tk = t.closest('button[data-task]');
  if(tk){
    const r = ROUTINE[Number(tk.dataset.task)];
    if(r.auto){ go('checkin'); return; }
    r.d = !r.d; renderRoutine(); return;
  }
  const rg = t.closest('[data-region]');
  if(rg){ VIEW.region = rg.dataset.region; renderBodyChips(); renderBodyFigure(); renderBodyDetail(); return; }
  const as = t.closest('button[data-astro]');
  if(as){ VIEW.astro = Number(as.dataset.astro); renderTrends(); return; }
  const pt = t.closest('[data-pt]');
  if(pt){ showPoint(pt); return; }
  const op = t.closest('button[data-open]');
  if(op){ VIEW.astro = Number(op.dataset.open); go('trends'); return; }
});
function showPoint(el){
  const id = el.dataset.pt, i = Number(el.dataset.i), a = CREW[VIEW.astro], m = CARD_META[id];
  const day = i===DAYS-1 ? 'Today' : (DAYS-1-i)===1 ? 'Yesterday' : (DAYS-1-i)+' days ago';
  const parts = m.keys.map(k=>{
    const v = a.H[k][i], s = statusOf(k,v), u = id==='mood' ? '/ 5 · '+MOODW[v] : INDS[k].unit;
    const nm = m.keys.length>1 ? (k==='sys'?'Top: ':'Bottom: ') : '';
    return `${nm}<b>${fmt(k,v)}</b> ${u} ${pill(s)}`;
  });
  $('ro-'+id).innerHTML = `<span class="rd">${day}</span> ${parts.join(' &nbsp; ')}`;
  const r = $('sr-'+id);
  r.setAttribute('cx', el.getAttribute('cx')); r.setAttribute('cy', el.getAttribute('cy')); r.style.display = '';
}
document.addEventListener('keydown', e=>{
  if((e.key==='Enter'||e.key===' ') && e.target.dataset && e.target.dataset.pt){ e.preventDefault(); showPoint(e.target); return; }
  if(e.key!=='Enter' && e.key!==' ') return;
  const g = e.target.closest && e.target.closest('g.region');
  if(g){ e.preventDefault(); g.dispatchEvent(new MouseEvent('click',{bubbles:true})); }
});
$('ci-form').addEventListener('submit', onSubmit);
$('ci-form').addEventListener('input', e=>{
  const k = e.target.dataset && e.target.dataset.k;
  if(k){ updatePill(k); e.target.removeAttribute('aria-invalid'); $('e-'+k).textContent = ''; }
  if(e.target.name==='mood') $('e-mood').textContent = '';
});
window.addEventListener('hashchange', ()=>{
  const p = location.hash.slice(1);
  if(PAGES.indexOf(p)>=0 && p!==VIEW.page) show(p);
});


/* ---------- ground link, onboard protocols, records ---------- */
const LINK = {on:true, log:[], msgs:[], watch:{}, syncing:0, lastSync:null};
const LS_KEY = 'chm-records-v1';
try{ const sv = JSON.parse(localStorage.getItem(LS_KEY)||'null'); if(sv){ LINK.log = sv.log||[]; LINK.msgs = sv.msgs||[]; } }catch(e){}
function persist(){ try{ localStorage.setItem(LS_KEY, JSON.stringify({log:LINK.log.slice(-200), msgs:LINK.msgs.slice(-50)})); }catch(e){} }
const hhmm = () => new Date().toTimeString().slice(0,5);
function logRec(type,text){ LINK.log.push({t:hhmm(), type:type, text:text, sent:LINK.on}); persist(); renderRecords(); }
function trackAlerts(){
  const now = {};
  triage(ME).rules.forEach(r=>{ now[r.id] = r; });
  Object.keys(now).forEach(id=>{
    const w = LINK.watch[id];
    if(!w || w.state==='resolved'){
      LINK.watch[id] = {id:id, title:now[id].title, level:now[id].level, since:hhmm(), checks:0, state:'active'};
      logRec('alert', (LINK.on?'Alert sent to flight surgeon: ':'Alert on device (ground offline): ') + now[id].title);
    }
  });
  Object.keys(LINK.watch).forEach(id=>{
    const w = LINK.watch[id];
    if(w.state!=='active') return;
    if(now[id]) w.checks++;
    else { w.state = 'resolved'; w.until = hhmm(); logRec('action','Back in range: ' + w.title); }
  });
}
function renderMonitor(){
  const ws = Object.keys(LINK.watch).map(k=>LINK.watch[k]).sort((p,q)=> (p.state==='active'?0:1)-(q.state==='active'?0:1));
  $('mon-eye').textContent = LINK.on ? 'Onboard monitoring (ground connected)' : 'Onboard guidance (ground offline)';
  $('t-monitor').innerHTML = ws.length
    ? `<ul class="watch">${ws.map(w=>`<li><span class="pill" data-s="${w.state==='active'?w.level:'ok'}">${w.state==='active'?'Still active':'Back in range'}</span><b>${esc(w.title)}</b><span class="muted sm">Since ${w.since} · checked ${w.checks} times${w.until?' · cleared '+w.until:''}</span></li>`).join('')}</ul>`
    : '<p class="empty">No problems found. The app keeps checking every 2 seconds.</p>';
}
function renderRecords(){
  const el = $('t-records'); if(!el) return;
  const waiting = LINK.log.filter(r=>!r.sent).length;
  const pl = $('rec-pill');
  if(LINK.syncing){ pl.dataset.s = 'warn'; pl.textContent = 'Syncing ' + LINK.syncing + ' records…'; }
  else if(waiting){ pl.dataset.s = 'warn'; pl.textContent = waiting + ' waiting to send'; }
  else { pl.dataset.s = 'ok'; pl.textContent = LINK.log.length ? 'All sent' + (LINK.lastSync?' · '+LINK.lastSync:'') : 'No records yet'; }
  el.innerHTML = LINK.log.length ? LINK.log.slice(-8).reverse().map(r=>`<li><span class="rt2">${r.t}</span><span class="rtxt">${esc(r.text)}</span><span class="pill sm" data-s="${r.sent?'ok':'warn'}">${r.sent?'Sent':'Waiting'}</span></li>`).join('') : '<li><p class="empty">Alerts, check-ins and messages will be saved here.</p></li>';
}
function renderMsgs(){
  $('t-msglist').innerHTML = LINK.msgs.length ? LINK.msgs.slice(-5).map(m=>`<li class="msg ${m.me?'me':'gs'}"><span class="mw">${m.me?'You':'Flight surgeon (simulated)'} · ${m.t}${m.me&&!m.sent?' · waiting to send':''}</span>${esc(m.text)}</li>`).join('') : '<li><p class="empty">No messages yet.</p></li>';
  $('msg-note').textContent = LINK.on ? 'Connected. The flight surgeon can reply.' : 'Ground offline. Your message is saved and sent when the link returns.';
}
function surgeonReply(){
  setTimeout(()=>{ LINK.msgs.push({me:false, t:hhmm(), text:'Message received. We are reviewing your latest report. Follow the onboard steps and check in again in 30 minutes.', sent:true}); persist(); renderMsgs(); }, 1600);
}
function renderLinkUI(){
  const b = $('link-btn'), bn = $('link-banner');
  b.setAttribute('aria-pressed', String(LINK.on));
  b.dataset.on = LINK.on ? '1' : '0';
  b.innerHTML = '<i class="ld"></i>Ground link: ' + (LINK.on ? 'Connected' : 'Offline');
  bn.dataset.on = LINK.on ? '1' : '0';
  bn.textContent = LINK.syncing ? 'Link restored. Syncing ' + LINK.syncing + ' saved records to the ground…'
    : LINK.on ? 'Connected to ground. Reports and alerts go to the flight surgeon, and onboard monitoring keeps running.'
    : 'Onboard mode: using stored medical protocols. Records are saved on this device and sent to the ground when the link returns.';
  renderMonitor(); renderMsgs(); renderRecords();
}
function toggleLink(){
  if(LINK.syncing) return;
  if(LINK.on){
    LINK.on = false;
    logRec('link','Ground link lost. Onboard mode on.');
  } else {
    LINK.on = true;
    const n = LINK.log.filter(r=>!r.sent).length + LINK.msgs.filter(m=>m.me&&!m.sent).length;
    LINK.log.push({t:hhmm(), type:'link', text:'Ground link restored.', sent:false});
    if(n){
      LINK.syncing = n + 1;
      renderLinkUI();
      setTimeout(()=>{
        LINK.log.forEach(r=>{ r.sent = true; });
        const pend = LINK.msgs.some(m=>m.me&&!m.sent);
        LINK.msgs.forEach(m=>{ m.sent = true; });
        LINK.lastSync = hhmm(); LINK.syncing = 0;
        LINK.log.push({t:hhmm(), type:'sync', text:'Synced ' + (n+1) + ' records with the ground medical team.', sent:true});
        persist(); renderLinkUI(); if(pend) surgeonReply();
      }, 1800);
    } else { LINK.log.forEach(r=>{ r.sent = true; }); }
    persist();
  }
  $('t-alerts').innerHTML = '';
  trackAlerts(); renderLive(); renderLinkUI();
}
$('link-btn').addEventListener('click', toggleLink);
$('clear-recs').addEventListener('click', ()=>{ LINK.log = []; LINK.msgs = []; LINK.watch = {}; LINK.lastSync = null; persist(); trackAlerts(); renderLinkUI(); });
$('msg-form').addEventListener('submit', e=>{
  e.preventDefault();
  const el = $('msg-text'), v = el.value.trim(); if(!v) return;
  LINK.msgs.push({me:true, t:hhmm(), text:v, sent:LINK.on});
  logRec('message', (LINK.on?'Message sent to flight surgeon: ':'Message saved (ground offline): ') + v.slice(0,60));
  el.value = '';
  renderMsgs();
  if(LINK.on) surgeonReply();
});

renderLearn(); renderRules(); renderGuide();
buildForm(); setForm(todayVals(ME)); resultPlaceholder();
let start = 'today';
try{ const p = location.hash.slice(1); if(PAGES.indexOf(p)>=0) start = p; }catch(e){}
show(start);
trackAlerts(); renderLinkUI();
setInterval(()=>{ tick(); trackAlerts(); renderLive(); if(VIEW.page==='today'){ renderMonitor(); renderRecords(); } }, 2000);
