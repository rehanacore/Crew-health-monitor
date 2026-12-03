
'use strict';
const DAYS = 14;
const KEYS = ['hr','sys','dia','glu','temp','spo2','sleep','mood','ex','rad','co2','o2','ctemp','hum','kpa'];
const CABIN_KEYS = ['rad','co2','o2','ctemp','hum','kpa'];
const USER_KEYS = ['hr','sys','dia','glu','temp','spo2','sleep','mood','ex'];

/* Data person: edit the ranges here. normal = green band, careful = warning band, anything outside careful = critical. */
const INDS = {
  hr:   {label:'Heart rate',                    unit:'bpm',      dec:0, normal:[60,100],    careful:[50,120],  domain:[40,140], step:20,  hint:'60 to 100',    min:30, max:220},
  sys:  {label:'Blood pressure, top number',    unit:'mmHg',     dec:0, normal:[90,119],    careful:[80,139],  domain:[60,160], step:20,  hint:'90 to 119',    min:60, max:240},
  dia:  {label:'Blood pressure, bottom number', unit:'mmHg',     dec:0, normal:[60,79],     careful:[50,89],   domain:[40,120], step:20,  hint:'60 to 79',     min:30, max:150},
  glu:  {label:'Blood sugar, fasting',          unit:'mg/dL',    dec:0, normal:[70,99],     careful:[54,125],  domain:[40,160], step:20,  hint:'70 to 99',     min:20, max:500},
  temp: {label:'Body temperature',              unit:'°C',       dec:1, normal:[36.1,37.2], careful:[35.5,38], domain:[35,39],  step:1,   hint:'36.1 to 37.2', min:33, max:42},
  spo2: {label:'Oxygen in blood (SpO2)',        unit:'%',        dec:0, normal:[95,100],    careful:[90,100],  domain:[84,100], step:4,   hint:'95 to 100',    min:70, max:100},
  sleep:{label:'Sleep last night',              unit:'hrs',      dec:1, normal:[7,24],      careful:[4,24],    domain:[3,9],    step:1,   hint:'7 or more',    min:0,  max:16},
  mood: {label:'Mood',                          unit:'out of 5', dec:0, normal:[3,5],       careful:[2,5],     domain:[1,5],    step:1,   hint:'3 or higher',  min:1,  max:5},
  ex:   {label:'Exercise today',                unit:'min',      dec:0, normal:[120,600],   careful:[0,600],   domain:[0,180],  step:30,  hint:'120 or more',  min:0,  max:600},
  rad:  {label:'Radiation',                     unit:'mSv/day',  dec:2, normal:[0,0.5],     careful:[0,1],     domain:[0,1.6],  step:0.4, hint:'up to 0.5'},
  co2:  {label:'Cabin CO2',                     unit:'mmHg',     dec:1, normal:[0,2.5],     careful:[0,3],     domain:[0,5],    step:1,   hint:'0 to 2.5'},
  o2:   {label:'Cabin oxygen (partial pressure)', unit:'mmHg',   dec:0, normal:[145,155],   careful:[127,356], domain:[120,170],step:10,  hint:'145 to 155'},
  ctemp:{label:'Cabin temperature',             unit:'°C',       dec:1, normal:[18,27],     careful:[-50,100], domain:[14,32],  step:3,   hint:'18 to 27'},
  hum:  {label:'Cabin humidity',                unit:'% RH',     dec:0, normal:[25,75],     careful:[0,100],   domain:[10,90],  step:20,  hint:'25 to 75'},
  kpa:  {label:'Cabin air pressure',            unit:'kPa',      dec:1, normal:[34.6,103],  careful:[34.6,103],domain:[90,110], step:5,   hint:'above 34.5 to 103'}
};
const MOODW = {1:'Very low',2:'Low',3:'Okay',4:'Good',5:'Great'};

/* Cards group the readings people think about. Blood pressure joins two numbers. */
const CARD_META = {
  hr:   {label:'Heart rate',     unit:'bpm',      keys:['hr'],         hint:'Normal 60 to 100'},
  bp:   {label:'Blood pressure', unit:'mmHg',     keys:['sys','dia'],  hint:'Normal 90 to 119 over 60 to 79'},
  glu:  {label:'Blood sugar',    unit:'mg/dL',    keys:['glu'],        hint:'Fasting, normal 70 to 99'},
  temp: {label:'Body temp',      unit:'°C',       keys:['temp'],       hint:'Normal 36.1 to 37.2'},
  spo2: {label:'Oxygen (SpO2)',  unit:'%',        keys:['spo2'],       hint:'Normal 95 to 100'},
  sleep:{label:'Sleep',          unit:'hrs',      keys:['sleep'],      hint:'Normal 7 or more'},
  mood: {label:'Mood',           unit:'out of 5', keys:['mood'],       hint:'Normal 3 or higher'},
  ex:   {label:'Exercise',       unit:'min',      keys:['ex'],         hint:'Target 120 or more'},
  rad:  {label:'Radiation',      unit:'mSv/day',  keys:['rad'],        hint:'Normal up to 0.5'},
  co2:  {label:'Cabin CO2',      unit:'mmHg',     keys:['co2'],        hint:'Normal 0 to 2.5'},
  o2:   {label:'Cabin oxygen',   unit:'mmHg',     keys:['o2'],         hint:'Normal 145 to 155 (partial pressure)'},
  ctemp:{label:'Cabin temp',     unit:'°C',       keys:['ctemp'],      hint:'Comfort range 18 to 27'},
  hum:  {label:'Cabin humidity', unit:'% RH',     keys:['hum'],        hint:'Comfort range 25 to 75'},
  kpa:  {label:'Cabin pressure', unit:'kPa',      keys:['kpa'],        hint:'Normal above 34.5 to 103'}
};
const CARD_BODY = ['hr','bp','glu','temp','spo2','sleep','mood','ex'];
const CARD_CABIN = ['rad','co2','o2','ctemp','hum','kpa'];
const CARD_ALL = CARD_BODY.concat(CARD_CABIN);

