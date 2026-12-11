// Sesiones de estudio – lógica de la aplicación
// Los datos se guardan en el navegador (localStorage).
'use strict';
{
const DEV_TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch(e){return'UTC'}})();
const ZONES=[['America/Havana','Cuba (La Habana)'],['America/Mexico_City','México'],['America/Bogota','Colombia'],['America/Lima','Perú'],['America/Caracas','Venezuela'],['America/Santo_Domingo','Rep. Dominicana'],['America/Santiago','Chile'],['America/Argentina/Buenos_Aires','Argentina'],['America/New_York','EE. UU. (Este)'],['America/Los_Angeles','EE. UU. (Pacífico)'],['Europe/Madrid','España'],['Atlantic/Canary','Canarias'],['Europe/London','Reino Unido'],['UTC','UTC']];
let TZ=DEV_TZ;try{const v=localStorage.getItem('estudio.tz');if(v){new Intl.DateTimeFormat('es',{timeZone:v});TZ=v}}catch(e){}
let zf;const mkF=()=>{zf=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})};mkF();
function zNow(){const p={};for(const x of zf.formatToParts(new Date()))p[x.type]=x.value;return new Date(+p.year,p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)}
const zName=z=>{const f=ZONES.find(x=>x[0]===z);return f?f[1]:z.split('/').pop().replace(/_/g,' ')};
const zOff=()=>{try{return new Intl.DateTimeFormat('es-ES',{timeZone:TZ,timeZoneName:'shortOffset'}).formatToParts(new Date()).find(x=>x.type==='timeZoneName').value}catch(e){return''}};

const KEY='estudio.v1',PAL=['#e4002b','#1f5fbf','#16865a','#b8650a','#7040b0','#0f8a99','#555'];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return addD(x,-((x.getDay()+6)%7))};
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const fmtH=min=>{const h=Math.floor(min/60),m=Math.round(min%60);return h?`${h} h${m?' '+m+' min':''}`:`${m} min`};
const uid=()=>Math.random().toString(36).slice(2,10);
const DAYS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MON=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

function sample(){
  const t=zNow(),d=n=>ymd(addD(t,n));
  const r=(o,sub,top,st,dur,done)=>({id:uid(),sub,top,date:d(o),start:st,dur,done:done??null});
  return [
    r(-3,'Matemáticas','Integrales por partes','17:00',60,55),
    r(-3,'Inglés','Phrasal verbs','19:00',30,30),
    r(-2,'Historia','Revolución francesa','16:30',50,62),
    r(-2,'Química','Estequiometría','18:30',45,null),
    r(-1,'Programación','Recursión y pilas','17:30',90,80),
    r(-1,'Matemáticas','Ejercicios de repaso','20:00',40,40),
    r(0,'Química','Estequiometría (recuperar)','17:00',45),
    r(0,'Inglés','Listening B2','19:30',30),
    r(1,'Historia','Imperio napoleónico','16:00',50),
    r(2,'Matemáticas','Series y sucesiones','10:00',75),
    r(3,'Programación','Árboles binarios','11:00',60),
    r(4,'Inglés','Simulacro de examen','18:00',90)
  ];
}
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.sessions))S={sessions:sample(),goal:10,timer:null};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let wk=monday(zNow());

const subjects=()=>[...new Set(S.sessions.map(s=>s.sub))].sort((a,b)=>a.localeCompare(b,'es'));
const color=sub=>{const k=subjects().indexOf(sub);return PAL[(k<0?0:k)%PAL.length]};
const status=s=>{if(s.done!=null)return'ok';const end=parse(s.date);end.setMinutes(toMin(s.start)+s.dur);return end<zNow()?'miss':'pen'};

// ---------- toast ----------
let tT,undoFn=null;
function toast(msg,bad,undo){$('tMsg').textContent=msg;const el=$('toast');el.classList.toggle('bad',!!bad);undoFn=undo||null;$('tUndo').hidden=!undo;el.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>el.classList.remove('on'),undo?6000:3200)}
$('tUndo').onclick=()=>{if(undoFn){undoFn();undoFn=null;$('toast').classList.remove('on')}};

