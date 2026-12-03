
/* =====================================================================
   UPGRADE LAYER  ·  "Trust the data before trusting the alert."
   1 Personal baseline   2 Sensor reliability   3 Combined analysis
   4 Explainable alerts  5 Crew readiness       6 Space-specific indicators
   7 New scenarios       8 Before / after comparison and self-checks
   Loaded after the main app. It reuses the existing rules, protocols,
   offline mode and records, and only adds what was missing.
   ===================================================================== */
(function(){
const NOW = () => Date.now();
const TRIAGE_OLD = triage;                 // the original logic, kept for the before / after comparison
const _gen = gen, _load = load, _setForm = setForm, _renderCrew = renderCrew,
      _renderPage = renderPage, _renderTodayLive = renderTodayLive, _trackAlerts = trackAlerts;

/* ---------- reference tables ---------- */
const PLAUS = {hr:[25,230],sys:[60,250],dia:[30,150],glu:[20,600],temp:[32,43],spo2:[60,100],sleep:[0,16],ex:[0,600],
  rad:[0,50],co2:[0,30],o2:[50,500],ctemp:[-30,60],hum:[0,100],kpa:[20,130]};
const SENS = [
  {id:'hr',   name:'Heart rate sensor',        keys:['hr'],        max:30},
  {id:'bp',   name:'Blood pressure monitor',   keys:['sys','dia'], max:1440},
  {id:'glu',  name:'Glucose meter',            keys:['glu'],       max:1440},
  {id:'temp', name:'Temperature sensor',       keys:['temp'],      max:60},
  {id:'spo2', name:'SpO2 sensor',              keys:['spo2'],      max:30},
  {id:'sleep',name:'Sleep tracker',            keys:['sleep'],     max:1440},
  {id:'ex',   name:'Activity tracker',         keys:['ex'],        max:1440},
  {id:'rad',  name:'Radiation monitor',        keys:['rad'],       max:15},
  {id:'co2',  name:'Cabin CO2 sensor',         keys:['co2'],       max:5},
  {id:'o2',   name:'Cabin oxygen sensor',      keys:['o2'],        max:5},
  {id:'ctemp',name:'Cabin temperature sensor', keys:['ctemp'],     max:5},
  {id:'hum',  name:'Cabin humidity sensor',    keys:['hum'],       max:5},
  {id:'kpa',  name:'Cabin pressure sensor',    keys:['kpa'],       max:5}
];
const MAXAGE = {}; SENS.forEach(s=>s.keys.forEach(k=>{ MAXAGE[k]=s.max; }));
const SRANK = {live:0, stale:1, invalid:2, missing:3};
const SWORD = {live:'Live', stale:'Not updating', invalid:'Invalid value', missing:'No signal'};
const BODYK = ['hr','sys','dia','glu','temp','spo2','sleep','ex','mood'];
const BFLOOR = {hr:3,sys:4,dia:3,glu:5,temp:.2,spo2:1,sleep:.6,ex:20,mood:.7,rad:.05,co2:.2,o2:2,ctemp:.6,hum:3,kpa:.3};
const CONCERN = {hr:'both',sys:'both',dia:'both',glu:'both',temp:'both',spo2:'down',sleep:'down',ex:'down',mood:'down',
  rad:'up',co2:'up',o2:'both',ctemp:'both',hum:'both',kpa:'both'};
const RULE_KEYS = {o2low:['spo2'],o2trend:['spo2'],bphigh:['sys','dia'],bplow:['sys','dia'],glulow:['glu'],gluhigh:['glu'],fever:['temp'],
  hrdanger:['hr'],hrtrend:['hr'],sleeptrend:['sleep'],moodlow:['mood'],moodtrend:['mood'],extrend:['ex'],co2warn:['co2'],co2bad:['co2'],
  o2warn:['o2'],o2bad:['o2'],ctempwarn:['ctemp'],humwarn:['hum'],kpabad:['kpa'],radbad:['rad'],multi:[]};
const SELFQ = [
  ['motion','Motion sickness','Dizziness, nausea or poor balance'],
  ['vision','Vision changes','Blurry or changing eyesight'],
  ['stress','Stress','Feeling tense or overwhelmed'],
  ['fatigue','Tiredness','Heavy tiredness during the day']
];
const SELFW = ['None','Mild','Noticeable','Strong'];

WORD.none = 'Unverified'; COLOR.none = 'var(--muted)'; WORSE.none = 0;
TRI[1].text = 'Something needs a look: a reading is a little off, or a sensor is not reliable. See the reasons below.';

/* ---------- sensors and data quality ---------- */
function ensure(a){
  if(!a.S) a.S = {};
  if(!a.SELF) a.SELF = {motion:0, vision:0, stress:0, fatigue:0};
  KEYS.forEach(k=>{ if(!a.S[k]) a.S[k] = {last:NOW()}; });
}
function ageText(m){ return m<1 ? 'just now' : m<90 ? Math.round(m)+' min ago' : Math.round(m/60)+' h ago'; }
function quality(a,k){
  if(k==='mood') return {state:'live', age:0};
  ensure(a);
  const s = a.S[k], v = a.H[k][DAYS-1], age = (NOW()-s.last)/60000;
  if(s.missing || v===null || v===undefined || Number.isNaN(v)) return {state:'missing', age, why:'No signal from the sensor.'};
  const p = PLAUS[k];
  if(!isFinite(v) || v<p[0] || v>p[1]) return {state:'invalid', age, why:'The value '+v+' is not possible for this sensor.'};
  if(age>MAXAGE[k]) return {state:'stale', age, why:'Last update '+ageText(age)+'. The value may be old.'};
  return {state:'live', age};
}
const reliable = (a,k) => quality(a,k).state==='live';
function devQuality(a,dev){
  let worstQ = {state:'live', age:0};
  dev.keys.forEach(k=>{ const q2 = quality(a,k); if(SRANK[q2.state]>SRANK[worstQ.state] || (q2.state===worstQ.state && q2.age>worstQ.age)) worstQ = q2; });
  return worstQ;
}
function dqList(a){
  ensure(a);
  return SENS.map(dev=>({dev, q:devQuality(a,dev)})).filter(x=>x.q.state!=='live')
    .map(x=>({id:'dq_'+x.dev.id, dev:x.dev, state:x.q.state, why:x.q.why, age:x.q.age}));
}

/* ---------- personal baseline ---------- */
function baselineOf(a,k){
  const v = [];
  for(let i=0;i<7;i++){ if(BODYK.indexOf(k)<0 || a.H.logged[i]) v.push(a.H[k][i]); }
  if(v.length<5) return {forming:true, n:v.length};
  const mean = v.reduce((x,y)=>x+y,0)/v.length;
  const sd = Math.sqrt(v.reduce((x,y)=>x+(y-mean)*(y-mean),0)/v.length);
  return {mean, sd, n:v.length, lo:Math.min.apply(null,v), hi:Math.max.apply(null,v)};
}
function shiftOf(a,k){
  const b = baselineOf(a,k); if(b.forming) return null;
  const cur = a.H[k][DAYS-1], prev = a.H[k][DAYS-2];
  const thr = Math.max(2.5*b.sd, 1.6*BFLOOR[k]), d = cur-b.mean;
  let flag = Math.abs(d)>=thr;
  const dir = d>0 ? 'up' : 'down';
  if(flag && BODYK.indexOf(k)>=0){ const pd = prev-b.mean; flag = Math.abs(pd)>=0.6*thr && (pd>0)===(d>0); }
  if(flag && CONCERN[k]!=='both' && CONCERN[k]!==dir) flag = false;
  return {k, b, cur, prev, d, thr, dir, flag};
}
const flagged = (a,k) => { if(!reliable(a,k)) return null; const s = shiftOf(a,k); return s && s.flag ? s : null; };
function valTxt(k,v){ const u = k==='mood' ? '/ 5' : INDS[k].unit; return fmt(k,v)+' '+u; }
function dirWord(s){ return s.dir==='up' ? 'above' : 'below'; }

/* ---------- protocols for the new alerts (pre-approved wording, to be reviewed by medical experts) ---------- */
const GEN_PROTO = {
  c:'A steady change from this astronaut\'s own normal can come from stress, poor sleep, workload, dehydration, cabin air changes, an illness starting, or a faulty sensor.',
  n:['Sit down and rest for 5 minutes, then measure again with the same device.','Drink water and think about your last meal, sleep and workload.','Open the Body and Trends pages and look at the other readings and the cabin readings.','Tell your crew if the reading is still changed after the recheck.'],
  r:'Recheck in 30 minutes and again at the next check-in. Compare with your own baseline, not only the normal range.',
  e:'The reading moves into the Warning or Critical range, you feel unwell (chest pain, trouble breathing, confusion, fainting), or the change grows over the next 2 days. Contact the flight surgeon.',
  a:'Do not ignore the change just because it is still inside the normal range. Do not take any medicine without flight surgeon approval.',
  s:'In space, fluid shifts, noise, a heavy workload and cabin air can all move a reading. Check the cabin readings too.'
};
BODYK.forEach(k=>{ PROTO['base_'+k] = GEN_PROTO; });
PROTO.combo_strain = {
  c:'Several readings moved away from this astronaut\'s own normal at the same time. Common reasons are heavy workload, short sleep, stuffy cabin air, or the start of an illness. This is a pattern flag, not a diagnosis.',
  n:['Check the cabin air first: CO2, oxygen and temperature on the Today page.','Rest for 10 minutes, drink water and breathe slowly.','Measure heart rate and oxygen again with the same devices.','Tell your crew and reduce hard physical work until the recheck.','Send the list of changed readings to the flight surgeon.'],
  r:'Recheck everything in 30 minutes, then again at the next check-in.',
  e:'Any reading moves to Warning or Critical, you feel short of breath, dizzy, confused or have chest pain, or the pattern is still there tomorrow. Contact the flight surgeon.',
  a:'Do not treat the readings one by one and ignore the pattern. Do not take any medicine without flight surgeon approval.',
  s:'A slowly rising cabin CO2 can make heart rate, sleep and focus drift together. Check that CO2 removal is running.'
};
PROTO.combo_fatigue = {
  c:'Less sleep, less exercise and lower mood together often mean the crew member is running down from workload, isolation or a broken routine. This is a readiness signal, not a diagnosis.',
  n:['Protect a full sleep period tonight: dim lights, quiet area, eye mask, no screens before bed.','Book the exercise block in the daily plan and do at least a short session.','Talk with a crewmate or call family.','Ask the commander to lighten tomorrow\'s workload if possible.'],
  r:'Check sleep, exercise and mood again at tomorrow\'s check-in.',
  e:'The pattern continues for 3 more days, mood stays very low, or you cannot sleep at all. Contact the flight surgeon or behavioral health support.',
  a:'Do not use caffeine late in the day or sleeping medicine without flight surgeon approval.',
  s:'Short sleep and missed exercise speed up bone, muscle and mood problems in space.'
};
PROTO.self_motion = {
  c:'Space motion sickness is common in the first days in microgravity and after changes in gravity. It is caused by the balance system adjusting.',
  n:['Keep your head still and avoid sudden head movements.','Fix your eyes on a stable reference, such as a panel or wall.','Move to a spot with fresh airflow and sip water slowly.','Rest and tell your crew so they can cover heavy tasks.'],
  r:'Check how you feel again in 30 minutes and at the next check-in.',
  e:'You cannot keep fluids down, you vomit repeatedly, or symptoms are strong after the first days. Contact the flight surgeon.',
  a:'Avoid quick spinning or tumbling moves and heavy meals. Do not take anti-nausea medicine unless the flight surgeon approves.',
  t:'The flight surgeon may approve an anti-nausea plan if symptoms continue.',
  s:'Symptoms often settle after a few days as the body adapts.'
};
PROTO.self_vision = {
  c:'Changes in eyesight can happen on long space missions because fluids shift toward the head. Any new or worsening change should be reported.',
  n:['Write down what changed: near or far vision, one eye or both, and when it started.','Do a simple near-reading check with the same text each day.','Tell the flight surgeon today and send your notes.','Avoid straining your eyes and rest them from screens.'],
  r:'Repeat the same near-reading check each day and report any change.',
  e:'Sudden vision loss, flashing lights, a dark curtain in your sight or eye pain. Contact the flight surgeon immediately.',
  a:'Do not rub your eyes or put in any drops without flight surgeon approval.',
  s:'NASA tracks eyesight closely on long missions, so even small changes are worth reporting.'
};
PROTO.self_stress = {
  c:'Stress in space can come from workload, isolation, confinement, little sleep and distance from family.',
  n:['Take 5 minutes of slow breathing: in for 4 seconds, out for 6 seconds.','Talk with a crewmate or call family.','Keep your meals, sleep and exercise on schedule.','Write down what is causing the stress and share it at the next crew meeting.'],
  r:'Check how you feel again at the end of the day and at tomorrow\'s check-in.',
  e:'Stress stays strong for 3 days, you cannot sleep, or you feel hopeless or have thoughts of harming yourself. Contact the flight surgeon or behavioral health support today.',
  a:'Do not isolate yourself or skip meals and sleep.',
  s:'Behavioral health support is a normal part of long missions. Asking early helps.'
};
PROTO.self_fatigue = {
  c:'Heavy tiredness during the day can come from short or broken sleep, workload, low activity, cabin air or low mood.',
  n:['Check last night\'s sleep and the cabin CO2 and temperature.','Take a short walk or light exercise, then drink water.','Avoid hard or risky tasks until you feel alert.','Plan an early, full sleep period tonight.'],
  r:'Check again after rest and at the next check-in.',
  e:'You nearly fall asleep during work, feel confused, or the tiredness lasts more than 3 days. Contact the flight surgeon.',
  a:'Do not use caffeine late in the day or sleeping medicine without flight surgeon approval.',
  s:'Fatigue raises the risk of mistakes during EVA and repair work, so tell the commander.'
};

/* ---------- combined analysis and insight alerts ---------- */
function mkInsight(id,level,notify,title,advice,reason,support,next){
  return {id, level, notify, title, advice, kind:'insight', test:()=>true, explain:{reason, support, next}};
}
function rowOf(a,k,note){
  const b = baselineOf(a,k), cur = a.H[k][DAYS-1], st = reliable(a,k) ? statusOf(k,cur) : 'none';
  return {label:INDS[k].label, prev:(!b.forming ? valTxt(k,b.mean)+' (baseline)' : valTxt(k,a.H[k][DAYS-2])+' (yesterday)'),
    cur:valTxt(k,cur), st, range:INDS[k].hint, note:note||''};
}
function insights(a){
  const out = [], sh = {};
  KEYS.forEach(k=>{ sh[k] = flagged(a,k); });
  const stOK = k => reliable(a,k) && statusOf(k,a.H[k][DAYS-1])==='ok';
  const stBad = k => reliable(a,k) && statusOf(k,a.H[k][DAYS-1])!=='ok';
  /* drivers */
  const D = {
    hr:   sh.hr && sh.hr.dir==='up',
    sleep:!!sh.sleep || (reliable(a,'sleep') && statusOf('sleep',a.H.sleep[DAYS-1])!=='ok'),
    spo2: !!sh.spo2,
    co2:  !!sh.co2 || stBad('co2'),
    ex:   !!sh.ex || (reliable(a,'ex') && a.H.ex[DAYS-1]<90),
    mood: !!sh.mood || a.H.mood[DAYS-1]<=2
  };
  const inCombo = {};
  const strain = ['hr','sleep','spo2','co2'].filter(k=>D[k]);
  if(strain.length>=3){
    strain.forEach(k=>{ inCombo[k]=1; });
    out.push(mkInsight('combo_strain','warn',2,'Several readings are changing together',
      'Treat this as one pattern. Check the cabin air, rest, and tell your crew. This is not a diagnosis.',
      strain.length+' readings moved away from this astronaut\'s own normal at the same time. Each change alone may look small, but together they are unusual.',
      strain.map(k=>rowOf(a,k)),
      'Check cabin air, rest, and tell your crew. Follow the approved steps below and send the list of changes to the flight surgeon.'));
  }
  const fat = ['sleep','ex','mood','hr'].filter(k=>D[k]);
  if(fat.length>=3 && D.sleep){
    fat.forEach(k=>{ inCombo[k]=1; });
    out.push(mkInsight('combo_fatigue','warn',2,'Sleep and fatigue pattern',
      'Protect sleep and exercise, and tell your crew. This is a readiness signal, not a diagnosis.',
      'Sleep, activity and mood are all trending the wrong way together, which often means the crew member is running down.',
      fat.map(k=>rowOf(a,k)),
      'Protect a full sleep period tonight, do a short exercise session, talk with a crewmate and tell the commander.'));
  }
  /* single readings that moved from their own normal while still inside the fixed range */
  BODYK.forEach(k=>{
    if(inCombo[k] || !sh[k] || !stOK(k)) return;
    const s = sh[k], lab = INDS[k].label;
    out.push(mkInsight('base_'+k,'warn',1,lab+' is '+dirWord(s)+' your personal baseline',
      'Still inside the normal range, but different from your own usual. Recheck and keep watching.',
      lab+' is '+valTxt(k,Math.abs(s.d))+' '+dirWord(s)+' this astronaut\'s own baseline, and it was already changed yesterday. A fixed range alone would say "normal".',
      [rowOf(a,k,'Change '+(s.d>0?'+':'-')+fmt(k,Math.abs(s.d)))],
      'Rest, recheck with the same device in 30 minutes, and review the trend. Tell your crew if it stays changed.'));
  });
  /* self-check items */
  const S = a.SELF || {};
  if(S.motion>=2) out.push(mkInsight('self_motion', S.motion>=3?'bad':'warn', S.motion>=3?3:2,'Motion sickness symptoms reported',
    'Keep your head still, use fresh airflow and tell your crew.', 'You reported '+SELFW[S.motion].toLowerCase()+' dizziness, nausea or balance problems in the check-in.',
    [{label:'Motion sickness (self-check)', prev:'None (usual)', cur:SELFW[S.motion], st:S.motion>=3?'bad':'warn', range:'None'}],
    'Limit head movement, get fresh airflow, sip water, and tell your crew.'));
  if(S.vision>=1) out.push(mkInsight('self_vision','warn',S.vision>=2?3:2,'Vision change reported',
    'Write down what changed and report it to the flight surgeon.', 'You reported '+SELFW[S.vision].toLowerCase()+' blurry or changing eyesight in the check-in.',
    [{label:'Vision changes (self-check)', prev:'None (usual)', cur:SELFW[S.vision], st:'warn', range:'None'}],
    'Note near or far, one eye or both, and when it started. Send the notes to the flight surgeon.'));
  if(S.stress>=2) out.push(mkInsight('self_stress','warn',2,'High stress reported',
    'Slow breathing, talk with a crewmate and keep your routine.', 'You reported '+SELFW[S.stress].toLowerCase()+' stress in the check-in.',
    [{label:'Stress (self-check)', prev:'None (usual)', cur:SELFW[S.stress], st:'warn', range:'None or mild'}],
    'Take 5 minutes of slow breathing, talk with a crewmate and keep sleep and meals on schedule.'));
  if(S.fatigue>=2 && !out.some(r=>r.id==='combo_fatigue')) out.push(mkInsight('self_fatigue','warn',2,'Heavy tiredness reported',
    'Check sleep and cabin air, take it easy and tell your crew.', 'You reported '+SELFW[S.fatigue].toLowerCase()+' tiredness in the check-in.',
    [{label:'Tiredness (self-check)', prev:'None (usual)', cur:SELFW[S.fatigue], st:'warn', range:'None or mild'}],
    'Check last night\'s sleep, avoid risky tasks until alert, and plan an early night.'));
  return out;
}

/* ---------- triage with data validation (replaces the original) ---------- */
window.triage = function(a){
  ensure(a);
  const h = a.H;
  const okc = id => CARD_META[id].keys.every(k=>reliable(a,k));
  const warn = CARD_ALL.filter(id=>okc(id) && statH(h,id)==='warn');
  const rules = [], suppressed = [];
  RULES.forEach(r=>{
    if(r.id==='multi' || !r.test(h)) return;
    const ks = RULE_KEYS[r.id] || [];
    if(ks.every(k=>reliable(a,k))) rules.push(r); else suppressed.push(r);
  });
  if(CARD_ALL.filter(id=>okc(id) && statH(h,id)!=='ok').length>=2) rules.push(RULES.find(r=>r.id==='multi'));
  insights(a).forEach(r=>rules.push(r));
  rules.sort((x,y)=>y.notify-x.notify || levelRank(x.level)-levelRank(y.level));
  let level = warn.length>=5 ? 3 : warn.length>=2 ? 2 : warn.length===1 ? 1 : 0;
  rules.forEach(r=>{ level = Math.max(level, r.notify); });
  const dq = dqList(a);
  const reasons = rules.map(r=>r.title);
  if(warn.length && !rules.some(r=>r.id==='multi')){
    reasons.push((warn.length===1 ? 'Slightly outside the normal range: ' : 'Outside the normal range: ') + warn.map(id=>CARD_META[id].label.toLowerCase()).join(', '));
  }
  if(dq.length){
    reasons.push('Data quality: '+dq.length+' sensor'+(dq.length>1?'s are':' is')+' not reliable ('+dq.map(d=>d.dev.name).join(', ')+'). Alerts based on '+(dq.length>1?'them are':'it is')+' paused.');
    if(level===0) level = 1;
  }
  return {level, reasons, rules, warn, dq, suppressed};
};

/* ---------- explainable alerts ---------- */
function explainFor(a,r){
  if(r.explain) return r.explain;
  const ks = RULE_KEYS[r.id];
  if(ks===undefined || !r.test(a.H)) return null;
  if(r.id==='multi'){
    const rows = CARD_ALL.filter(id=>CARD_META[id].keys.every(k=>reliable(a,k)) && statH(a.H,id)!=='ok').map(id=>rowOf(a,CARD_META[id].keys[0]));
    return {reason:'More than one reading is outside its normal range at the same time.', support:rows, next:r.advice};
  }
  const rows = ks.map(k=>rowOf(a,k));
  const cur = rows.map(x=>x.label.toLowerCase()+' '+x.cur).join(', ');
  return {reason:r.title+'. Latest: '+cur+' (normal '+rows.map(x=>x.range).join(' / ')+').', support:rows,
    next:r.advice+(PROTO[r.id]?' Full steps are in "What to do" below.':'')};
}
function whyHTML(ex,r){
  if(!ex) return '';
  return `<div class="why"><div class="wr"><span class="k">Status</span><span><span class="pill" data-s="${r.level}">${ALERT_WORD[r.level]}</span></span></div>`+
    `<div class="wr"><span class="k">Reason</span><span>${esc(ex.reason)}</span></div>`+
    `<div class="wr"><span class="k">Previous vs current</span><ul class="ws">${ex.support.map(s=>
      `<li><b>${esc(s.label)}</b>: ${esc(s.prev)} &rarr; <b>${esc(s.cur)}</b> ${pill(s.st)}${s.note?` <em>${esc(s.note)}</em>`:''}</li>`).join('')}</ul></div>`+
    `<div class="wr"><span class="k">Next step</span><span>${esc(ex.next)}</span></div></div>`;
}
window.alertRow = function(r){
  const ex = explainFor(ME,r);
  const who = !LINK.on ? 'Ground offline: act now' : r.notify>=2 ? 'Tell '+tellWho(r) : 'Keep watching';
  return `<li class="alert"><span class="pill" data-s="${r.level}">${ALERT_WORD[r.level]}</span><b>${esc(r.title)}</b>`+
    `<span class="who">${who}</span><span class="adv">${esc(r.advice)}</span>${whyHTML(ex,r)}${stepsHTML(r)}</li>`;
};
window.todoHTML = function(a){
  const items = CARD_ALL.filter(id=>stat(a,id)==='warn' || stat(a,id)==='bad');
  if(!items.length) return '<p class="empty" style="margin-top:14px">Nothing to fix today. Keep exercising, sleeping and eating well.</p>';
  return `<h3 style="margin-top:16px">What to do</h3><ul class="todo">`+items.map(id=>{
    const g = GUIDE[id], s = stat(a,id);
    return `<li><b>${CARD_META[id].label}</b> ${pill(s)}<ul class="acts" style="margin-top:8px">${g.acts.map(x=>`<li>${x}</li>`).join('')}</ul>`+
      `<p class="call ${s==='bad'?'bad':''}">${g.call}</p></li>`;
  }).join('')+`</ul>`;
};

/* readings from unreliable sensors are shown as Unverified, never as Normal or Critical */
window.stat = function(a,id){
  ensure(a);
  if(!CARD_META[id].keys.every(k=>reliable(a,k))) return 'none';
  return statH(a.H,id);
};

/* ---------- crew readiness ---------- */
const RDY = {ready:'Ready', attention:'Needs Attention', assess:'Further Assessment Required'};
function readiness(a){
  ensure(a);
  const tr = triage(a), last = (k,n) => { const v = a.H[k].slice(-n); return v.reduce((x,y)=>x+y,0)/v.length; };
  const F = [];
  const add = (name,state,text) => F.push({name,state,text});
  if(reliable(a,'sleep')){ const s = last('sleep',3); add('Sleep patterns', s>=7?'ok':s>=6?'watch':'concern', 'Average of the last 3 nights: '+s.toFixed(1)+' hrs'); }
  else add('Sleep patterns','unk','Sleep tracker not reliable');
  if(reliable(a,'ex')){ const e = last('ex',3); add('Physical activity', e>=120?'ok':e>=90?'watch':'concern', 'Average of the last 3 days: '+Math.round(e)+' min'); }
  else add('Physical activity','unk','Activity tracker not reliable');
  const sleepD = !!flagged(a,'sleep') || (reliable(a,'sleep') && a.H.sleep[DAYS-1]<7), hrD = !!flagged(a,'hr') && shiftOf(a,'hr').dir==='up';
  const exD = reliable(a,'ex') && a.H.ex[DAYS-1]<90, fs = a.SELF.fatigue||0;
  const fstate = (fs>=3 || (sleepD && (hrD||exD) && a.H.sleep[DAYS-1]<6)) ? 'concern' : (fs>=2 || sleepD) ? 'watch' : 'ok';
  add('Fatigue trends', fstate, fstate==='ok' ? 'No fatigue signs in sleep, heart rate or activity' : 'Sleep, activity or tiredness is trending down');
  const flags = BODYK.filter(k=>flagged(a,k)).length;
  const pstate = (tr.level>=3 || flags>=2) ? 'concern' : (tr.level>=1 || flags>=1) ? 'watch' : 'ok';
  add('Recent health patterns', pstate, tr.level===0&&!flags ? 'Inside normal ranges and close to the personal baseline' : 'Alert level '+tr.level+' of 3, '+flags+' reading'+(flags===1?'':'s')+' away from baseline');
  const smax = Math.max(a.SELF.motion||0,a.SELF.vision||0,a.SELF.stress||0,a.SELF.fatigue||0), mood = a.H.mood[DAYS-1];
  const wstate = (mood<=1 || smax>=3) ? 'concern' : (mood<=2 || smax>=2) ? 'watch' : 'ok';
  add('Self-reported well-being', wstate, 'Mood '+mood+' of 5'+(smax? ', strongest self-check: '+SELFW[smax].toLowerCase() : ', self-checks all clear'));
  const dq = dqList(a);
  const dstate = dq.length>=3 ? 'concern' : dq.length ? 'watch' : 'ok';
  add('Data confidence', dstate, dq.length ? dq.length+' sensor'+(dq.length>1?'s':'')+' not reliable' : 'All sensors reporting');
  const conc = F.filter(f=>f.state==='concern').length, wat = F.filter(f=>f.state==='watch').length;
  let key = 'ready';
  if(conc>=2 || tr.level>=3 || dq.length>=3) key = 'assess'; else if(conc>=1 || wat>=1) key = 'attention';
  return {key, status:RDY[key], factors:F, tr};
}
const FST = {ok:['ok','Good'], watch:['warn','Watch'], concern:['bad','Concern'], unk:['none','Unverified']};

/* ---------- scenarios ---------- */
const SCN = {
  sensorfail:{title:'Sensor failure', desc:'Heart rate sensor reads 0, SpO2 sensor is frozen, cabin CO2 sensor is silent', base:'healthy',
    data(o){ o.hr[DAYS-1] = 0; o.spo2[DAYS-2] = 88; o.spo2[DAYS-1] = 88; },
    setup(a){ a.S.hr = {last:NOW()}; a.S.spo2 = {last:NOW()-6*3600e3, frozen:true}; a.S.co2 = {last:NOW()-40*60e3, missing:true, frozen:true}; }},
  unusual:{title:'Unusual health pattern', desc:'Heart rate creeps up but stays inside the normal range', base:'healthy',
    data(o,off){ const r = rng(77+off*101); for(let i=7;i<DAYS;i++){ o.hr[i] = q('hr', 72+(i-6)*3.2+(r()-0.5)*2); } }},
  combined:{title:'Combined health changes', desc:'Heart rate, sleep, oxygen and cabin CO2 all drift together', base:'healthy',
    data(o,off){ const r = rng(91+off*101); for(let i=0;i<DAYS;i++){ const t = Math.min(1,Math.max(0,(i-6)/7)); const n = a2 => (r()-0.5)*2*a2;
      o.hr[i] = q('hr',72+n(2)+t*16); o.sleep[i] = q('sleep',7.5+n(.2)-t*1.3); o.spo2[i] = q('spo2',Math.min(100,97+n(.3)-t*2)); o.co2[i] = q('co2',ENVS[STATE.env].co2+n(.08)+t*.4); } },
    self:{fatigue:1}},
  commloss:{title:'Communication loss', desc:'The ground link drops during a stressed week', base:'stressed', self:{stress:2,fatigue:2}},
  sleepfat:{title:'Sleep and fatigue changes', desc:'Short sleep, less exercise and falling mood', base:'healthy',
    data(o,off){ const r = rng(55+off*101); for(let i=0;i<DAYS;i++){ const t = Math.min(1,Math.max(0,(i-6)/7)); const n = a2 => (r()-0.5)*2*a2;
      o.sleep[i] = q('sleep',7.5+n(.2)-t*2.9); o.ex[i] = Math.max(0,Math.round(135+n(6)-t*75)); o.mood[i] = clamp(Math.round(4.3+n(.3)-t*2.2),1,5); o.hr[i] = q('hr',72+n(2)+t*7); } },
    self:{fatigue:3,stress:1}}
};
window.gen = function(name,off,envId){
  const d = SCN[name]; if(!d) return _gen(name,off,envId);
  const o = _gen(d.base,off,envId);
  if(d.data) d.data(o,off);
  return o;
};
const SELF_DEFAULT = {healthy:{}, stressed:{stress:2,fatigue:2}, emergency:{motion:1,stress:3,fatigue:3}};
function applySetup(a,name){
  a.S = null; a.SELF = null; ensure(a);
  const d = SCN[name], base = d ? d.base : name;
  Object.assign(a.SELF, SELF_DEFAULT[base]||{}, d&&d.self||{});
  if(d && d.setup) d.setup(a);
}
window.load = function(a,name){ _load(a,name); applySetup(a,name); };
window.tick = function(){
  CREW.forEach(a=>{
    ensure(a);
    const jit = {rad:.04, co2:.16, o2:1, ctemp:.2, hum:1.5, kpa:.1};
    CABIN_KEYS.forEach(k=>{ const s = a.S[k]; if(s.frozen || s.missing) return; a.H[k][DAYS-1] = q(k,Math.max(0,a.base[k]+(Math.random()-0.5)*jit[k])); s.last = NOW(); });
    KEYS.forEach(k=>{ if(CABIN_KEYS.indexOf(k)>=0) return; const s = a.S[k]; if(!s.frozen && !s.missing) s.last = NOW(); });
  });
};
window.history = function(){
  const out = [];
  CREW.forEach(a=>{
    ensure(a);
    const pass = (r,i) => r.test(upto(a,i)) && (i<DAYS-1 || (RULE_KEYS[r.id]||[]).every(k=>reliable(a,k)));
    let prev = new Set(RULES.filter(r=>pass(r,0)).map(r=>r.id));
    for(let i=1;i<DAYS;i++){
      const cur = RULES.filter(r=>pass(r,i));
      cur.forEach(r=>{ if(!prev.has(r.id)) out.push({ago:DAYS-1-i,a:a,rule:r}); });
      prev = new Set(cur.map(r=>r.id));
    }
  });
  out.sort((x,y)=>x.ago-y.ago || y.rule.notify-x.rule.notify || x.a.id.localeCompare(y.a.id));
  return out;
};

/* data-quality warnings are written to the records once, like alerts */
const DQSEEN = {};
window.trackAlerts = function(){
  _trackAlerts();
  const now = {}; dqList(ME).forEach(d=>{ now[d.id+':'+d.state] = d; });
  Object.keys(now).forEach(id=>{ if(!DQSEEN[id]){ DQSEEN[id] = 1; logRec('quality', 'Data quality: '+now[id].dev.name+' - '+SWORD[now[id].state].toLowerCase()+'. Alerts from it are paused.'); } });
  Object.keys(DQSEEN).forEach(id=>{ if(!now[id]){ delete DQSEEN[id]; logRec('action','Sensor back to normal: '+id.split(':')[0].replace('dq_','')); } });
};

/* ---------- panels on the Today page ---------- */
function setHTML(el,html){ if(el && el.__h!==html){ el.innerHTML = html; el.__h = html; } }
function mkPanel(id,beforeEl){
  const p = document.createElement('div'); p.className = 'panel'; p.id = id;
  beforeEl.parentNode.insertBefore(p,beforeEl); return p;
}
function readyHTML(a){
  const R = readiness(a);
  return `<div class="ph-row"><div><div class="eyebrow">Crew readiness</div><h3 class="ph">Is Astronaut ${a.id} ready for duty?</h3></div>`+
    `<span class="rdy" data-r="${R.key}">${R.status}</span></div>`+
    `<ul class="rfs">${R.factors.map(f=>`<li><span class="rn">${f.name}</span><span class="rt">${esc(f.text)}</span>${pill(FST[f.state][0],FST[f.state][1])}</li>`).join('')}</ul>`+
    `<p class="muted sm">A readiness indicator only. It is not a medical diagnosis. Final decisions belong to the flight surgeon.</p>`;
}
function sensorsHTML(a){
  const dq = dqList(a);
  const chips = SENS.map(dev=>{ const q2 = devQuality(a,dev); const st = q2.state==='live'?'ok':q2.state==='stale'?'warn':'bad';
    return `<li class="sens" data-q="${q2.state}"><span class="sdn">${dev.name}</span><span class="pill sm" data-s="${st}">${SWORD[q2.state]}</span><span class="sda">${q2.state==='missing'?'No signal for '+ageText(q2.age).replace(' ago',''):'Updated '+ageText(q2.age)}</span></li>`; }).join('');
  const sup = triage(a).suppressed;
  return `<div class="ph-row"><div><div class="eyebrow">Trust the data before trusting the alert</div><h3 class="ph">Sensor and data quality</h3></div>`+
    `<span class="pill" data-s="${dq.length?'warn':'ok'}">${dq.length? dq.length+' to check' : 'All sensors reliable'}</span></div>`+
    (dq.length ? `<ul class="reasons dqlist">${dq.map(d=>`<li><b>${d.dev.name}</b>: ${esc(d.why)}</li>`).join('')}</ul>`+
      `<p class="note-box">${sup.length?'Alerts paused because the data is not reliable: '+sup.map(r=>'"'+esc(r.title)+'"').join(', ')+'. ':''}Enter a manual reading in the check-in or check the sensor. The app will not raise a medical alert from data it cannot trust.</p>` : '')+
    `<ul class="senslist">${chips}</ul>`;
}
function baselineHTML(a){
  const keys = ['hr','sys','dia','glu','temp','spo2','sleep','ex','mood'];
  const rows = keys.map(k=>{
    const b = baselineOf(a,k);
    if(b.forming) return `<tr><td>${INDS[k].label}</td><td colspan="4" class="muted">Baseline still forming (${b.n} of 5 check-ins needed)</td></tr>`;
    const s = shiftOf(a,k), ok = reliable(a,k), fl = ok && s.flag && (CONCERN[k]==='both'||CONCERN[k]===s.dir);
    const unit = k==='mood' ? '' : ' '+INDS[k].unit;
    const state = !ok ? pill('none','Unverified') : fl ? pill('warn', dirWord(s)+' baseline') : pill('ok','Matches baseline');
    return `<tr><td>${INDS[k].label}</td><td class="m">${fmt(k,b.mean)}${unit}<br><span class="muted sm">usual ${fmt(k,b.lo)} to ${fmt(k,b.hi)}</span></td><td class="m">${fmt(k,s.cur)}${unit}</td><td class="m">${s.d>0?'+':s.d<0?'-':''}${fmt(k,Math.abs(s.d))}</td><td>${state}</td></tr>`;
  }).join('');
  return `<div class="eyebrow">Personal health baseline</div><h3 class="ph">Astronaut ${a.id} compared with their own normal</h3>`+
    `<p class="muted sm">The baseline is this astronaut's own first 7 days of records (at least 5 check-ins). A reading can be inside the normal range and still be a real change for this person.</p>`+
    `<div class="xwrap"><table class="xt"><thead><tr><th>Reading</th><th>Own baseline</th><th>Now</th><th>Change</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function spaceHTML(a){
  const S = a.SELF, st = id => stat(a,id);
  const sp = (s,t) => pill(s,t);
  const selfS = n => n>=3?'bad':n>=1?'warn':'ok';
  const m2 = a.H.mood[DAYS-1];
  const rd = readiness(a);
  const fat = rd.factors.find(f=>f.name==='Fatigue trends');
  const cabinBad = CARD_CABIN.filter(id=>st(id)!=='ok' && st(id)!=='none').length, cabinUnk = CARD_CABIN.filter(id=>st(id)==='none').length;
  const rows = [
    ['Motion sickness','Self-check at check-in', sp(selfS(S.motion), S.motion?SELFW[S.motion]:'None')],
    ['Sleep disturbances','Sleep tracker', st('sleep')==='none'?sp('none'):sp(st('sleep'), st('sleep')==='ok'?'Normal':st('sleep')==='warn'?'Watch':'Critical')],
    ['Fatigue','Sleep and activity trends', sp(FST[fat.state][0], FST[fat.state][1])],
    ['Psychological stress','Mood and stress check-in', sp(m2<=1||S.stress>=3?'bad':m2<=2||S.stress>=1?'warn':'ok', m2<=1||S.stress>=3?'High':m2<=2||S.stress>=1?'Watch':'Normal')],
    ['Vision changes','Symptom report', sp(selfS(S.vision), S.vision?SELFW[S.vision]:'None')],
    ['Muscle and bone health','Exercise log (medical assessment records are not simulated)', st('ex')==='none'?sp('none'):sp(st('ex'), st('ex')==='ok'?'On track':'Watch')],
    ['Radiation exposure','Radiation monitor', st('rad')==='none'?sp('none'):sp(st('rad'), st('rad')==='ok'?'Normal':st('rad')==='warn'?'Watch':'Critical')],
    ['Cabin conditions','Cabin sensors', cabinBad ? sp('warn', cabinBad+' outside range') : cabinUnk ? sp('none', cabinUnk+' unverified') : sp('ok','Normal')]
  ].map(r=>`<tr><td><b>${r[0]}</b></td><td class="muted">${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  return `<div class="eyebrow">Space-specific health indicators</div><h3 class="ph">What spaceflight does to the body</h3>`+
    `<p class="muted sm">These indicators use the existing health profile. Motion sickness, vision and stress come from the self-check on the check-in page.</p>`+
    `<div class="xwrap"><table class="xt"><thead><tr><th>Indicator</th><th>Where the data comes from</th><th>Now</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
let EXTRA = null;
function buildExtras(){
  if(EXTRA) return;
  const alertsPanel = $('t-alerts').closest('.panel');
  const routineGrid = $('t-tasks').closest('.grid73');
  EXTRA = {
    ready: mkPanel('x-ready', routineGrid),
    sens:  mkPanel('x-sens', alertsPanel),
    base:  mkPanel('x-base', alertsPanel),
    space: mkPanel('x-space', alertsPanel)
  };
}
function renderExtras(){
  buildExtras();
  setHTML(EXTRA.ready, readyHTML(ME));
  setHTML(EXTRA.sens, sensorsHTML(ME));
  setHTML(EXTRA.base, baselineHTML(ME));
  setHTML(EXTRA.space, spaceHTML(ME));
}
const _alertList = alertList;
window.alertList = function(rules, emptyText){
  const n = dqList(ME).length;
  if(!rules.length && n) emptyText = 'No medical alerts, but '+n+' sensor'+(n>1?'s are':' is')+' not reliable. The readings marked Unverified are not being judged. See Sensor and data quality above.';
  return _alertList(rules, emptyText);
};
window.renderTodayLive = function(){ _renderTodayLive(); renderExtras(); };

/* ---------- scenario buttons and the check-in self-check ---------- */
function addScenarioButtons(){
  const box = $('scenarios');
  Object.keys(SCN).forEach(k=>{
    const b = document.createElement('button');
    b.className = 'scn'; b.type = 'button'; b.dataset.scn = k; b.setAttribute('aria-pressed','false');
    b.innerHTML = `<i></i><span><b>${SCN[k].title}</b><em>${SCN[k].desc}</em></span>`;
    box.appendChild(b);
  });
}
function buildSelf(){
  if($('ci-self')) return;
  const d = document.createElement('div'); d.id = 'ci-self'; d.className = 'field'; d.style.marginTop = '14px';
  d.innerHTML = `<span class="flabel">Space health self-check</span><div class="selfgrid">`+
    SELFQ.map(q2=>`<label class="sf"><span>${q2[1]}</span><select id="s-${q2[0]}" data-self="${q2[0]}">${SELFW.map((w,i)=>`<option value="${i}">${w}</option>`).join('')}</select><span class="fhint">${q2[2]}</span></label>`).join('')+`</div>`;
  $('ci-mood').closest('.field').after(d);
}
function setSelfForm(){ buildSelf(); SELFQ.forEach(q2=>{ $('s-'+q2[0]).value = String(ME.SELF[q2[0]]||0); }); }
function readSelf(){ SELFQ.forEach(q2=>{ ME.SELF[q2[0]] = Number($('s-'+q2[0]).value)||0; }); }
window.setForm = function(v){ _setForm(v); setSelfForm(); };
function formValid(){
  const okNums = USER_KEYS.filter(k=>k!=='mood').every(k=>{ const r = readNum(k); return r && r.v!==undefined; });
  return okNums && !!document.querySelector('input[name="mood"]:checked');
}
$('ci-form').addEventListener('submit', ()=>{
  if(!formValid()) return;
  readSelf();
  const t = NOW(); USER_KEYS.forEach(k=>{ ME.S[k] = {last:t, manual:true}; });   // a manual reading replaces a failed sensor value
}, true);

let AUTO_OFF = false;
document.addEventListener('click', e=>{
  const sc = e.target.closest('button[data-scn]'); if(!sc) return;
  setSelfForm();
  if(sc.dataset.scn==='commloss'){ if(LINK.on){ AUTO_OFF = true; toggleLink(); } }
  else if(AUTO_OFF && !LINK.on && !LINK.syncing){ AUTO_OFF = false; toggleLink(); }
  renderExtras();
});

/* ---------- crew page: readiness for every astronaut ---------- */
window.renderCrew = function(){
  _renderCrew();
  document.querySelectorAll('#c-list .crow').forEach(row=>{
    const b = row.querySelector('[data-open]'); if(!b) return;
    const a = CREW[Number(b.dataset.open)], R = readiness(a), id = row.querySelector('.id');
    if(!id) return;
    const old = id.querySelector('.rdy'); if(old) old.remove();
    const dq = dqList(a).length;
    id.insertAdjacentHTML('beforeend', `<span class="rdy sm" data-r="${R.key}">${R.status}</span>`+(dq?`<span class="rdq">${dq} sensor${dq>1?'s':''} not reliable</span>`:''));
  });
};

/* ---------- before / after comparison with scenario checks ---------- */
function tempAstro(name){
  const a = {id:'T', role:'Test', off:0, scn:name};
  a.H = gen(name,0,'station'); a.base = {}; CABIN_KEYS.forEach(k=>{ a.base[k] = a.H[k][DAYS-1]; });
  applySetup(a,name);
  return a;
}
const CHECKS = [
  {id:'healthy',   goal:'No alerts and no sensor warnings on a normal day',          ok:(o,n)=> n.level===0 && !n.rules.length && !n.dq.length},
  {id:'stressed',  goal:'Warns the crew when the week gets hard',                    ok:(o,n)=> n.level>=2},
  {id:'emergency', goal:'Calls the flight surgeon in an emergency',                  ok:(o,n)=> n.level===3},
  {id:'sensorfail',goal:'Pauses alerts from bad sensors and shows data-quality warnings', ok:(o,n,a)=> n.suppressed.length>=1 && n.dq.length>=3 && !n.rules.some(r=>(RULE_KEYS[r.id]||[]).some(k=>!reliable(a,k)))},
  {id:'unusual',   goal:'Catches a personal shift that the fixed ranges miss',       ok:(o,n)=> o.level===0 && n.rules.some(r=>r.id.indexOf('base_')===0)},
  {id:'combined',  goal:'Flags several readings changing together',                  ok:(o,n)=> n.rules.some(r=>r.id==='combo_strain') && o.level<=1},
  {id:'commloss',  goal:'Every active alert has stored steps that work with no ground link', ok:(o,n)=> n.rules.length>0 && n.rules.every(r=>!!PROTO[r.id])},
  {id:'sleepfat',  goal:'Explains the sleep and fatigue pattern and lowers readiness', ok:(o,n,a)=> n.rules.some(r=>r.id==='combo_fatigue') && readiness(a).key!=='ready'}
];
const SNAME = {healthy:'Healthy day', stressed:'Stressed week', emergency:'Emergency'};
function sname(id){ return SNAME[id] || SCN[id].title; }
function compareRows(){
  return CHECKS.map(c=>{
    const a = tempAstro(c.id), o = TRIAGE_OLD(a), n = triage(a), R = readiness(a);
    const adds = [];
    if(n.suppressed.length) adds.push(n.suppressed.length+' false alert'+(n.suppressed.length>1?'s':'')+' avoided');
    if(n.dq.length) adds.push(n.dq.length+' sensor warning'+(n.dq.length>1?'s':''));
    n.rules.filter(r=>r.kind==='insight').forEach(r=>adds.push(r.title));
    adds.push('Readiness: '+R.status);
    let pass = false; try{ pass = !!c.ok(o,n,a); }catch(e){ pass = false; }
    return {id:c.id, goal:c.goal, o, n, adds, pass};
  });
}
let CMP = null;
function renderCompare(){
  const sec = document.querySelector('section[data-page="guide"]');
  if(!CMP){ CMP = document.createElement('div'); CMP.className = 'panel'; CMP.id = 'x-compare'; sec.appendChild(CMP); }
  const rows = compareRows();
  const passN = rows.filter(r=>r.pass).length;
  const html = `<div class="ph-row"><div><div class="eyebrow">Before vs after</div><h3 class="ph">Same scenarios, original logic vs upgraded logic</h3></div>`+
    `<span class="pill" data-s="${passN===rows.length?'ok':'bad'}">${passN} of ${rows.length} scenario checks pass</span></div>`+
    `<p class="muted sm">Every scenario is run through both versions of the app on the same simulated data. The checks below are computed live, not typed in. Design principle: <b>Trust the data before trusting the alert.</b></p>`+
    `<div class="xwrap"><table class="xt cmp"><thead><tr><th>Scenario</th><th>Original app</th><th>Upgraded app</th><th>What the upgrade adds</th><th>Check</th></tr></thead><tbody>`+
    rows.map(r=>`<tr><td><b>${sname(r.id)}</b></td><td>${pill(TRI[r.o.level].s, 'Level '+r.o.level+' · '+TRI[r.o.level].short)}</td><td>${pill(TRI[r.n.level].s, 'Level '+r.n.level+' · '+TRI[r.n.level].short)}</td>`+
      `<td class="sm">${r.adds.map(esc).join('<br>')}</td><td class="sm">${r.pass?'<span class="pill sm" data-s="ok">Pass</span>':'<span class="pill sm" data-s="bad">Fail</span>'}<br>${esc(r.goal)}</td></tr>`).join('')+
    `</tbody></table></div><p class="muted sm">Original app: fixed ranges and simple rules on each reading. Upgraded app: adds the personal baseline, sensor checks, combined analysis, explainable alerts and crew readiness. The data is simulated.</p>`;
  setHTML(CMP, html);
}
window.renderPage = function(p){
  _renderPage(p);
  if(p==='guide') renderCompare();
  if(p==='checkin') setSelfForm();
};
window.__upgrade = {compareRows, readiness, triage:()=>triage(ME), tempAstro, dqList, baselineOf, shiftOf, SCN, quality};

/* ---------- start ---------- */
CREW.forEach(a=>applySetup(a,a.scn));
addScenarioButtons();
buildExtras();
setSelfForm();
renderToday(); renderHeader(); trackAlerts();
if(VIEW.page==='crew') renderCrew();
if(VIEW.page==='guide') renderCompare();
})();
