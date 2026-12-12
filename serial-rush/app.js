'use strict';
// Audio uses the same mix as the previous demo, independently of its game loop.
const Game = Battle;
const voices = {kill:'enemyDie', coin:'gem', page:'pickup', burst:'nova', level:'levelup', intro:'chest', evolve:'chest', select:'uiClick', boss:'bossWarn', over:'death'};
window.fx = name => AudioFX.sfx(voices[name] || name, Battle.combo || 0);
const $ = id => document.getElementById(id);
const field = $('field'), ctx = field.getContext('2d', {alpha:false});
const preview = $('preview').firstElementChild.getContext('2d');
const keys = new Set();
const panels = ['home','choice','break','enemies','finish'];
let screen = 'home', beforeTree, beforeEnemies, creature, previewTime, selectedWeapon;
let active = false, speed = 1, loaded = false, pointer = null, dx=0, dy=0, evade=false;
let prior = 0, lastTime = -1, needsPaint = true;
const timeText = t => `${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function resetTouch() {
  pointer = null; dx=dy=0; evade=false;
  $('stick').classList.remove('on');
  $('stick').removeAttribute('style');
  $('stick').firstElementChild.removeAttribute('style');
}
function setScreen(next) {
  screen = document.body.dataset.screen = next;
  for (const id of panels) $(id).hidden = next !== id;
  $('hud').hidden = next !== 'play';
  Battle.state = next === 'choice' || next === 'tree' ? 'levelup' : next === 'play' ? 'play' : 'pause';
  if (next !== 'play') { keys.clear(); resetTouch(); }
  if (next === 'play') { AudioFX.resumeCtx(); Music.start(); prior=performance.now(); }
  if (next === 'break' || next === 'finish' || next === 'home') Music.stop();
  if (next === 'home') active = false;
  needsPaint = true;
}
function slots() {
  const list = ITEMS.filter(v => levels[v.id]);
  const icon = (v, badge=false) => {
    const level = levels[v.id], evolved = level === 3;
    return `<span data-id="${v.id}" class="${evolved?'evolved':''}">${iconHTML(v.icon + (evolved ? 12 : 0))}${badge ? `<b>${evolved?'★':level}</b>` : ''}</span>`;
  };
  $('held').innerHTML = $('collected').innerHTML = list.map(v=>icon(v)).join('');
  const count = W < 360 ? 3 : W < 600 ? 4 : 6;
  const shown = list.slice(0,count);
  const latest = list.find(v=>v.id===selectedWeapon);
  if (latest && !shown.includes(latest)) shown[count-1]=latest;
  $('gear').innerHTML = shown.map(v=>icon(v,true)).join('') + `<i>${points ? '+'+points : list.length>count ? '+'+(list.length-count) : '트리'}</i>`;
}
function openTree(id) {
  if (!['home','play','choice','break'].includes(screen)) return;
  beforeTree = screen;
  setScreen('tree'); Tree.open(id || selectedWeapon || 'bolt');
  fx('select');
}
window.leaveTree = () => {
  selectedWeapon = Tree.selectedId;
  Tree.close(); slots();
  setScreen(beforeTree==='choice' ? 'play' : beforeTree);
};
function showCreature(kind) {
  creature=kind;previewTime=performance.now();
  for (const button of $('creatures').children) button.setAttribute('aria-pressed',String(button.dataset.kind===kind));
  $('danger').textContent = {deer:'직선 돌진  ·  옆으로 회피',writer:'부채꼴 원고  ·  멀리서 틈새로',patron:'연속 코인  ·  한 방향으로 이동'}[kind];
}
window.showEnemies = () => {
  beforeEnemies = screen;
  if (screen==='tree') Tree.close();
  showCreature('deer');setScreen('enemies');
};
function exitEnemies() {
  setScreen(beforeEnemies);
  if (beforeEnemies==='tree') Tree.open();
}
function choices() {
  const pool = ITEMS.filter(v => canBuy(v.id));
  // Always offer a possible evolution or the next step of a chosen branch.
  const branch = ITEMS.find(v=>v.id===selectedWeapon)?.branch;
  const first = pool.find(v=>levels[v.id]===2) || pool.find(v=>v.id===selectedWeapon) || pool.find(v=>v.branch===branch) || pool.find(v=>levels[v.id]===1);
  if (first) pool.splice(pool.indexOf(first),1);
  const picks = first ? [first] : [];
  while (pool.length && picks.length<3) picks.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  $('picks').innerHTML = picks.map(v=>{
    const n = levels[v.id], evolve=n===2;
    return `<button data-id="${v.id}" class="${evolve?'rare':''}"><span class="picFrame">${iconHTML(v.icon+(evolve?12:0))}</span><b>${evolve?v.evo:v.name}</b><em>${['신규','Ⅰ → Ⅱ','진화'][n]}</em><small>${evolve?v.plus:v.hint}</small></button>`;
  }).join('');
  setScreen('choice');
}
window.earn = (n=1) => {
  let left = -points;
  for (const v of ITEMS) left += 3-levels[v.id];
  if (left<=0) return;
  window.points += Math.min(left,n);
  fx('level'); choices();
};
function pick(id) {
  if (screen!=='choice' || !buy(id)) return;
  selectedWeapon=id;slots();
  if (points) choices(); else setScreen('play');
}
function start() {
  if (!loaded) return;
  AudioFX.ensure(); Music.stop();
  newLoadout();Battle.reset();active=true;lastTime=-1;selectedWeapon='bolt';
  slots();setScreen('play');fx('intro');
}
function end(win) {
  setScreen('finish');fx(win?'win':'over');
  $('ending').textContent = win?'연참 성공!':'연재 중단';
  $('record').textContent = `${timeText(Battle.time)}  ·  Lv.${Battle.level}  ·  ${Battle.kills} 처치`;
  slots();
}
function setSpeed(v) {
  speed = v; $('speed').textContent=`${v}×`;
  $('speed').classList.toggle('active',v>1);fx('select');
}
function muteButtons() {
  for (const b of document.querySelectorAll('.sound')) b.textContent=AudioFX.muted?'소리 끔':'소리 켬';
}
function text(el,s) { if (el.textContent!==s) el.textContent=s; }
function hud() {
  const g=Battle;
  const now = Math.floor(g.time);
  if (now!==lastTime) {lastTime=now;$('clock').textContent=timeText(now)}
  $('hp').style.transform=`scaleX(${Math.max(0,g.hp/g.maxHp)})`;
  $('xp').firstElementChild.style.transform=`scaleX(${Math.min(1,g.xp/g.next)})`;
  text($('lv'),`Lv.${g.level}`);
  $('vignette').style.opacity=g.hurt;
  $('dash').disabled=g.dash>0;
  if (g.dash>0) text($('dash').lastElementChild,g.dash.toFixed(1));
  $('chain').hidden=g.combo<5 && g.frenzy<=0;
  if (!$('chain').hidden) {
    text($('chain'),g.frenzy>0 ? `연참! ${Math.ceil(g.frenzy)}` : `×${g.combo}`);
    $('chain').classList.toggle('hot',g.frenzy>0);
  }
  Music.intensity=g.frenzy>0?3:g.time>=90?2:1;
  $('boss').hidden=!g.boss;
  if (g.boss) {
    text($('boss').firstElementChild,g.boss.name);
    $('boss').querySelector('i').style.transform=`scaleX(${Math.max(0,g.boss.hp/g.boss.maxHp)})`;
  }
}
function resize() {
  window.W=innerWidth;window.H=innerHeight;
  const dpr=Math.min(1.75,devicePixelRatio);
  field.width=Math.round(W*dpr);field.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);needsPaint=true;
  resetTouch();slots();
}
function paint() {
  const g=Battle;
  if (!active) { Art.floor(ctx,W,H,0,0,true);return; }
  const x=g.camX+(Math.random()-.5)*g.shake, y=g.camY+(Math.random()-.5)*g.shake;
  Art.floor(ctx,W,H,x,y);
  ctx.save();ctx.translate(W/2-x,H/2-y);g.draw(ctx);ctx.restore();hud();
}
function frame(t) {
  const elapsed = Math.min(.067,Math.max(0,(t-prior)/1000));prior=t;
  if (screen==='play') {
    let x=dx+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    let y=dy+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    const len=Math.max(1,Math.hypot(x,y));
    let left=elapsed*speed;
    while(left>0 && screen==='play') {
      const dt=Math.min(1/60,left);
      Battle.step(dt,x/len,y/len,evade);evade=false;left-=dt;
      if (Battle.result) end(Battle.result==='win');
    }
    needsPaint=true;
  }
  if (needsPaint) {paint();needsPaint=false;}
  if (screen==='enemies') Art.preview(preview,creature,(t-previewTime)/1000);
  requestAnimationFrame(frame);
}
function move(e) {
  if (!pointer || e.pointerId!==pointer.id) return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y,d=Math.hypot(x,y);
  const k=d<5?0:1/Math.max(32,d);
  dx=x*k;dy=y*k;
  $('stick').firstElementChild.style.transform=`translate(${dx*29}px,${dy*29}px)`;
}
field.onpointerdown=e=>{
  if (screen!=='play'||pointer||e.button!==0) return;
  const stick=$('stick'),r=stick.getBoundingClientRect();
  let x=r.x+r.width/2,y=r.y+r.height/2;
  if (!r.width || Math.hypot(e.clientX-x,e.clientY-y)>r.width*.65) {x=e.clientX;y=e.clientY;}
  pointer={id:e.pointerId,x,y};field.setPointerCapture(e.pointerId);
  stick.classList.add('on');stick.style.left=`${x-stick.offsetWidth/2}px`;stick.style.top=`${y-stick.offsetHeight/2}px`;move(e);
};
field.onpointermove=move;
field.onlostpointercapture=field.onpointerup=field.onpointercancel=e=>{if (e.pointerId===pointer?.id) resetTouch()};
$('dash').onpointerdown=e=>{e.preventDefault();if (screen==='play' && Battle.dash<=0) evade=true;};
$('dash').onclick=e=>{if(!e.detail) evade=true};
$('start').onclick=$('retry').onclick=start;
$('speed').onclick=()=>setSpeed(speed%3+1);
$('pause').onclick=()=>setScreen('break');$('resume').onclick=()=>setScreen('play');
$('giveUp').onclick=()=>end(false);
$('backHome').onclick=()=>{newLoadout();selectedWeapon='bolt';setScreen('home')};
$('gear').onclick=e=>openTree(e.target.closest('[data-id]')?.dataset.id);
$('mapChoice').onclick=$('mapBreak').onclick=$('mapHome').onclick=()=>openTree();
$('enemyHome').onclick=$('enemyBreak').onclick=showEnemies;$('enemyBack').onclick=exitEnemies;
$('creatures').onclick=e=>{const b=e.target.closest('button');if(b)showCreature(b.dataset.kind)};
$('picks').onclick=e=>{const b=e.target.closest('button');if(b)pick(b.dataset.id)};
for (const b of document.querySelectorAll('.sound')) b.onclick=()=>{AudioFX.ensure();AudioFX.toggleMute();muteButtons();fx('select')};
addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing) return;
  if(screen==='play') {
    if (e.code.startsWith('Arrow')||e.code==='Space') e.preventDefault();
    keys.add(e.code);
  }
  if(e.repeat) return;
  if(e.code==='Escape' || e.code==='KeyP') {
    if (screen==='play') setScreen('break');else if(screen==='break')setScreen('play');else if(screen==='tree')leaveTree();else if(screen==='enemies')exitEnemies();
  } else if(e.code==='KeyT') {
    if(screen==='tree')leaveTree();else openTree();
  } else if(screen==='play') {
    if (e.code==='Space')evade=true;
    if (/^Digit[123]$/.test(e.code))setSpeed(Number(e.code.slice(-1)));
  } else if(screen==='choice' && /^Digit[123]$/.test(e.code)) $('picks').children[+e.code.slice(-1)-1]?.click();
  else if(screen==='home' && e.code==='Enter' && e.target===document.body)start();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(screen==='play')setScreen('break')});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(screen==='play')setScreen('break');AudioFX.suspendCtx()}
  else if(screen!=='break')AudioFX.resumeCtx();
});
addEventListener('resize',resize);
AudioFX.applyPersistedMute();muteButtons();resize();
Art.load().then(()=>{
  loaded=true;$('start').disabled=false;$('start').textContent='게임 시작';requestAnimationFrame(frame);
}).catch(error=>{console.error(error);$('start').disabled=false;$('start').textContent='다시 불러오기';$('start').onclick=()=>location.reload()});