// ---------- KPIs + progreso ----------
function weekStats(){
  const a=ymd(monday(zNow())),b=ymd(addD(monday(zNow()),6));
  const w=S.sessions.filter(s=>s.date>=a&&s.date<=b);
  return{w,done:w.reduce((t,s)=>t+(s.done||0),0),plan:w.reduce((t,s)=>t+s.dur,0)};
}
function renderStats(){
  const{w,done,plan}=weekStats(),goal=S.goal*60,today=ymd(zNow());
  const pend=S.sessions.filter(s=>s.date>=today&&status(s)==='pen').length;
  const fin=w.filter(s=>s.done!=null).length,due=w.filter(s=>status(s)!=='pen').length;
  $('kpis').innerHTML=[[fmtH(done),'Estudiado esta semana'],[pend,'Sesiones pendientes'],[due?Math.round(fin/due*100)+' %':'—','Sesiones cumplidas']].map(([v,l])=>`<div class="kpi"><span>${l}</span><b class="num">${v}</b></div>`).join('');
  $('pBig').textContent=(done/60).toFixed(1).replace('.',',')+' h';
  const pct=Math.min(100,done/goal*100);
  $('pSub').textContent=done>=goal?`¡Meta de ${S.goal} h cumplida!`:`de ${String(S.goal).replace('.',',')} h · faltan ${fmtH(goal-done)} · ${fmtH(plan)} planificadas`;
  $('pFill').style.width=pct+'%';$('pFill').classList.toggle('over',done>=goal);
  if(document.activeElement!==$('gIn'))$('gIn').value=S.goal;
  const by={};w.forEach(s=>{by[s.sub]??={d:0,p:0};by[s.sub].d+=s.done||0;by[s.sub].p+=s.dur});
  const rows=Object.entries(by).sort((a,b)=>b[1].d-a[1].d),mx=Math.max(1,...rows.map(([,v])=>Math.max(v.d,v.p)));
  $('bySub').innerHTML=rows.length?rows.map(([k,v])=>`<div class="sb"><span style="font-weight:700"><i style="display:inline-block;width:10px;height:10px;margin-right:8px;background:${color(k)}"></i>${esc(k)}</span><div class="bar"><b style="width:${v.p/mx*100}%"></b><i style="width:${v.d/mx*100}%;background:${color(k)}"></i></div><span class="num mut" style="font-size:14px">${fmtH(v.d)} / ${fmtH(v.p)}</span></div>`).join(''):'<p class="empty">Aún no hay sesiones esta semana.</p>';
}
$('gForm').onsubmit=e=>{e.preventDefault();const v=Number($('gIn').value);
  if(!$('gIn').value||isNaN(v)||v<1||v>80){$('gErr').textContent='Introduce una meta entre 1 y 80 horas.';return}
  $('gErr').textContent='';S.goal=Math.round(v*2)/2;save();renderStats();toast(`Meta semanal: ${String(S.goal).replace('.',',')} h`)};