const ENVS = {
  station:{name:'Space station', short:'Station', gravity:'Weightless (microgravity)', rad:0.42, co2:2.0,
    radText:'Lower. Earth\'s magnetic field gives some protection.', watch:['ex','bp','sleep'],
    notes:['Bones and muscles weaken without gravity, so exercise matters most.','Fluids shift toward the head.','A packed schedule and noise can cut sleep.']},
  craft:{name:'Spacecraft in transit', short:'Spacecraft', gravity:'Weightless while traveling', rad:0.85, co2:2.2,
    radText:'Higher. There is no magnetic field protection.', watch:['rad','mood','co2'],
    notes:['Radiation is higher outside Earth\'s magnetic field.','Help from Earth is further away, and replies take longer.','A small living space and isolation can affect mood.']},
  moon:{name:'Moon base', short:'Moon base', gravity:'About one sixth of Earth gravity', rad:0.75, co2:2.1,
    radText:'Higher. There is no air or magnetic field to block it.', watch:['spo2','rad','ex'],
    notes:['Fine moon dust can irritate the eyes and throat.','Radiation is higher with little natural shielding.','Low gravity still allows bone and muscle loss.']},
  mars:{name:'Mars base', short:'Mars base', gravity:'About 38% of Earth gravity', rad:0.58, co2:2.1,
    radText:'Higher than Earth. The thin air helps only a little.', watch:['mood','rad','sleep'],
    notes:['Messages to Earth take many minutes, so the crew handles more problems alone.','A long stay far from home raises the risk of low mood.']},
  mercury:{name:'Mercury base', short:'Mercury base', gravity:'About 38% of Earth gravity', rad:0.92, co2:2.2,
    radText:'Very high. Almost no atmosphere and only a weak magnetic field.', watch:['rad','temp','sleep','mood'],
    extra:[['Temperature','About 430°C in the day and -180°C at night'],
           ['Sky','Black. The Sun looks about 2 to 3 times bigger than from Earth. The same Milky Way galaxy is visible when sunlight glare is blocked.']],
    notes:['Messages to Earth take about 4 to 12 minutes one way.','One day-night cycle lasts about 176 Earth days, so sleep routines need artificial lighting.','This is a hypothetical base, likely underground or near the poles for protection.']}
};
const watchLabel = id => id==='temp' ? INDS.temp.label : CARD_META[id].label;

function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function q(k,v){return +v.toFixed(INDS[k].dec)}
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}

/* Fake history for each scenario: 14 daily values per reading, the last one is today. */
const SEEDS = {healthy:11, stressed:23, emergency:37};
function gen(name, off, envId){
  const r = rng(SEEDS[name] + off*101);
  const n = a => (r()-0.5)*2*a;
  const E = ENVS[envId];
  const o = {logged:[]};
  KEYS.forEach(k => { o[k] = []; });
  for(let i=0;i<DAYS;i++){
    const t = name==='stressed' ? Math.max(0,(i-6)/7) : 0;
    const u = name==='emergency' ? Math.max(0,(i-8)/5) : 0;
    o.hr.push(q('hr',72+n(3)+t*26+u*46));
    o.sys.push(q('sys',112+n(3)+t*10+u*35));
    o.dia.push(q('dia',72+n(2)+t*4+u*22));
    o.glu.push(q('glu',88+n(4)+t*8+u*50));
    o.temp.push(q('temp',36.7+n(.15)+t*.3+u*1));
    o.spo2.push(q('spo2',Math.min(100,97+n(.6)-t*3.6-u*9)));
    o.sleep.push(q('sleep',7.5+n(.3)-t*1.2-u*2.8));
    o.mood.push(clamp(Math.round(4.3+n(.4)-t*1.9-u*3),1,5));
    o.ex.push(Math.max(0,Math.round(135+n(8)-t*72-u*115)));
    o.rad.push(q('rad',E.rad+n(.03)+t*.02+u*u*.85));
    o.co2.push(q('co2',E.co2+n(.15)+t*.25+u*2.2));
    o.o2.push(q('o2',150+n(1.5)));
    o.ctemp.push(q('ctemp',22.5+n(.4)));
    o.hum.push(q('hum',45+n(3)));
    o.kpa.push(q('kpa',101.3+n(.2)));
    o.logged.push(i<DAYS-1 ? r()>0.12 : false);
  }
  return o;
}

const CREW = [
  {id:'A', role:'Commander',          scn:'healthy'},
  {id:'B', role:'Pilot',              scn:'stressed'},
  {id:'C', role:'Flight engineer',    scn:'healthy'},
  {id:'D', role:'Mission specialist', scn:'emergency'}
];
CREW.forEach((a,i)=>{a.off=i;});
const ME = CREW[0];
const STATE = {env:'station'};

function load(a, name){
  a.scn = name;
  a.H = gen(name, a.off, STATE.env);
  a.submitted = false;
  a.base = {}; CABIN_KEYS.forEach(k=>{ a.base[k] = a.H[k][DAYS-1]; });
  if(a !== ME){ a.H.logged[DAYS-1] = true; }
}
function regenCabin(){
  CREW.forEach(a=>{
    const g = gen(a.scn, a.off, STATE.env);
    a.base = {};
    CABIN_KEYS.forEach(k=>{ a.H[k] = g[k]; a.base[k] = g[k][DAYS-1]; });
  });
}
CREW.forEach(a=>load(a,a.scn));

/* The cabin sensors move a little all the time. */
function tick(){
  CREW.forEach(a=>{
    const jit = {rad:.04, co2:.16, o2:1, ctemp:.2, hum:1.5, kpa:.1};
    CABIN_KEYS.forEach(k=>{ a.H[k][DAYS-1] = q(k,Math.max(0,a.base[k] + (Math.random()-0.5)*jit[k])); });
  });
}

function statusOf(k,v){
  const c = INDS[k];
  if(v>=c.normal[0] && v<=c.normal[1]) return 'ok';
  if(v>=c.careful[0] && v<=c.careful[1]) return 'warn';
  return 'bad';
}
const WORSE = {ok:0,warn:1,bad:2};
const worst = (a,b) => WORSE[a]>=WORSE[b] ? a : b;
const L = (h,k) => h[k][h[k].length-1];
const days = (h,k,n,fn) => h[k].length>=n && h[k].slice(-n).every(fn);
function statH(h,id){ return CARD_META[id].keys.map(k=>statusOf(k,L(h,k))).reduce(worst,'ok'); }
function stat(a,id){ return statH(a.H,id); }
function fmt(k,v){ return v.toFixed(INDS[k].dec); }
function cardValue(a,id){
  const m = CARD_META[id];
  if(id==='bp') return a.H.sys[DAYS-1] + '/' + a.H.dia[DAYS-1];
  return fmt(m.keys[0], a.H[m.keys[0]][DAYS-1]);
}

/* Alerts person: edit the rules here. level 'bad' = danger, 'warn' = warning.
   notify says who to tell: 2 = your crew, 3 = the flight surgeon on the ground. h holds the daily history up to a given day. */
const RULES = [
  {id:'o2low',  level:'bad', notify:3, title:'Oxygen below 90%', advice:'Stop what you are doing, check the cabin air supply and contact the flight surgeon now.', test:h=>L(h,'spo2')<90},
  {id:'o2trend',level:'warn',notify:2, title:'Oxygen under 95% for 3 days in a row', advice:'Check cabin air quality and tell your crew. Review your activity level with the flight surgeon.', test:h=>days(h,'spo2',3,v=>v<95) && L(h,'spo2')>=90},
  {id:'bphigh', level:'bad', notify:3, title:'Blood pressure 140/90 or higher', advice:'Rest for 5 minutes and measure again. If it stays high, contact the flight surgeon.', test:h=>L(h,'sys')>=140 || L(h,'dia')>=90},
  {id:'bplow',  level:'bad', notify:3, title:'Blood pressure below 80/50', advice:'Sit or lie down, drink water and contact the flight surgeon.', test:h=>L(h,'sys')<80 || L(h,'dia')<50},
  {id:'glulow', level:'bad', notify:3, title:'Blood sugar below 54 mg/dL', advice:'Eat or drink something with sugar now, measure again in 15 minutes and contact the flight surgeon.', test:h=>L(h,'glu')<54},
  {id:'gluhigh',level:'bad', notify:3, title:'Blood sugar 126 mg/dL or higher', advice:'Drink water, avoid sugary food and contact the flight surgeon for a recheck plan.', test:h=>L(h,'glu')>=126},
  {id:'fever',  level:'bad', notify:3, title:'Body temperature outside 35.5 to 38 °C', advice:'Rest, drink water, cool or warm your area and contact the flight surgeon.', test:h=>L(h,'temp')>38 || L(h,'temp')<35.5},
  {id:'hrdanger',level:'bad',notify:3, title:'Heart rate above 120 or below 50', advice:'Sit down, breathe slowly and contact the flight surgeon, especially with chest pain or dizziness.', test:h=>L(h,'hr')>120 || L(h,'hr')<50},
  {id:'hrtrend',level:'warn',notify:2, title:'Heart rate above 100 for 2 days in a row', advice:'Review workload and stress, tell your crew and book a medical check-in.', test:h=>days(h,'hr',2,v=>v>100) && L(h,'hr')<=120},
  {id:'sleeptrend',level:'warn',notify:2,title:'Sleep under 6 hours for 3 days in a row', advice:'Protect rest time, tell your crew and check your sleep area for noise, light and air quality.', test:h=>days(h,'sleep',3,v=>v<6)},
  {id:'moodlow',level:'bad', notify:3, title:'Mood is very low', advice:'Please contact the flight surgeon or behavioral health support today. You do not have to handle this alone.', test:h=>L(h,'mood')<=1},
  {id:'moodtrend',level:'warn',notify:2,title:'Mood low for 3 days in a row', advice:'Talk with a crewmate or call family, keep your routine and tell the flight surgeon if it continues.', test:h=>days(h,'mood',3,v=>v<=2) && L(h,'mood')>=2},
  {id:'extrend',level:'warn',notify:2, title:'Exercise under 90 minutes for 3 days in a row', advice:'Book exercise in the daily plan. Missing it speeds up bone and muscle loss.', test:h=>days(h,'ex',3,v=>v<90)},
  {id:'co2warn',level:'warn',notify:2, title:'Cabin CO2 above 2.5 mmHg', advice:'Check that the CO2 removal system is running. NASA\'s limit is a one-hour average of 3 mmHg.', test:h=>L(h,'co2')>2.5 && L(h,'co2')<=3},
  {id:'co2bad', level:'bad', notify:3, title:'Cabin CO2 above 3 mmHg', advice:'This is above NASA\'s limit. Tell the commander, switch to backup CO2 removal and contact the flight surgeon.', test:h=>L(h,'co2')>3},
  {id:'o2warn', level:'warn',notify:2, title:'Cabin oxygen outside 145 to 155 mmHg', advice:'Check the cabin oxygen supply and tell your crew. Review with the ground team.', test:h=>(L(h,'o2')<145 && L(h,'o2')>=127) || (L(h,'o2')>155 && L(h,'o2')<=356)},
  {id:'o2bad',  level:'bad', notify:3, title:'Cabin oxygen below 127 or above 356 mmHg', advice:'Beyond NASA exposure limits. Contact the flight surgeon and follow the cabin emergency procedure.', test:h=>L(h,'o2')<127 || L(h,'o2')>356},
  {id:'ctempwarn',level:'warn',notify:2,title:'Cabin temperature outside 18 to 27 °C', advice:'Outside the comfort range. Check the thermal controls. Temperature and humidity should be judged together.', test:h=>L(h,'ctemp')<18 || L(h,'ctemp')>27},
  {id:'humwarn',level:'warn',notify:2, title:'Cabin humidity outside 25 to 75%', advice:'Outside the comfort range. Check the humidity control and judge it together with temperature.', test:h=>L(h,'hum')<25 || L(h,'hum')>75},
  {id:'kpabad', level:'bad', notify:3, title:'Cabin pressure outside 34.5 to 103 kPa', advice:'Outside NASA\'s range for indefinite exposure. Contact the flight surgeon and follow the cabin emergency procedure.', test:h=>L(h,'kpa')<=34.5 || L(h,'kpa')>103},
  {id:'radbad', level:'bad', notify:3, title:'Radiation above 1 mSv in a day', advice:'Move to the best-shielded area, log your dose and contact the flight surgeon.', test:h=>L(h,'rad')>1},
  {id:'multi',  level:'warn',notify:2, title:'Two or more readings out of range', advice:'Treat this as raised risk. Tell your crew and run a full health check.', test:h=>CARD_ALL.filter(id=>statH(h,id)!=='ok').length>=2}
];