// ---------- agenda ----------
function renderAgenda(){
  const end=addD(wk,6),today=ymd(zNow());
  $('wLbl').textContent=`${wk.getDate()} ${MON[wk.getMonth()]} – ${end.getDate()} ${MON[end.getMonth()]}`;
  let h='';
  for(let i=0;i<7;i++){
    const d=addD(wk,i),k=ymd(d),list=S.sessions.filter(s=>s.date===k).sort((a,b)=>a.start.localeCompare(b.start));
    h+=`<div class="day${k===today?' today':''}"><h3><span style="text-transform:capitalize">${DAYS[d.getDay()]} ${d.getDate()}</span>${k===today?'<span>· hoy</span>':''}</h3>`;
    h+=list.length?list.map(s=>{const st=status(s),tag=st==='ok'?`<span class="tag ok">Hecha · ${fmtH(s.done)}</span>`:st==='miss'?'<span class="tag miss">No realizada</span>':'<span class="tag pen">Pendiente</span>';
      const can=st!=='ok'&&k===today&&!(S.timer&&S.timer.started);
      return`<div class="ses"><div class="h num">${s.start}</div><div><div class="s"><i style="background:${color(s.sub)}"></i>${esc(s.sub)}</div><div class="d">${s.top?esc(s.top)+' · ':''}${fmtH(s.dur)} planificados</div></div><div class="acts">${tag}${can?`<button class="btn red" data-go="${s.id}">Estudiar ahora</button>`:''}<button class="btn ghost" data-del="${s.id}" aria-label="Eliminar sesión de ${esc(s.sub)} a las ${s.start}">Eliminar</button></div></div>`}).join(''):'<div class="empty">Sin sesiones.</div>';
    h+='</div>';
  }
  $('agenda').innerHTML=h;
}
$('agenda').onclick=e=>{
  const del=e.target.closest('[data-del]'),go=e.target.closest('[data-go]');
  if(del){const i=S.sessions.findIndex(s=>s.id===del.dataset.del);if(i<0)return;
    if(S.timer&&S.timer.sid===del.dataset.del){toast('Termina o descarta el cronómetro antes de eliminar esta sesión.',true);return}
    const x=S.sessions[i],dd=parse(x.date);
    ask({title:'¿Eliminar esta sesión?',body:`${x.sub}${x.top?' — '+x.top:''}\n${DAYS[dd.getDay()]} ${dd.getDate()} ${MON[dd.getMonth()]} a las ${x.start} · ${fmtH(x.dur)}`,
      note:(x.done!=null?`Se borrarán los ${fmtH(x.done)} que estudiaste. `:'')+'Podrás deshacerlo durante unos segundos.',ok:'Eliminar sesión'},()=>{
      const j=S.sessions.indexOf(x);if(j<0)return;S.sessions.splice(j,1);save();renderAll();
      toast(`Sesión de ${x.sub} eliminada`,false,()=>{S.sessions.splice(j,0,x);save();renderAll()})})}
  if(go){$('tSel').value=go.dataset.go;onSel();$('tt').scrollIntoView({behavior:'smooth',block:'start'})}
};
$('wPrev').onclick=()=>{wk=addD(wk,-7);renderAgenda()};
$('wNext').onclick=()=>{wk=addD(wk,7);renderAgenda()};
$('wNow').onclick=()=>{wk=monday(zNow());renderAgenda()};