/* Protocols for every alert: c = likely causes, n = do now, r = recheck, e = escalate if, a = avoid. Always follow the flight surgeon's instructions over this list. */
const PROTO = {
 "bphigh": {
  "c": "Stress, too much salt, caffeine, pain, hard exercise just before, fluid shift in weightlessness, or a cuff or arm position error.",
  "n": [
   "Stop activity. Sit with your back supported and your arm at heart level.",
   "Rest quietly for 5 minutes. Breathe in for 4 seconds and out for 6.",
   "Measure again on the same arm, then on the other arm.",
   "Drink a glass of water. No caffeine or salty food for the rest of the day.",
   "Check cabin CO2 and temperature. Poor air and heat can raise blood pressure."
  ],
  "r": "Measure again every 15 minutes for the first hour, then every 4 hours for the rest of the day.",
  "e": "Contact the flight surgeon if it stays at 140/90 or higher after 2 readings. Do it at once if you have a headache, chest pain, blurred vision, shortness of breath or confusion.",
  "a": "Hard exercise, caffeine and salty food until it comes down."
 },
 "bplow": {
  "c": "Dehydration, standing up too fast, long exercise, illness, bleeding or an infection.",
  "n": [
   "Sit or lie down and strap in, with your legs raised if you can.",
   "Drink water or a salty drink slowly.",
   "Stay still for 10 minutes. Do not stand or move suddenly.",
   "Check for dizziness, pale or cold skin, a fast pulse, bleeding or signs of infection."
  ],
  "r": "Measure again after 10 minutes, then every 30 minutes until you are above 90/60.",
  "e": "Contact the flight surgeon now. Do it at once if you faint, feel confused, have chest pain, or the pressure stays below 80/50.",
  "a": "Hard exercise and sudden movements."
 },
 "o2low": {
  "c": "A cabin air problem, high CO2, a bad sensor reading, a lung problem, or hard exercise.",
  "n": [
   "Stop activity and sit upright. Breathe slowly and deeply.",
   "Check the finger sensor: warm your hands, remove nail polish and try again.",
   "Check cabin oxygen, CO2 and ventilation readings.",
   "Move to a well-ventilated part of the cabin.",
   "Tell the commander and a crewmate."
  ],
  "r": "Measure every 5 minutes until you are at 95% or higher.",
  "e": "Contact the flight surgeon now. Do it at once if you have chest pain, trouble breathing, blue lips or confusion.",
  "a": "Any exercise."
 },
 "o2trend": {
  "c": "A mild cabin air problem, high CO2, the start of a lung problem, or a faulty sensor.",
  "n": [
   "Check cabin CO2, oxygen and ventilation.",
   "Measure again with a warm finger, at rest, at the same time each day.",
   "Do slow deep breathing for 5 minutes.",
   "Reduce hard exercise until the readings improve."
  ],
  "r": "Measure at the same time each day and keep the 3-day record.",
  "e": "Tell the flight surgeon if it stays under 95%, and contact them at once if it drops below 90%.",
  "a": "Hard exercise until readings are normal."
 },
 "glulow": {
  "c": "A skipped meal, hard exercise, or too much diabetes medicine.",
  "n": [
   "Eat or drink about 15 g of fast sugar now, such as juice or glucose.",
   "Sit and rest.",
   "Measure again after 15 minutes. If it is still low, repeat the sugar.",
   "When it is above 70, eat a small snack with carbohydrate and protein."
  ],
  "r": "Measure after 15 minutes, then again 1 hour later.",
  "e": "Contact the flight surgeon now. Do it at once if you are confused, shaking, or cannot eat or drink.",
  "a": "Exercise until the reading is normal."
 },
 "gluhigh": {
  "c": "A recent meal or sugary drink, illness, stress, poor sleep, or not fasting before the test.",
  "n": [
   "Check that you fasted for 8 hours. If not, wait and test again.",
   "Drink water.",
   "Avoid sugary food and drinks.",
   "Do light walking or easy treadmill work if you feel well."
  ],
  "r": "Test again fasting tomorrow morning.",
  "e": "Contact the flight surgeon if it stays 126 or higher. Do it at once with extreme thirst, frequent urination, nausea or confusion.",
  "a": "Sugary drinks and snacks."
 },
 "fever": {
  "c": "An infection, a weaker immune system in space, heat from exercise or a warm cabin, or a sensor error.",
  "n": [
   "Rest for 15 minutes and take the temperature again.",
   "Drink plenty of water.",
   "Fix the surroundings: cool the area if the temperature is high, or add layers if it is low.",
   "Note other symptoms: cough, sore throat, pain, rash.",
   "Keep your distance from crewmates and wear a mask if you might be ill."
  ],
  "r": "Measure every 2 hours.",
  "e": "Contact the flight surgeon now. Do it at once with chest pain, trouble breathing, a stiff neck or confusion.",
  "a": "Hard exercise."
 },
 "hrdanger": {
  "c": "Stress, caffeine, dehydration, fever, hard exercise, a heart rhythm problem or low oxygen.",
  "n": [
   "Stop and sit down. Breathe in for 4 seconds and out for 6, for 5 minutes.",
   "Check oxygen, temperature and blood pressure as well.",
   "Drink water. No caffeine.",
   "Check cabin air and temperature."
  ],
  "r": "Measure every 5 minutes for 20 minutes.",
  "e": "Contact the flight surgeon now. Do it at once with chest pain, fainting, dizziness or trouble breathing.",
  "a": "Exercise and caffeine."
 },
 "hrtrend": {
  "c": "Stress, poor sleep, too much work, caffeine, dehydration or the start of an illness.",
  "n": [
   "Check how you slept and how much you drank.",
   "Cut caffeine and add 20 minutes of calm time.",
   "Lower hard exercise for a day.",
   "Measure your heart rate at rest at the same time each day."
  ],
  "r": "Check again tomorrow at rest.",
  "e": "Tell the flight surgeon if it stays above 100 for a third day, or goes above 120.",
  "a": "Caffeine."
 },
 "sleeptrend": {
  "c": "Noise, light, 16 sunrises a day, stress, high CO2 or an unsteady schedule.",
  "n": [
   "Keep the same sleep time every night.",
   "Use the eye mask and earplugs. Dim the cabin lights 1 hour before bed.",
   "No caffeine for 6 hours before bed. No hard exercise within 2 hours of bed.",
   "Check the sleep area for noise, light, heat and CO2.",
   "Take a short rest of up to 20 minutes in the day if you need it."
  ],
  "r": "Log your sleep every morning.",
  "e": "Tell the flight surgeon if you sleep under 4 hours in a night, or stay under 6 hours for several nights.",
  "a": "Caffeine late in the day."
 },
 "moodlow": {
  "c": "Stress, isolation, poor sleep, bad news from home, or depression.",
  "n": [
   "Stop and tell a crewmate you trust how you feel.",
   "Contact the flight surgeon or behavioral health support today.",
   "Call family or friends if you can.",
   "Do one small routine task: a meal, a short treadmill session or a call."
  ],
  "r": "Check in again tonight and tomorrow morning.",
  "e": "Contact the flight surgeon now if you have thoughts of harming yourself or cannot cope. Tell a crewmate at once.",
  "a": "Staying alone with it."
 },
 "moodtrend": {
  "c": "Isolation, stress, poor sleep or a small living space.",
  "n": [
   "Talk with a crewmate or call family.",
   "Keep your routine: meals, exercise and sleep.",
   "Plan something you enjoy this week, like a film, music or a hobby.",
   "Get some bright light in the day."
  ],
  "r": "Rate your mood every day and look at the 3-day trend.",
  "e": "Tell the flight surgeon if your mood stays low, or contact them today if it drops to 1.",
  "a": "Skipping meals or exercise."
 },
 "extrend": {
  "c": "A busy schedule, tiredness, pain or an injury.",
  "n": [
   "Book exercise in the daily plan and protect that time.",
   "If you are short on time, do a shorter session. Something is better than nothing.",
   "Mix strength work on the resistance machine with cardio on the treadmill.",
   "If you have pain, do easy exercise and note where it hurts."
  ],
  "r": "Check your exercise minutes each evening.",
  "e": "Tell the flight surgeon about pain or an injury that stops you exercising, or if you cannot exercise for several days.",
  "a": "Skipping exercise for more than 2 days. Bones and muscles weaken faster in space."
 },
 "co2warn": {
  "c": "A CO2 scrubber that is slow or off, crowding in one small area, or heavy exercise.",
  "n": [
   "Check that the CO2 removal system is running.",
   "Open the vents and spread out so the air moves.",
   "Reduce heavy exercise until the level drops.",
   "Watch for headaches, tiredness or poor sleep."
  ],
  "r": "Check the CO2 reading every 15 minutes.",
  "e": "Tell the commander if it does not drop within the hour. NASA's limit is a one-hour average of 3 mmHg.",
  "a": "Hard exercise in a closed area."
 },
 "co2bad": {
  "c": "A failed or blocked CO2 scrubber, or a long closed-up crowded space.",
  "n": [
   "Tell the commander now.",
   "Switch to the backup CO2 removal system.",
   "Stop heavy activity and rest near a vent.",
   "Check every crew member for headaches, nausea or confusion."
  ],
  "r": "Check the CO2 reading every 5 minutes.",
  "e": "Contact the flight surgeon, and tell them if any crew have headaches or nausea.",
  "a": "Exercise."
 },
 "o2warn": {
  "c": "A drifting oxygen supply, a sensor error or a leak.",
  "n": [
   "Check the cabin oxygen supply readout.",
   "Tell your crew and the commander.",
   "Avoid heavy exercise until it returns to the normal band.",
   "Review with the ground team."
  ],
  "r": "Check the oxygen reading every 15 minutes.",
  "e": "Contact the flight surgeon if it goes below 127 or above 356 mmHg, or if anyone feels dizzy or short of breath.",
  "a": "Heavy exercise."
 },
 "o2bad": {
  "c": "A serious oxygen supply failure, a leak, or a fire risk if oxygen is too high.",
  "n": [
   "Tell the commander at once.",
   "Follow the cabin emergency procedure.",
   "Stop heavy activity and stay calm.",
   "Put on breathing equipment if the procedure says so."
  ],
  "r": "Check the reading every minute until the procedure ends.",
  "e": "Contact the flight surgeon and the ground team now.",
  "a": "Anything that sparks or heats equipment if oxygen is high."
 },
 "ctempwarn": {
  "c": "A thermal control problem, heat from equipment or exercise, or a cold zone.",
  "n": [
   "Adjust the cabin thermal controls.",
   "Dress in layers, or remove layers.",
   "Check humidity at the same time.",
   "Drink water if it is warm."
  ],
  "r": "Check again after 30 minutes.",
  "e": "Tell the commander if it stays outside the comfort range, and contact the ground team if the mission thermal limit is exceeded.",
  "a": "Hard exercise in a hot cabin."
 },
 "humwarn": {
  "c": "A humidity control problem, condensation, or very dry air.",
  "n": [
   "Check the humidity control.",
   "Look for condensation on walls or equipment, or very dry air.",
   "Check temperature at the same time.",
   "Drink water if the air is dry."
  ],
  "r": "Check again after 30 minutes.",
  "e": "Tell the commander if it stays outside the comfort range, and contact the ground team if the mission humidity limit is exceeded.",
  "a": "Letting condensation build up near electronics."
 },
 "kpabad": {
  "c": "A leak, a hatch or seal problem, or a failed pressure control.",
  "n": [
   "Tell the commander at once.",
   "Follow the cabin emergency procedure.",
   "Check for leaks and move to a safe area if told.",
   "Put on pressure or breathing equipment if the procedure says so."
  ],
  "r": "Check the pressure every minute until the procedure ends.",
  "e": "Contact the flight surgeon and the ground team now.",
  "a": "Opening hatches or vents without instructions."
 },
 "radbad": {
  "c": "A solar storm or a trip through an area of high radiation.",
  "n": [
   "Move to the best-shielded part of the cabin.",
   "Log your dose.",
   "Follow the ground team instructions.",
   "Stay there until the ground team says it is safe."
  ],
  "r": "Check the radiation reading every 15 minutes.",
  "e": "Contact the flight surgeon, and tell them your total dose.",
  "a": "Leaving the shielded area before the all-clear."
 },
 "multi": {
  "c": "Several things going wrong together, which means a higher risk.",
  "n": [
   "Treat this as raised risk.",
   "Run a full health check-in again.",
   "Follow the steps for each reading that is out of range.",
   "Rest and drink water."
  ],
  "r": "Run a new check-in in 1 hour.",
  "e": "Tell your crew and contact the flight surgeon.",
  "a": "Hard exercise."
 }
};
const PROTO_EXTRA = {
 "bphigh": {
  "s": "In weightlessness fluids shift toward the head. Keep to your planned treadmill and resistance exercise, keep salt low, and check the cabin for high CO2.",
  "t": "If readings stay high, the flight surgeon can approve a blood pressure medicine from the onboard medical kit and set the dose."
 },
 "bplow": {
  "s": "Weightlessness changes how fluid moves in the body, so keep to the planned water and salt intake.",
  "t": "If it stays low, the flight surgeon may approve IV fluids from the medical kit and check for illness or bleeding."
 },
 "o2low": {
  "s": "In a sealed cabin the cause is often the air, so check CO2 and the oxygen supply first.",
  "t": "The flight surgeon may approve extra oxygen from the onboard supply and a full chest check."
 },
 "o2trend": {
  "s": "Check the cabin air first, because CO2 and ventilation problems build up slowly.",
  "t": "The flight surgeon may order daily checks, a cabin air test and a chest exam."
 },
 "glulow": {
  "s": "Meals and exercise in space change how much sugar the body uses, so keep meals on schedule.",
  "t": "If you are drowsy and cannot eat, the flight surgeon may approve a glucose treatment from the medical kit."
 },
 "gluhigh": {
  "s": "Stress and less activity in space can raise blood sugar.",
  "t": "The flight surgeon may ask for a repeat test and a diet change."
 },
 "fever": {
  "s": "Microbes spread easily in a closed cabin and the immune system can be weaker in space, so keep apart from the crew early.",
  "t": "The flight surgeon may approve a fever-reducing medicine and, for infection, other medicine from the kit."
 },
 "hrdanger": {
  "s": "In space, stress, CO2 and low oxygen can all affect the heart, so check the air first.",
  "t": "The flight surgeon may ask for an ECG recording and approve heart medicine from the kit."
 },
 "hrtrend": {
  "s": "Poor sleep and heavy workload raise resting heart rate in space.",
  "t": "The flight surgeon may review your workload and sleep plan."
 },
 "sleeptrend": {
  "s": "The station sees 16 sunrises a day, so use the eye mask and a fixed schedule.",
  "t": "The flight surgeon may approve a short-term sleep aid from the kit and change your schedule."
 },
 "moodlow": {
  "s": "Isolation is a known risk on long missions.",
  "t": "Behavioral health support on the ground can hold a private call with you, and the flight surgeon can plan more help."
 },
 "moodtrend": {
  "s": "Private calls and video with family are part of the mission plan, so use them.",
  "t": "The ground team can set up a private conference."
 },
 "extrend": {
  "s": "In weightlessness bones lose strength and muscles shrink, so aim for about 2 hours of exercise a day.",
  "t": "The flight surgeon can change your exercise plan or add physical therapy help."
 },
 "co2warn": {
  "s": "Use the portable fans so CO2 does not collect around you, especially at night.",
  "t": "The ground team can change the CO2 scrubber settings."
 },
 "co2bad": {
  "s": "Move to a part of the cabin with lower CO2 and use the portable fans.",
  "t": "The ground team can guide a scrubber repair and may order a rest period."
 },
 "o2warn": {
  "s": "Follow the cabin air procedure and keep the crew informed.",
  "t": "The commander and ground team decide on a repair or on using the backup oxygen supply."
 },
 "o2bad": {
  "s": "Follow the cabin emergency procedure without delay.",
  "t": "The commander and ground team decide on repair, backup supply or the return plan."
 },
 "ctempwarn": {
  "s": "Equipment and exercise add heat, and some cabin areas stay cold.",
  "t": "The ground team can adjust the cooling and heating setpoints."
 },
 "humwarn": {
  "s": "Condensation near electronics and very dry air are both problems in a sealed cabin.",
  "t": "The ground team can adjust the humidity control setpoint."
 },
 "kpabad": {
  "s": "Follow the cabin emergency procedure without delay.",
  "t": "The commander and ground team decide on leak repair, isolating a module or the return plan."
 },
 "radbad": {
  "s": "Use the best-shielded area, which is often the sleeping area, until told it is safe.",
  "t": "The flight surgeon will review your total dose and adjust your future exposure plan."
 },
 "multi": {
  "s": "Several problems at once usually have a shared cause, such as cabin air, workload or illness.",
  "t": "The flight surgeon will review all readings together and decide the next steps."
 }
};
Object.keys(PROTO_EXTRA).forEach(k=>{ Object.assign(PROTO[k], PROTO_EXTRA[k]); });
const FIX = {}; Object.keys(PROTO).forEach(k=>{ FIX[k] = PROTO[k].n; });
const levelRank = l => l==='bad' ? 0 : 1;
function activeRules(h){
  return RULES.filter(r=>r.test(h)).sort((a,b)=>b.notify-a.notify || levelRank(a.level)-levelRank(b.level));
}
function upto(a,i){
  const h = {};
  KEYS.forEach(k=>{h[k]=a.H[k].slice(0,i+1);});
  return h;
}

/* Who to tell. 0 all clear, 1 take care, 2 tell the crew, 3 contact the flight surgeon. */
const TRI = [
  {label:'All clear',                 short:'All clear',    s:'ok',   text:'Everything is inside the normal range. Keep up your routine.'},
  {label:'Take care',                 short:'Take care',    s:'warn', text:'One reading is a little off. Follow the self-care steps below.'},
  {label:'Tell your crew',            short:'Tell crew',    s:'warn', text:'More than one reading, or a trend, needs attention. Tell your commander or crewmates and follow the steps below.'},
  {label:'Contact the flight surgeon',short:'Call surgeon', s:'bad',  text:'At least one reading is in the danger range, or many readings are off. Contact the flight surgeon on the ground now.'}
];
function triage(a){
  const h = a.H;
  const warn = CARD_ALL.filter(id=>statH(h,id)==='warn');
  const rules = activeRules(h);
  let level = 0;
  if(warn.length>=5) level = 3; else if(warn.length>=2) level = 2; else if(warn.length===1) level = 1;
  rules.forEach(r=>{ level = Math.max(level, r.notify); });
  const reasons = rules.map(r=>r.title);
  if(warn.length && !rules.some(r=>r.id==='multi')){
    reasons.push((warn.length===1 ? 'Slightly outside the normal range: ' : 'Outside the normal range: ') + warn.map(id=>CARD_META[id].label.toLowerCase()).join(', '));
  }
  return {level, reasons, rules, warn};
}