// ---------- formulario ----------
const F=['fSub','fTop','fDate','fTime','fDur'];
function setErr(id,msg){const f=$(id).closest('.f');f.classList.toggle('bad',!!msg);f.querySelector('.err').textContent=msg||'';$(id).setAttribute('aria-invalid',!!msg)}
function validate(){
  const sub=$('fSub').value.trim(),date=$('fDate').value,time=$('fTime').value,dur=Number($('fDur').value),e={};
  const top=$('fTop').value.trim();
  if(!sub)e.fSub='Indica la materia.';else if(sub.length<2)e.fSub='Mínimo 2 caracteres.';else if(!/\p{L}/u.test(sub))e.fSub='Escribe la materia con letras (puedes añadir números, como «Inglés B2»), no solo números.';else if(!/^[\p{L}\p{N} .,'()&\/-]+$/u.test(sub))e.fSub='Usa solo letras, números y espacios.';
  if(top&&!/\p{L}/u.test(top))e.fTop='El tema debe incluir letras, no solo números.';
  if(!date)e.fDate='Elige una fecha.';
  if(!time)e.fTime='Elige una hora.';
  if(!$('fDur').value||isNaN(dur))e.fDur='Indica la duración.';else if(dur<15||dur>240)e.fDur='Entre 15 y 240 minutos.';else if(dur%5)e.fDur='Usa múltiplos de 5.';
  if(date&&time&&!e.fDate){const at=parse(date);at.setMinutes(toMin(time));if(at<zNow())e[date<ymd(zNow())?'fDate':'fTime']='No puedes agendar en el pasado.';
    else if(toMin(time)+(dur||0)>24*60)e.fTime='La sesión terminaría después de medianoche.'}
  if(!Object.keys(e).length){const a=toMin(time),b=a+dur,c=S.sessions.find(s=>s.date===date&&toMin(s.start)<b&&a<toMin(s.start)+s.dur);
    if(c)e.fTime=`Se solapa con ${c.sub} a las ${c.start}.`}
  F.forEach(id=>setErr(id,e[id]));return e;
}
$('form').onsubmit=ev=>{ev.preventDefault();const e=validate(),k=Object.keys(e);
  if(k.length){$(k[0]).focus();toast('Revisa los campos marcados.',true);return}
  const s={id:uid(),sub:$('fSub').value.trim().replace(/\s+/g,' '),top:$('fTop').value.trim(),date:$('fDate').value,start:$('fTime').value,dur:Number($('fDur').value),done:null};
  s.sub=s.sub[0].toUpperCase()+s.sub.slice(1);
  S.sessions.push(s);save();wk=monday(parse(s.date));renderAll();
  const d=parse(s.date);toast(`Agendada: ${s.sub}, ${DAYS[d.getDay()]} ${d.getDate()} a las ${s.start}`);
  $('fSub').value=$('fTop').value='';$('fTime').value='';
};
F.forEach(id=>$(id).addEventListener('input',()=>{if($(id).closest('.f').classList.contains('bad'))validate()}));

// ---------- cronómetro ----------
let tick=null;
const elapsed=()=>{const t=S.timer;return t?t.acc+(t.started?Date.now()-t.started:0):0};
function curSession(){return S.timer&&S.timer.sid?S.sessions.find(s=>s.id===S.timer.sid):null}
function renderSelect(){
  const today=ymd(zNow()),opts=S.sessions.filter(s=>s.date===today&&s.done==null).sort((a,b)=>a.start.localeCompare(b.start));
  const cur=S.timer?(S.timer.sid||'free'):$('tSel').value;
  $('tSel').innerHTML=(opts.length?opts.map(s=>`<option value="${s.id}">${s.start} · ${esc(s.sub)} (${s.dur} min)</option>`).join(''):'')+'<option value="free">Sesión libre (sin agendar)</option>';
  $('tSel').value=[...$('tSel').options].some(o=>o.value===cur)?cur:$('tSel').options[0].value;
  $('subs').innerHTML=subjects().map(s=>`<option value="${esc(s)}">`).join('');
  onSel(true);
}
function onSel(quiet){
  const free=$('tSel').value==='free';$('freeBox').hidden=!free;
  if(!quiet)$('tErr').textContent='';renderTimer();
}
$('tSel').onchange=()=>onSel();
function renderTimer(){
  const ms=elapsed(),t=S.timer,run=!!(t&&t.started),sec=Math.floor(ms/1000);
  $('clock').textContent=`${pad(Math.floor(sec/3600))}:${pad(Math.floor(sec/60)%60)}:${pad(sec%60)}`;
  $('clock').classList.toggle('run',run);
  const sid=t?t.sid:($('tSel').value==='free'?null:$('tSel').value),s=sid?S.sessions.find(x=>x.id===sid):null;
  const plan=s?s.dur*60:0,pct=plan?Math.min(100,sec/plan*100):0;
  $('fill').style.width=(s?pct:0)+'%';$('fill').classList.toggle('over',plan&&sec>=plan);
  $('tGoal').textContent=s?`Meta: ${fmtH(s.dur)}`:'';
  $('tLeft').textContent=!s?(t?`${t.sub||'Sesión libre'} · ${run?'en marcha':'en pausa'}`:'Sesión libre: el tiempo se guardará al terminar'):sec>=plan?`¡Meta alcanzada! +${fmtH(Math.floor((sec-plan)/60))}`:`Quedan ${fmtH(Math.ceil((plan-sec)/60))}${t&&!run?' · en pausa':''}`;
  $('bStart').textContent=run?'Pausar':t?'Reanudar':'Iniciar';
  $('bStop').disabled=!t;$('bReset').disabled=!t;$('tSel').disabled=!!t;$('tSub').disabled=!!t;
  document.title=run?`${$('clock').textContent} · Estudiando`:'Sesiones de estudio';
}
function loop(on){clearInterval(tick);tick=on?setInterval(renderTimer,1000):null}
$('bStart').onclick=()=>{
  if(S.timer){const t=S.timer;if(t.started){t.acc+=Date.now()-t.started;t.started=null}else t.started=Date.now();save();loop(!!t.started);renderTimer();renderAgenda();return}
  const free=$('tSel').value==='free',sub=$('tSub').value.trim();
  if(free&&(sub.length<2||!/\p{L}/u.test(sub))){$('tErr').textContent=sub.length<2?'Escribe la materia (mínimo 2 caracteres).':'La materia debe incluir letras, no solo números.';$('tSub').focus();return}
  $('tErr').textContent='';
  S.timer={sid:free?null:$('tSel').value,sub:free?sub[0].toUpperCase()+sub.slice(1):null,started:Date.now(),acc:0,at:zNow().toTimeString().slice(0,5)};
  save();loop(true);renderTimer();renderAgenda();
};
$('bStop').onclick=()=>{
  const min=Math.round(elapsed()/60000),t=S.timer;
  if(min<1){toast('Llevas menos de 1 minuto: sigue un poco o descarta.',true);return}
  if(t.sid){const s=curSession();if(s)s.done=min;toast(`Guardado: ${fmtH(min)} de ${s?s.sub:'estudio'}`)}
  else{const st=t.at,mins=Math.max(15,Math.ceil(min/5)*5);S.sessions.push({id:uid(),sub:t.sub,top:'Sesión libre',date:ymd(new Date(zNow()-elapsed())),start:st,dur:mins,done:min});toast(`Guardado: ${fmtH(min)} de ${t.sub}`)}
  S.timer=null;save();loop(false);$('tSub').value='';renderAll();
};
const dlg=$('dlg');let dlgFn=null;
function ask(o,fn){$('dTitle').textContent=o.title;$('dBody').textContent=o.body;$('dNote').textContent=o.note||'';$('dOk').textContent=o.ok;dlgFn=fn;
  try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}$('dNo').focus()}
$('dNo').onclick=()=>{dlgFn=null;dlg.close()};
$('dOk').onclick=()=>{const f=dlgFn;dlgFn=null;dlg.close();if(f)f()};
dlg.addEventListener('click',e=>{if(e.target===dlg){dlgFn=null;dlg.close()}});
$('bReset').onclick=()=>{const prev=S.timer;S.timer=null;save();loop(false);renderAll();
  toast('Cronómetro descartado',false,()=>{S.timer=prev;save();loop(!!prev.started);renderAll()})};

function renderAll(){renderSelect();renderAgenda();renderStats()}
renderAll();
const fdate=n=>`${DAYS[n.getDay()][0].toUpperCase()+DAYS[n.getDay()].slice(1)}, ${n.getDate()} de ${['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][n.getMonth()]}`;
let lastDay=ymd(zNow());
function clk(){const n=zNow();$('cuDate').textContent=fdate(n);$('cuTime').textContent=`${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
  const d=ymd(n);if(d!==lastDay){lastDay=d;renderAll()}}
function tzUI(){const list=ZONES.some(z=>z[0]===DEV_TZ)?ZONES:[[DEV_TZ,zName(DEV_TZ)],...ZONES];
  $('tzSel').innerHTML=list.map(([z,l])=>`<option value="${esc(z)}">${esc(l)}${z===DEV_TZ?' (auto)':''}</option>`).join('');
  if(![...$('tzSel').options].some(o=>o.value===TZ))$('tzSel').insertAdjacentHTML('afterbegin',`<option value="${esc(TZ)}">${esc(zName(TZ))}</option>`);
  $('tzSel').value=TZ;$('tzNote').textContent=`Fecha y hora en la zona de ${zName(TZ)} (${zOff()}).`;$('fDate').min=ymd(zNow())}
$('tzSel').onchange=()=>{TZ=$('tzSel').value;mkF();try{localStorage.setItem('estudio.tz',TZ)}catch(e){}
  lastDay=ymd(zNow());wk=monday(zNow());tzUI();clk();renderAll();if($('fDate').value&&$('fDate').value<ymd(zNow()))$('fDate').value=ymd(zNow());
  toast(`Zona horaria: ${zName(TZ)} (${zOff()})`)};
tzUI();clk();setInterval(clk,1000);
if(S.timer&&S.timer.started)loop(true);
$('fDate').min=ymd(zNow());$('fDate').value=ymd(zNow());
}