/* Progress: points, streak and badges come from the check-in history. */
function normalCountAt(a,i){
  const h = upto(a,i);
  return CARD_ALL.filter(id=>statH(h,id)==='ok').length;
}
function points(a){
  let p = 0;
  for(let i=0;i<DAYS;i++){ if(a.H.logged[i]) p += 10 + 2*normalCountAt(a,i); }
  return p;
}
const LEVELS = [{n:'Cadet',at:0},{n:'Specialist',at:120},{n:'Flight engineer',at:240},{n:'Commander',at:360}];
function levelOf(p){
  let idx = 0;
  LEVELS.forEach((l,i)=>{ if(p>=l.at) idx = i; });
  const next = LEVELS[idx+1];
  return {idx, name:LEVELS[idx].n, next:next?next.n:null, from:LEVELS[idx].at, to:next?next.at:null};
}
function streak(a){
  let i = DAYS-1, s = 0;
  if(!a.H.logged[i]) i--;
  while(i>=0 && a.H.logged[i]){ s++; i--; }
  return s;
}
function lastLogged(a,n){
  const idx = [];
  for(let i=DAYS-1;i>=0 && idx.length<n;i--){ if(a.H.logged[i]) idx.push(i); }
  return idx.length===n ? idx : null;
}
function badges(a){
  const s = streak(a), l3 = lastLogged(a,3);
  const all3 = fn => !!l3 && l3.every(i=>fn(i));
  return [
    {n:'First check-in', d:'Log your first check-in',        on:a.H.logged.some(Boolean)},
    {n:'3-day streak',   d:'Check in 3 days in a row',       on:s>=3},
    {n:'Sleep champion', d:'7 hours or more, 3 check-ins',   on:all3(i=>a.H.sleep[i]>=7)},
    {n:'Iron bones',     d:'120 minutes or more, 3 check-ins',on:all3(i=>a.H.ex[i]>=120)},
    {n:'Calm mind',      d:'Mood 4 or higher, 3 check-ins',  on:all3(i=>a.H.mood[i]>=4)}
  ];
}

/* Warning log: an entry is made on the day a warning first appears. */
function history(){
  const out = [];
  CREW.forEach(a=>{
    let prev = new Set(RULES.filter(r=>r.test(upto(a,0))).map(r=>r.id));
    for(let i=1;i<DAYS;i++){
      const cur = RULES.filter(r=>r.test(upto(a,i)));
      cur.forEach(r=>{ if(!prev.has(r.id)) out.push({ago:DAYS-1-i,a:a,rule:r}); });
      prev = new Set(cur.map(r=>r.id));
    }
  });
  out.sort((x,y)=>x.ago-y.ago || y.rule.notify-x.rule.notify || x.a.id.localeCompare(y.a.id));
  return out;
}

/* Advice for each reading. Researcher: edit the text here. */
const GUIDE = {
  hr:{why:'Your heart rate shows how hard your heart is working. Stress, illness, poor sleep and heavy exercise all change it.',
    how:'A wrist or chest band, a fingertip sensor, or counting your pulse for 30 seconds and doubling it. Measure at rest.',
    space:'In weightlessness fluids move toward the head, and the body reduces its blood volume. Many astronauts feel faint when they return to gravity.',
    acts:['Sit quietly for 5 minutes and measure again.','Breathe slowly: in for 4 counts, out for 6.','Drink water and ask whether workload or stress is high today.'],
    call:'Contact the flight surgeon if your resting heart rate stays above 120 or below 50, or if you also have chest pain, dizziness or fainting.'},
  bp:{why:'Blood pressure shows how hard blood pushes on your vessels. The top number is the pressure when the heart beats. The bottom number is the pressure between beats.',
    how:'An automatic arm cuff. Sit still for 5 minutes with your arm relaxed, then measure.',
    space:'Fluids shift toward the head in weightlessness, and the heart and blood vessels slowly adapt to life without gravity.',
    acts:['Rest for 5 minutes, then measure again.','Limit salty food, drink water and do your planned exercise.','Write the reading down so the flight surgeon can see the trend.'],
    call:'Contact the flight surgeon if it stays at 140/90 or higher, drops below 80/50, or comes with headache, blurred vision, chest pain or dizziness.'},
  glu:{why:'Blood sugar shows how your body is using energy. Stress, sleep loss, food choices and illness can all change it.',
    how:'A finger-prick meter: a tiny drop of blood on a test strip. Test before breakfast for a fasting reading.',
    space:'A changed routine, stress and limited food choices can change appetite and blood sugar. NASA lists poor nutrition as a spaceflight health risk.',
    acts:['If it is low, eat or drink something with sugar and measure again after 15 minutes.','If it is a little high, drink water, skip sugary snacks and do light exercise.','Eat regular, balanced meals.'],
    call:'Contact the flight surgeon if it is below 54 mg/dL or at 126 mg/dL or higher on a fasting test, or if you feel confused, very thirsty, shaky or faint.'},
  temp:{why:'A change in body temperature can point to infection or overheating.',
    how:'A forehead or ear thermometer, used at rest.',
    space:'In weightlessness warm air does not rise, so heat can build up around your body, especially during exercise.',
    acts:['Rest, drink water and cool your area if you can.','Measure again after 30 minutes.','Note any cough, chills or sore throat.'],
    call:'Contact the flight surgeon if it goes above 38 °C, stays below 35.5 °C, or comes with chills, a cough or trouble breathing.'},
  spo2:{why:'SpO2 shows how well oxygen is reaching your blood. Low cabin oxygen, or a problem with your breathing, can lower it.',
    how:'A pulse oximeter clipped on a fingertip. Keep your hand warm and still.',
    space:'The air in a sealed cabin is recycled, so small changes in oxygen and CO2 matter.',
    acts:['Stop what you are doing and take slow, deep breaths.','Warm your hand and measure again.','Check the cabin oxygen and CO2 readings.'],
    call:'Contact the flight surgeon at once if it is below 90%, or if you feel short of breath or confused.'},
  sleep:{why:'Sleep keeps your mind sharp, your mood steady and your body healing. Missing sleep raises the risk of mistakes.',
    how:'A wearable sleep tracker, or write down when you fell asleep and when you woke up.',
    space:'Noise, light and a busy schedule can cut sleep, and there is no natural day and night.',
    acts:['Keep the same sleep time every night.','Dim the lights and avoid screens in the hour before bed.','Cut caffeine in the afternoon and keep your sleep area quiet.'],
    call:'Tell the flight surgeon if you sleep under 4 hours in a night, under 6 hours for several nights, or if you make mistakes or feel very low.'},
  mood:{why:'Living in a small space with the same people, far from home, can wear on the mind. Mood is often the first sign.',
    how:'Rate your mood from 1 to 5 each day. Short questionnaires and chats with the ground team help too.',
    space:'Isolation and confinement, and distance from Earth, are two of NASA\'s five hazards.',
    acts:['Talk with a crewmate or call family.','Do something you enjoy, even for 10 minutes.','Get some light exercise and keep your sleep routine.'],
    call:'Contact the flight surgeon or behavioral health support if your mood stays low for several days. If you ever feel unsafe, contact them straight away.'},
  ex:{why:'Exercise is the main defence against bone and muscle loss in space. It also helps mood and sleep.',
    how:'Log the minutes you spend on the treadmill, the bike or the strength machine.',
    space:'Without gravity, bones and muscles lose strength quickly.',
    acts:['Book your session in the daily plan and protect that time.','Mix strength and cardio.','If you are short on time, do a shorter session. Something is better than nothing.'],
    call:'Tell the flight surgeon about pain or an injury, or if you cannot exercise for several days.'},
  rad:{why:'Space radiation can raise the long-term risk of cancer. It is invisible, so sensors keep watch.',
    how:'Personal dosimeters and radiation monitors placed around the cabin.',
    space:'Outside Earth\'s magnetic field radiation is higher. NASA\'s career limit for an astronaut is 600 mSv.',
    acts:['During a solar storm warning, move to the best-shielded area.','Keep a record of your total dose.','Follow the ground team\'s instructions.'],
    call:'Contact the flight surgeon if the daily dose goes above 1 mSv (our prototype limit, not an official NASA limit) or a solar storm warning is issued.'},
  co2:{why:'Your breath fills a sealed cabin with CO2. Too much causes headaches, poor sleep and tiredness.',
    how:'Cabin air monitors read it all the time. NASA limits the one-hour average to 3 mmHg or less.',
    space:'In a closed environment small problems with the air system build up.',
    acts:['Check that the CO2 removal system is running.','Open the vents and avoid crowding into one small area.','Reduce heavy exercise until the level drops.'],
    call:'Tell the commander and contact the flight surgeon if it goes above 3 mmHg or if several crew have headaches.'},
  o2:{why:'You breathe the oxygen in the cabin air. NASA gives a target for oxygen partial pressure, not just a percentage.',
    how:'Cabin air monitors measure oxygen partial pressure in mmHg.',
    space:'NASA\'s normal target for breathed oxygen is 145 to 155 mmHg. Warning bands are 127 to under 145 and above 155 to 356. Outside that is critical.',
    acts:['Check the oxygen supply readout.','Tell your crew if it drifts out of the normal band.','Avoid heavy exercise until it returns to normal.'],
    call:'Contact the flight surgeon if it goes below 127 or above 356 mmHg.'},
  ctemp:{why:'Cabin temperature affects comfort, sleep and how hard your body works.',
    how:'Cabin thermal sensors. Temperature and humidity are judged together.',
    space:'Our comfort range is 18 to 27 °C. This is a project choice, not an independent NASA limit. The critical limit is set for each mission.',
    acts:['Adjust the cabin thermal controls.','Dress in layers.','Check humidity at the same time.'],
    call:'Tell the commander if the cabin stays outside the comfort range, and contact the ground team if the mission thermal limit is exceeded.'},
  hum:{why:'Very dry or very damp air irritates the body and can harm equipment.',
    how:'Cabin humidity sensors report percent relative humidity.',
    space:'Our comfort range is 25 to 75% RH. This is a project choice, judged together with temperature. The critical limit is set for each mission.',
    acts:['Check the humidity control.','Look for condensation or very dry air.','Check temperature at the same time.'],
    call:'Tell the commander if it stays outside the comfort range, and contact the ground team if the mission humidity limit is exceeded.'},
  kpa:{why:'Cabin air pressure keeps enough air in the sealed cabin for you to breathe safely.',
    how:'Cabin pressure sensors report kPa.',
    space:'NASA\'s range for indefinite exposure is above 34.5 up to 103 kPa.',
    acts:['Watch for a falling pressure trend.','Check for leaks if it drops.','Follow the cabin emergency procedure.'],
    call:'Contact the flight surgeon at once if pressure is 34.5 kPa or below, or above 103 kPa.'}
};

const REGIONS = {
  brain:{name:'Brain and mind', keys:['mood','sleep'],
    does:'Controls thinking, memory, mood and sleep.',
    space:'Isolation, a small living space and a changing light schedule can lower mood and cut sleep. Fluids also shift toward the head in weightlessness.',
    acts:['Keep a fixed sleep time and dim the lights before bed.','Talk with crewmates and call family when you can.','Tell the flight surgeon if your mood stays low.']},
  eyes:{name:'Eyes', keys:['co2'],
    does:'Give you the vision you need for everyday tasks, flying and repairs.',
    space:'About 70% of crew on long space station missions show eye changes. NASA says the leading idea is fluid shifting toward the head.',
    acts:['Report blurred vision or new headaches to the flight surgeon.','Keep cabin CO2 low.','Do the planned eye checks.'],
    note:'This app does not measure vision yet. The color here comes from cabin CO2.'},
  lungs:{name:'Lungs', keys:['spo2','co2'],
    does:'Bring oxygen into your blood and carry CO2 out.',
    space:'The air in a sealed cabin is recycled, so oxygen and CO2 levels matter. On the Moon, fine dust can irritate the eyes and throat.',
    acts:['Check your oxygen level at the planned times.','Report coughing or trouble breathing early.','Keep the cabin air system maintained.']},
  heart:{name:'Heart and blood vessels', keys:['hr','bp'],
    does:'Pump blood around your body.',
    space:'In weightlessness fluids move toward the head, and the body reduces its blood volume. Many astronauts feel faint when they return to gravity.',
    acts:['Do your cardio exercise every day.','Measure heart rate and blood pressure at rest.','Drink enough water.']},
  gut:{name:'Gut and metabolism', keys:['glu'],
    does:'Turn food into energy and keep blood sugar steady.',
    space:'A changed routine, stress and limited food choices can affect appetite and blood sugar. NASA lists poor nutrition as a health risk.',
    acts:['Eat regular, balanced meals.','Drink enough water.','Measure fasting blood sugar before breakfast.']},
  bones:{name:'Bones and muscles', keys:['ex'],
    does:'Hold your body up, and let you move and push.',
    space:'Without gravity, bones lose density and muscles shrink. Exercise is the main defence.',
    acts:['Exercise every day, mixing strength and cardio.','Eat enough protein, calcium and vitamin D.','Report pain or injuries early.']},
  whole:{name:'Whole body', keys:['temp','rad'],
    does:'Your body temperature and total radiation dose affect every organ.',
    space:'Radiation passes through the spacecraft and raises long-term cancer risk. Heat also builds up more easily because warm air does not rise in weightlessness.',
    acts:['Rest and cool down if your temperature rises.','Shelter in the best-shielded area during solar storms.','Keep a record of your radiation dose.']}
};
const REGION_ORDER = ['brain','eyes','lungs','heart','gut','bones','whole'];
function regionStatus(a,key){
  const r = REGIONS[key];
  return r.keys.map(id=>stat(a,id)).reduce(worst,'ok');
}

const HAZARDS = [
  {n:'Space radiation', what:'On Earth, the atmosphere and magnetic field shield us from deep-space radiation. In space, astronauts are hit by galactic cosmic rays and solar particle events. These high-energy particles pass through spacecraft hulls, human tissue and DNA.', body:'This cell damage raises lifetime cancer risk. It can also damage the central nervous system, leading to changes in thinking, poorer motor skills and earlier cataracts.', watch:['Total radiation dose from dosimeters','Changes in thinking and movement','Early signs of eye clouding (cataracts)']},
  {n:'Isolation and confinement', what:'Spacecraft are small, noisy and crowded. Astronauts live with the same few crew members for months or years, cut off from nature, loved ones and variety.', body:'Constant confinement causes stress, anxiety and low mood. The noisy artificial environment also disrupts body clocks, leading to long-term lack of sleep.', watch:['Sleep cycles and body clock','Team communication and friction','Mental health and mood']},
  {n:'Distance from Earth', what:'A mission to Mars means traveling tens of millions of miles. Radio signals take up to 20 minutes one way, so real-time conversation with Mission Control is impossible.', body:'Crews must act on their own. If a life-threatening emergency happens, quick evacuation to a hospital on Earth is impossible, so any serious illness becomes critical.', watch:['Onboard medical emergencies and protocols','Food nutrients breaking down over time','The crew\'s ability to solve problems alone']},
  {n:'Gravity changes', what:'On a Mars mission astronauts feel three gravity levels: weightlessness in transit, about a third of Earth gravity on Mars, and normal gravity back home.', body:'Without gravity pulling fluids down, fluids shift toward the head and press on the eyes, causing Spaceflight-Associated Neuro-ocular Syndrome (SANS). Bones thin and muscles waste because the body no longer carries its own weight.', watch:['Rate of bone density loss','Eye structure and pressure inside the head (SANS)','Heart and muscle fitness']},
  {n:'Hostile and closed environments', what:'A spacecraft is a closed artificial ecosystem. Everything astronauts breathe, drink and touch must be recycled, filtered and cleaned.', body:'If recycling systems fail, toxic gases like carbon dioxide can build up fast. A sealed, sterile environment can also weaken the immune system, making astronauts more open to dormant microbes.', watch:['Carbon dioxide levels','Air and water recycling performance','Stress markers and immune response']}
];
