(() => {
  'use strict';
  const B = window.Battle = { reset, step, draw };
  const TAU = Math.PI * 2;
  const { sin, cos, min, max, abs, random, atan2, hypot } = Math;
  const bosses = [
    [60, 'deer', '고라니 대장', 1750],
    [210, 'writer', '마감 직전 작가쨩', 4500],
    [420, 'patron', '후원왕 메타쨩', 10900],
    [600, 'writer', '최종화 작가쨩', 19000]
  ];
  const mobs = [], bullets = [], drops = [], fields = [], effects = [];
  const sky = '#57ebff', gold = '#ffcd58', pink = '#ff6992', lilac = '#c79aff';
  let x, y, face, walk, run, penPose, penFace, dirX, dirY, dashTime, safe, streak, earned, stage;
  let herdTime, writerTime, patronTime, cooldown, orbitAngle, rewind, recovery, soundTime;
  let savedX, savedY;
  const sq = n => n * n;
  const dist = (a, b, e) => sq(a - e.x) + sq(b - e.y);
  const visible = (a, b, pad = 48) => abs(a - x) < W / 2 + pad && abs(b - y) < H / 2 + pad;
  const between = (a, b) => a + random() * (b - a);
  const scaled = () => min(1, B.time / 600);
  const heroSize = () => W > H ? 51 : 56;

  function reset() {
    Object.assign(B, { camX: 0, camY: 0, shake: 0, hp: 100, maxHp: 100, xp: 0, next: 12,
      level: 1, time: 0, kills: 0, combo: 0, frenzy: 0, dash: 0, dashMax: 2.2, hurt: 0,
      boss: null, result: '' });
    mobs.length = bullets.length = drops.length = fields.length = effects.length = 0;
    x = y = dirY = walk = run = dashTime = streak = stage = orbitAngle = rewind = recovery = soundTime = 0;
    face = dirX = earned = 1;
    penPose = 0;
    safe = 0.9;
    herdTime = 0.8;
    writerTime = 5;
    patronTime = 7;
    cooldown = {};
    const rx = min(W * 0.39, 380), ry = min(H * 0.38, 315);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      if (i !== 2 && i !== 8) herd(cos(a) * rx, sin(a) * ry, 3 + i % 3, i === 0);
      const r = between(0.76, 1.1);
      drop('xp', cos(a + 0.18) * rx * r, sin(a + 0.18) * ry * r, 1);
    }
    spawn('writer', -rx * 0.66, -ry * 0.65);
    spawn('patron', rx * 0.66, ry * 0.65);
  }

  function spawn(kind, a, b, boss = null) {
    const deer = kind === 'deer', power = scaled();
    const size = boss ? 104 + stage * 6 : deer ? between(27, 33) : between(48, 53);
    const hp = boss ? boss[3] : Math.ceil((12 + 128 * power + 75 * power * power) * (deer ? 1 : 6));
    const e = { kind, x: a, y: b, size, r: size * (deer ? 0.33 : 0.35), hp, maxHp: hp,
      speed: (deer ? between(62, 91) : between(60, 80)) + 84 * power, phase: random(),
      clock: between(0.55, 1.65), boss: boss ? stage : 0, face: a < x ? 1 : -1,
      charge: 0, warning: 0, runner: false, volley: 0, coins: 0, seq: 0, flash: 0,
      mark: 0, mute: 0, weak: 0, tab: 0 };
    if (boss) { e.name = boss[2]; B.boss = e; }
    mobs.push(e);
    return e;
  }

  function herd(a, b, n, charge) {
    const angle = random() * TAU;
    for (let i = 0; i < n; i++) {
      const r = i ? 30 * Math.sqrt(i) : 0, t = angle + i * 2.4;
      const e = spawn('deer', a + r * cos(t), b + r * sin(t));
      e.runner = charge && (i === 0 || (i === 2 && B.time > 30));
      if (e.runner) e.clock = i ? 0.57 : 0.16;
    }
  }

  function edge(kind, boss) {
    const angle = random() < 0.55 && run ? atan2(dirY, dirX) + between(-1, 1) : random() * TAU;
    const u = cos(angle), v = sin(angle);
    const d = min((W / 2 + 65) / abs(u), (H / 2 + 65) / abs(v));
    const a = x + d * u, b = y + d * v;
    if (!kind) herd(a, b, 3 + Math.floor(random() * 3 + scaled() * 3), random() < 0.6);
    else spawn(kind, a, b, boss);
  }

  function waves(dt) {
    if (!B.boss && stage < bosses.length && B.time >= bosses[stage][0]) {
      const boss = bosses[stage++];
      edge(boss[1], boss);
      fx('boss');
    }
    const cap = 64 + min(54, W * H / 18000) + 68 * scaled();
    if ((herdTime -= dt) <= 0 && mobs.length < cap) {
      edge();
      herdTime = (0.74 - scaled() * 0.44) * (B.boss ? 1.12 : 1);
    }
    if ((writerTime -= dt) <= 0) { edge('writer'); writerTime = 4.2 - 2.4 * scaled(); }
    if ((patronTime -= dt) <= 0) { edge('patron'); patronTime = 5.4 - 3.3 * scaled(); }
  }

  function effect(kind, a, b, color, life, r, text) {
    if (effects.length < 215 && visible(a, b, r + 10)) {
      effects.push({ kind, x: a, y: b, color, life, max: life, r, text });
    }
  }
  function label(a, b, text, color, big = false) {
    effect('text', a, b, color, big ? 0.82 : 0.47, big ? 17 : 13, text);
  }
  function drop(kind, a, b, value) {
    drops.push({ kind, x: a, y: b, value, pull: false, phase: random() * TAU });
  }
  function hit(e, damage, color) {
    if (e.hp <= 0) return;
    const crit = random() < (B.frenzy ? 0.32 : 0.105);
    const n = Math.round(damage * (1 + 0.012 * (B.level - 1)) * (crit ? 1.8 : 1) * (e.weak > 0 ? 1.35 : 1));
    e.hp -= n;
    if (e.flash <= 0 || crit) {
      effect('spark', e.x, e.y, color, 0.2, 16);
      label(e.x + between(-8, 8), e.y - e.r, crit ? n + '!' : n, crit ? gold : '#fff8e8', crit);
      if (soundTime <= 0) { fx(crit ? 'crit' : e.hp <= 0 ? 'kill' : 'hit'); soundTime = 0.065; }
    }
    e.flash = 0.1;
    if (e.hp > 0) return;
    effect('knockout', e.x, e.y, null, 0.18, e.size, e);
    B.kills++;
    B.combo++;
    streak = 3;
    if (B.combo % 50 === 0) {
      B.frenzy = 5;
      label(x, y - 38, '연참 모드!', gold, true);
      effect('ring', x, y, gold, 0.55, 180);
      fx('burst');
    }
    if (e.boss) {
      B.boss = null;
      B.shake = 8;
      effect('ring', e.x, e.y, gold, 0.65, 190);
      for (const p of bullets) if (p.hostile) p.life = 0;
      if (e.boss === bosses.length) B.result = 'win';
      else { drop('seal', e.x, e.y, 1); drop('coffee', e.x + 23, e.y + 12, 30); }
    }
    const loot = random();
    if (loot < 0.001 && earned < 36 && B.time > 8) drop('seal', e.x, e.y, 1);
    else if (loot < 0.006 && B.hp < B.maxHp) drop('coffee', e.x, e.y, 14);
    else if (earned < 36) drop('xp', e.x, e.y, e.kind === 'deer' ? 1 : 4);
  }

  function hurt(n) {
    if (safe > 0 || B.result) return;
    B.hp = max(0, B.hp - n);
    safe = 0.64;
    B.hurt = 1;
    B.shake = 5;
    label(x, y - 32, '−' + n, pink, true);
    fx('hurt');
    if (!B.hp) B.result = 'over';
    else if (levels.timerift === 3 && !rewind && fields.some(f => f.kind === 'rift' && dist(x, y, f) < sq(f.r))) {
      rewind = 0.5;
      savedX = x; savedY = y;
      recovery = n;
    }
  }

  function collect(dt) {
    let points = 0;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const range = hypot(x - d.x, y - d.y);
      if (range < (B.frenzy ? 305 : d.kind === 'xp' ? 128 : 170)) d.pull = true;
      if (!d.pull) {
        if (!visible(d.x, d.y, 740)) drops.splice(i, 1);
        continue;
      }
      if (range > 20) {
        const k = min(1, dt * 540 / range);
        d.x += (x - d.x) * k;
        d.y += (y - d.y) * k;
        continue;
      }
      drops.splice(i, 1);
      if (d.kind === 'coffee') {
        B.hp = min(B.maxHp, B.hp + d.value);
        label(x, y - 30, '+' + d.value, '#68ffab', true);
        fx('coin');
      } else if (earned < 36) {
        if (d.kind === 'seal') { points++; earned++; label(x, y - 30, '미공개 원고 +1', gold, true); }
        else {
          B.xp += d.value;
          if (B.xp >= B.next) {
            B.xp -= B.next;
            B.level++;
            B.next = 8 + Math.floor(B.level * 3.3 + B.level * B.level * 0.19);
            points++;
            earned++;
          }
          if (soundTime <= 0) { fx('page'); soundTime = 0.075; }
        }
      }
    }
    if (earned === 36) B.xp = B.next;
    if (points && !B.result) window.earn(points);
  }

  function nearest(a, b, radius, skip) {
    let found = null, best = radius * radius;
    for (const e of mobs) {
      if (e.hp <= 0 || e === skip || skip instanceof Set && skip.has(e)) continue;
      const d = dist(a, b, e);
      if (d < best) { found = e; best = d; }
    }
    return found;
  }
  function blast(a, b, r, damage, color) {
    effect('ring', a, b, color, 0.34, r);
    for (const e of mobs) if (dist(a, b, e) <= sq(r + e.r)) hit(e, damage, color);
  }
  function link(a, b, target, damage, color) {
    if (!target) return;
    effect('link', a, b, color, 0.19, 190, { x: target.x, y: target.y });
    hit(target, damage, color);
  }
  function shot(kind, a, b, angle, speed, damage, hostile = false) {
    const p = { kind, x: a, y: b, angle, speed, damage, hostile, life: hostile ? 5.5 : 1.4,
      target: null, left: 0, split: false, visited: null };
    bullets.push(p);
    return p;
  }
  function sendCoin(a, b, target, damage, left, split) {
    const p = shot('bounce', a, b, atan2(target.y - b, target.x - a), 610, damage);
    p.target = target;
    p.visited = new Set();
    p.left = left;
    p.split = split;
  }
  function moveShots(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const p = bullets[i];
      if ((p.life -= dt) <= 0 || !visible(p.x, p.y, 185)) { bullets.splice(i, 1); continue; }
      const speed = dt * p.speed * (p.hostile ? slowAt(p) : 1);
      if (p.target) {
        if (p.target.hp <= 0) p.target = nearest(p.x, p.y, 245, p.visited);
        if (p.target) p.angle = atan2(p.target.y - p.y, p.target.x - p.x);
      }
      p.x += cos(p.angle) * speed;
      p.y += sin(p.angle) * speed;
      if (p.hostile) {
        if (dist(x, y, p) < sq(16)) { hurt(p.damage); p.life = 0; }
        continue;
      }
      for (const e of mobs) {
        if (e.hp <= 0 || dist(p.x, p.y, e) > sq(e.r + 6) || p.visited?.has(e)) continue;
        const bounce = p.kind === 'bounce';
        hit(e, p.damage, bounce ? gold : p.kind === 'pen' ? lilac : sky);
        if (p.left-- <= 0) { p.life = 0; break; }
        p.visited.add(e);
        p.target = nearest(p.x, p.y, bounce ? 235 : 170, p.visited);
        if (bounce) {
          if (!p.target) { p.life = 0; break; }
          p.damage *= 1.23;
          p.life = 1;
          if (p.split) {
            const other = nearest(p.x, p.y, 235, new Set([...p.visited, p.target]));
            if (other) {
              sendCoin(p.x, p.y, other, p.damage, 3, false);
              bullets[bullets.length - 1].visited.add(e);
            }
            p.split = false;
          }
        }
        break;
      }
    }
  }

  function field(kind, a, b, r, life, level) {
    fields.push({ kind, x: a, y: b, r, life, max: life, level, tick: 0 });
  }
  function slowAt(obj) {
    for (const f of fields) {
      if ((f.kind === 'rift' || f.kind === 'slow') && dist(obj.x, obj.y, f) < sq(f.r)) return 0.42;
    }
    return 1;
  }
  function moveFields(dt) {
    for (let i = fields.length - 1; i >= 0; i--) {
      const f = fields[i], l = f.level;
      f.life -= dt;
      if (f.kind === 'rift') { f.x = x; f.y = y; }
      if (f.kind === 'cover' && (f.tick -= dt) <= 0) {
        f.tick = 0.36;
        for (const e of mobs) if (dist(f.x, f.y, e) < sq(f.r + e.r)) {
          if (l === 3) e.weak = 0.68;
          hit(e, 6 + 5 * l, '#6fffb5');
        }
      }
      if (f.life > 0) continue;
      fields.splice(i, 1);
      if (f.kind === 'comment') {
        blast(f.x, f.y, f.r, 22 + 9 * l, sky);
        if (l === 3) {
          const reply = nearest(f.x, f.y, 180);
          if (reply) {
            link(f.x, f.y, reply, 16, sky);
            blast(reply.x, reply.y, 38, 23, sky);
          }
        }
      } else if (f.kind === 'mine') {
        blast(f.x, f.y, f.r, 48 + 26 * l, gold);
        if (l === 3) field('slow', f.x, f.y, f.r, 2.5, l);
        B.shake = max(2.6, B.shake);
        fx('burst');
      } else if (f.kind === 'echo') blast(x, y, f.r, 57, gold);
    }
  }

  function ready(id, dt, period) {
    if (!levels[id]) return false;
    cooldown[id] = (cooldown[id] || 0) - dt;
    if (cooldown[id] > 0) return false;
    cooldown[id] = period;
    return true;
  }
  function tabs() { return levels.orbit === 3 ? 6 : levels.orbit + 1; }
  function orbitRadius(i) { return i >= 3 ? 96 : 53 + 6 * levels.orbit; }
  function tabAngle(i) {
    return i >= 3 ? -orbitAngle + i * TAU / 3 : orbitAngle + i * TAU / min(tabs(), 3);
  }
  function droneX(i) { return x + (i ? 1 : -1) * (35 + sin(B.time * 3) * 6); }
  function droneY() { return y - 26 + cos(B.time * 4) * 6; }
  function weapons(dt) {
    const L = window.levels;
    const fast = dt * (B.frenzy ? 1.55 : 1);
    orbitAngle += fast * 4.3;
    if (L.orbit) {
      for (let i = 0; i < tabs(); i++) {
        const a = tabAngle(i), r = orbitRadius(i), tx = x + r * cos(a), ty = y + r * sin(a);
        for (const e of mobs) if (e.tab <= 0 && dist(tx, ty, e) < sq(12 + e.r)) {
          hit(e, 15 + 9 * L.orbit, lilac); e.tab = 0.16;
          if (!e.boss && e.warning <= 0 && e.charge <= 0) {
            e.x += 16 * cos(a); e.y += 16 * sin(a);
          }
        }
      }
    }
    const aim = nearest(x, y, max(350, min(640, W * 0.6)));
    if (!aim) return;
    const angle = atan2(aim.y - y, aim.x - x);
    if (ready('bolt', fast, 0.285 - L.bolt * 0.033)) {
      penPose = 0.085;
      penFace = aim.x < x ? -1 : 1;
      for (let i = 0; i < (L.bolt === 3 ? 3 : 1); i++) {
        const s = i === 0 ? 0 : i === 1 ? -1 : 1;
        const p = shot('pen', x - s * 15 * sin(angle), y + s * 15 * cos(angle), angle, 565, 12 + 5 * L.bolt);
        p.target = s ? nearest(x + cos(angle + s) * 130, y + sin(angle + s) * 130, 270, aim) || aim : aim;
        p.left = L.bolt - 1;
        if (p.left) p.visited = new Set();
      }
      fx('shoot');
    }
    if (ready('nova', fast, 3.4 - 0.28 * L.nova)) {
      const boost = min(B.combo, 50), r = 90 + 17 * L.nova + boost;
      blast(x, y, r, 20 + 12 * L.nova + boost * 0.8, gold);
      if (L.nova === 3) field('echo', x, y, r, 0.36, 3);
    }
    if (ready('arrowrain', fast, 2.2)) {
      const visited = new Set();
      for (let i = 0; i < 1 + 2 * L.arrowrain; i++) {
        const e = nearest(x, y, 420, visited);
        if (!e) break;
        visited.add(e);
        field('comment', e.x, e.y, 36 + L.arrowrain * 5, 0.26 + 0.047 * i, L.arrowrain);
      }
    }
    if (ready('ricochet', fast, 1.6)) sendCoin(x, y, aim, 12 + 6 * L.ricochet, 2 + L.ricochet, L.ricochet === 3);
    if (ready('shotgun', fast, 1.46 - L.shotgun * 0.09)) {
      const n = L.shotgun === 3 ? 20 : 3 + 2 * L.shotgun;
      for (let i = 0; i < n; i++) {
        const a = angle + (L.shotgun === 3 ? TAU * i / n : (i - (n - 1) / 2) * 0.22);
        shot('fan', x, y, a, 435, 13 + 7 * L.shotgun).life = 0.59;
      }
    }
    if (ready('lightning', fast, 3.3)) {
      const marked = new Set();
      for (let i = 0; i < 1 + 2 * L.lightning; i++) {
        const e = nearest(x, y, 370, marked);
        if (!e) break;
        marked.add(e);
        e.mark = 0.68;
      }
    }
    if (ready('timerift', fast, 6.3)) field('rift', x, y, 100 + 25 * L.timerift, 2.5 + 0.6 * L.timerift, L.timerift);
    if (ready('drone', fast * (1 + run * 0.6), 0.63 - 0.07 * L.drone)) {
      for (let i = 0; i < (L.drone === 3 ? 2 : 1); i++) {
        const a = droneX(i), b = droneY(), e = nearest(a, b, 460) || aim;
        shot('drone', a, b, atan2(e.y - b, e.x - a), 600, 11 + L.drone * 6 + run * 5).target = e;
      }
    }
    if (ready('shockmine', fast, 2.9)) field('mine', aim.x, aim.y, 87 + 13 * L.shockmine, 0.92, L.shockmine);
    if (ready('frost', fast, 3.8)) {
      const radius = [0, 145, 175, 244][L.frost];
      blast(x, y, radius, 12 + L.frost * 8, sky);
      for (const e of mobs) if (dist(x, y, e) < sq(radius + e.r)) {
        if (e.boss) continue;
        e.mute = 1.3 + L.frost * 0.18;
        e.warning = e.coins = e.volley = 0;
      }
    }
    if (ready('toxic', fast, 3.4)) field('cover', aim.x, aim.y, 77 + 15 * L.toxic, 4.1, L.toxic);
  }

  function windup(e, angle, distance) {
    e.heading = angle;
    e.length = distance + (e.boss ? 195 : 122);
    e.warning = e.boss ? 0.86 : 0.64;
    e.face = cos(angle) < 0 ? -1 : 1;
  }
  function coinAngle(e, i) { return e.phase * 2.3 + i * TAU / e.total; }
  function enemyFire(e, dt, angle, range) {
    const boss = e.boss, writer = e.kind === 'writer';
    e.clock -= dt;
    if (e.clock > 0 || !visible(e.x, e.y, 12) || range > 540) return;
    if (e.kind === 'deer') {
      if ((e.runner || boss) && range > (boss ? 58 : 75) && range < (boss ? 430 : 315)) windup(e, angle, range);
      return;
    }
    const speed = 174 + 86 * scaled();
    if (!e.coins && !e.volley) {
      e.seq++;
      if (writer && !(boss === 4 && e.seq % 2 === 0)) {
        e.volley = boss ? 3 : 1;
        e.clock = 0.42;
      } else {
        e.coins = e.total = boss ? 10 : 4;
        e.clock = 0.63;
      }
    } else if (e.coins) {
      const a = coinAngle(e, --e.coins), r = e.r + 18;
      const ax = e.x + r * cos(a), ay = e.y + r * sin(a);
      const lead = run && e.coins % 2 ? min(138, range * .72) : 0;
      shot('coin', ax, ay, atan2(y + dirY * lead - ay, x + dirX * lead - ax), speed + 27, boss ? 13 : 9, true);
      e.clock = e.coins ? (boss ? 0.14 : 0.22) : (boss ? 1.1 : 3.5);
      if (!e.coins && boss) {
        for (let i = 0; i < 15; i++) shot('coin', e.x, e.y, angle + i * TAU / 15, speed * 0.66, 11, true);
      }
    } else {
      const n = boss ? 9 : stage ? 5 : 3;
      const lead = run ? min(110, range * .6) : 0;
      const aim = atan2(y + dirY * lead - e.y, x + dirX * lead - e.x);
      for (let i = 0; i < n; i++) shot('paper', e.x, e.y, aim + (i - (n - 1) / 2) * 0.27, speed, boss ? 13 : 9, true);
      e.clock = --e.volley ? 0.33 : (boss ? 1.36 : 3.1);
      if (!e.volley && boss === 4) windup(e, angle, range);
    }
  }

  function moveMobs(dt) {
    for (let i = mobs.length - 1; i >= 0; i--) {
      const e = mobs[i];
      if (e.hp <= 0 || !e.boss && !visible(e.x, e.y, 245)) { mobs.splice(i, 1); continue; }
      e.flash -= dt; e.tab -= dt; e.mute -= dt; e.weak -= dt;
      if (e.mark > 0 && (e.mark -= dt) <= 0) {
        blast(e.x, e.y, 39, 28 + 15 * levels.lightning, pink);
        if (levels.lightning === 3) link(e.x, e.y, nearest(e.x, e.y, 175, e), 54, pink);
        if (e.hp <= 0) continue;
      }
      const range = hypot(x - e.x, y - e.y), angle = atan2(y - e.y, x - e.x);
      const tick = dt * slowAt(e);
      if (e.warning > 0) {
        if ((e.warning -= tick) <= 0) e.charge = e.length;
      } else if (e.charge > 0) {
        const d = min(e.charge, tick * (e.boss ? 550 : 412 + 65 * scaled()));
        e.x += cos(e.heading) * d; e.y += sin(e.heading) * d;
        e.phase += 7 * tick;
        e.charge -= d;
        if (e.charge <= 0) { e.runner = false; e.clock = 1.15; }
      } else {
        e.face = x < e.x ? -1 : 1;
        if (e.mute <= 0) enemyFire(e, tick, angle, range);
        let speed = e.speed;
        if (e.kind !== 'deer') {
          const target = min(215, min(W, H) * 0.37);
          if (range < target) speed *= range < target * 0.75 ? -0.52 : 0;
          if (e.volley || e.coins) speed *= 0.3;
        }
        if (e.boss && range > 270) speed = max(speed, min(370, range * 0.86));
        if (e.warning > 0) speed = 0;
        e.idle = speed === 0;
        e.x += cos(angle) * speed * tick;
        e.y += sin(angle) * speed * tick;
        e.phase += tick * (0.65 + abs(speed) / 38);
        // Resolve each close pair once, letting the smaller crowd flow around a boss.
        for (let j = 0; j < i; j++) {
          const o = mobs[j], dx = e.x - o.x, radius = e.r + o.r + 2;
          if (abs(dx) >= radius) continue;
          const dy = e.y - o.y, d2 = dx * dx + dy * dy;
          if (d2 >= radius * radius || !d2) continue;
          const k = (radius / Math.sqrt(d2) - 1) * min(1, dt * 17);
          const share = o.boss || o.warning > 0 || o.charge > 0 ? 1 : e.boss ? 0 : 0.5;
          e.x += dx * k * share; e.y += dy * k * share;
          o.x -= dx * k * (1 - share); o.y -= dy * k * (1 - share);
        }
      }
      if (dist(x, y, e) < sq(e.r + 11)) hurt(e.boss ? 19 : e.charge > 0 ? 14 : 10);
    }
  }

  function step(dt, dx, dy, dash) {
    if (B.result) return;
    B.time += dt;
    B.shake = max(0, B.shake - dt * 24);
    B.dash = max(0, B.dash - dt);
    B.frenzy = max(0, B.frenzy - dt);
    B.hurt = max(0, B.hurt - dt * 2.6);
    safe -= dt; soundTime -= dt;
    penPose -= dt;
    if ((streak -= dt) <= 0) B.combo = 0;
    if (dashTime <= 0) {
      const length = hypot(dx, dy);
      if (length > 0.05) {
        dirX = dx / length; dirY = dy / length;
        if (abs(dx) > 0.06) face = dx < 0 ? -1 : 1;
        walk += dt * 3.7 * length;
        run = min(2, run + dt * length);
      } else run = 0;
      if (dash && !B.dash) {
        dashTime = 0.17;
        safe = max(safe, 0.34);
        B.dash = B.dashMax;
        effect('ring', x, y, sky, 0.28, 46);
        fx('dash');
      }
    }
    if (dashTime > 0) {
      const d = 790 * min(dt, dashTime);
      effect('ghost', x, y, sky, 0.17, heroSize(), face);
      x += dirX * d; y += dirY * d;
      dashTime -= dt;
    } else {
      const d = (B.frenzy ? 234 : 203) * dt;
      x += dx * d; y += dy * d;
    }
    B.camX = x; B.camY = y;
    for (let i = effects.length - 1; i >= 0; i--) if ((effects[i].life -= dt) <= 0) effects.splice(i, 1);
    if (rewind > 0 && (rewind -= dt) <= 0) {
      rewind = 0;
      x = B.camX = savedX; y = B.camY = savedY;
      safe = max(safe, 0.4);
      B.hp = min(B.maxHp, B.hp + recovery);
      label(x, y - 28, '복구 +' + recovery, sky, true);
      blast(x, y, 175, 82, sky);
    }
    waves(dt);
    weapons(dt);
    moveFields(dt);
    moveShots(dt);
    moveMobs(dt);
    collect(dt);
  }

  function circle(c, a, b, r, color, width = 0) {
    c.beginPath(); c.arc(a, b, r, 0, TAU);
    if (width) { c.lineWidth = width; c.strokeStyle = color; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
  }
  function poly(c, points, color, edge, width = 1.4) {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fillStyle = color; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
  }
  function coin(c, a, b) {
    circle(c, a, b, 8.5, '#ff813f44');
    circle(c, a, b, 5.8, '#723039');
    circle(c, a, b, 4.6, '#ffb736');
    circle(c, a, b, 3.7, '#fff497', 1.3);
    c.fillStyle = '#fff1a1'; c.fillRect(a - 1, b - 2, 2, 4);
  }
  function paper(c, color, trim) {
    c.fillStyle = trim; c.fillRect(-7, -5, 14, 10);
    c.fillStyle = color; c.fillRect(-6, -4, 12, 8);
    c.fillStyle = trim; c.fillRect(-4, -2, 7, 1); c.fillRect(-4, 1, 5, 1);
  }
  function drawDrop(c, d) {
    if (!visible(d.x, d.y)) return;
    const a = Math.round(d.x), b = Math.round(d.y + sin(B.time * 4 + d.phase) * 1.8);
    if (d.kind === 'xp') {
      circle(c, a, b, 8, '#32dfff21');
      poly(c, [a, b - 5, a + 4, b, a, b + 5, a - 4, b], '#56edff', '#1c739d', 1);
      c.fillStyle = '#f6ffff'; c.fillRect(a - 1, b - 3, 2, 3);
    } else {
      c.save(); c.translate(a, b);
      if (d.kind === 'coffee') {
        circle(c, 0, 0, 13, '#6effb734');
        circle(c, 6, 0, 3.5, '#fff5d8', 2);
        c.fillStyle = '#fff2df'; c.fillRect(-6, -5, 12, 12);
        c.fillStyle = '#8f422a'; c.fillRect(-5, -5, 10, 3);
        c.fillStyle = '#ef5464'; c.fillRect(-3, 2, 6, 2); c.fillRect(-1, 0, 2, 6);
      } else {
        circle(c, 0, 0, 14, '#ffca4555'); c.scale(1.35, 1.35); paper(c, '#fff6da', gold); circle(c, 1, 1, 3, '#ba304d');
      }
      c.restore();
    }
  }
  function drawField(c, f) {
    if (!visible(f.x, f.y, f.r) || f.kind === 'echo') return;
    c.save(); c.translate(f.x, f.y);
    const r = f.r, t = f.life / f.max;
    if (f.kind === 'cover') {
      circle(c, 0, 0, r, '#51ffb520'); circle(c, 0, 0, r, '#76ffbf9a', 1.5);
      c.rotate(-0.2); c.strokeStyle = '#a1fbd073'; c.lineWidth = 3;
      c.strokeRect(-27, -35, 54, 70); c.strokeRect(-20, -28, 40, 56);
      poly(c, [-15, 15, -3, -7, 3, 4, 9, -2, 15, 15], '#abfed27a');
    } else if (f.kind === 'mine') {
      circle(c, 0, 0, r, '#ffbd3514'); circle(c, 0, 0, r * t, gold, 1.4);
      c.fillStyle = '#662a41'; c.fillRect(-13, -9, 26, 18);
      c.fillStyle = '#ffdf93'; c.fillRect(-11, -7, 22, 14);
      poly(c, [-11, -7, 11, -7, 0, 2], '#fff3c4', '#b66034');
      circle(c, 0, 2, 4, '#db3857');
    } else if (f.kind === 'comment') {
      circle(c, 0, 0, r * 0.45, '#72e8ff8c', 1.4);
      c.translate(0, -100 * t); c.fillStyle = '#e4fbff'; c.fillRect(-12, -10, 24, 14);
      poly(c, [-5, 3, 2, 3, -5, 10], '#e4fbff');
      c.fillStyle = '#2374a0'; for (let i = -1; i <= 1; i++) c.fillRect(6 * i - 1, -5, 3, 3);
    } else {
      circle(c, 0, 0, r, '#5bc7f214'); circle(c, 0, 0, r, '#66d8ff88', 1.2);
      c.rotate(-B.time); c.setLineDash([2, 11]); circle(c, 0, 0, r - 6, '#8cf5ffac', 5);
    }
    c.restore();
  }
  function corridor(c, e) {
    c.save(); c.translate(e.x, e.y); c.rotate(e.heading);
    const r = e.r + 4, d = e.length;
    c.fillStyle = '#ff364d39'; c.fillRect(0, -r, d, 2 * r);
    c.fillStyle = '#ff6a7da6'; c.fillRect(0, -r, d, 1.5); c.fillRect(0, r, d, 1.5);
    for (let a = (B.time * 54) % 28; a + 9 < d; a += 28) {
      poly(c, [a, -7, a + 5, -7, a + 12, 0, a + 5, 7, a, 7, a + 7, 0], '#ff888d');
    }
    c.restore();
  }
  function creature(c, e) {
    if (e.hp <= 0 || !visible(e.x, e.y, e.size)) return;
    if (e.boss) circle(c, e.x, e.y, e.size * 0.49, '#ff6a7540');
    if (e.charge > 0) {
      const u = cos(e.heading), v = sin(e.heading);
      for (let j = 1; j < 4; j++) circle(c, e.x - u * (e.r + 7 * j), e.y - v * (e.r + 7 * j) + e.r, 5 - j, '#ffe0b789');
    }
    const pose = e.charge > 0 || e.warning > 0 || e.volley || e.coins ? 'attack' : e.flash > 0 ? 'hurt' : e.idle ? 'idle' : undefined;
    actor(c, e.kind, e.x, e.y, e.size, e.face, e.phase, max(0, e.flash * 10), pose);
    if (e.mark > 0 || e.mute > 0) {
      const a = e.x, b = e.y - e.size * 0.55;
      const color = e.mark > 0 ? '#ff4c6c' : sky;
      circle(c, a, b, 7, '#241e42'); circle(c, a, b, 7, color, 1.6);
      c.strokeStyle = color; c.lineWidth = 2;
      c.beginPath(); c.moveTo(a - 4, b + 4); c.lineTo(a + 4, b - 4);
      if (e.mark > 0) { c.moveTo(a - 4, b - 4); c.lineTo(a + 4, b + 4); }
      c.stroke();
    }
    for (let i = 0; i < e.coins; i++) {
      const a = coinAngle(e, i), r = e.r + 18;
      coin(c, e.x + r * cos(a), e.y + r * sin(a));
    }
    if (e.volley) {
      c.save(); c.translate(e.x, e.y - e.r - 10); c.rotate(-0.24); paper(c, '#fff7c7', pink); c.restore();
    }
  }
  function projectile(c, p) {
    if (p.life <= 0 || !visible(p.x, p.y)) return;
    c.save(); c.translate(p.x, p.y); c.rotate(p.angle);
    if (p.kind === 'pen') {
      poly(c, [-51, 0, -7, -3, 6, 0, -7, 3], '#b562ff70');
      for (let i = 1; i < 5; i++) circle(c, -10 - i * 8, sin(B.time * 22 + i) * 2, 3 - i * 0.45, '#532063');
      poly(c, [-20, 0, -5, -3.4, 1, 0, -5, 3.4], '#8530b1', '#311442');
      c.fillStyle = gold; c.fillRect(-5, -3, 4, 6);
      poly(c, [-1, -3, 3, -5, 13, 0, 3, 5, -1, 3], '#fff6dc', '#513364');
      c.fillStyle = '#40345b'; c.fillRect(3, -0.7, 8, 1.4); circle(c, 3, 0, 1.5, '#513364');
    } else if (p.kind === 'coin' || p.kind === 'bounce') {
      if (p.hostile) circle(c, 0, 0, 8, '#ff5c56', 1.5);
      else poly(c, [-23, 0, 0, -5, 0, 5], '#fff49694');
      coin(c, 0, 0);
    } else if (p.kind === 'drone') {
      poly(c, [-25, 0, 0, -3, 6, 0, 0, 3], '#80fffe');
    } else {
      if (p.hostile) poly(c, [-27, 0, 0, -6, 0, 6], '#ff5075a0');
      c.rotate(B.time * 6.5);
      if (p.hostile) { c.scale(1.22, 1.22); paper(c, '#fff0c8', '#ff5f77'); }
      else paper(c, '#eaffff', '#58bcd5');
    }
    c.restore();
  }
  function drawEffect(c, f) {
    const t = f.life / f.max, a = f.x, b = f.y;
    c.save(); c.globalAlpha = min(1, t * 2);
    if (f.kind === 'ghost') {
      c.globalAlpha = t * 0.42;
      actor(c, 'hero', a, b, f.r, f.text, walk, 0.6);
    } else if (f.kind === 'knockout') {
      const e = f.text;
      actor(c, e.kind, a - e.face * (1 - t) * 11, b - sin(t * Math.PI) * 7, f.r, e.face, e.phase, t * .3, 'hurt');
    } else if (f.kind === 'text') {
      c.font = `900 ${f.r}px Galmuri, sans-serif`; c.textAlign = 'center';
      c.fillStyle = f.color; c.strokeStyle = '#261939'; c.lineWidth = 3;
      c.strokeText(f.text, a, b - (1 - t) * 30); c.fillText(f.text, a, b - (1 - t) * 30);
    } else if (f.kind === 'link') {
      c.strokeStyle = f.color; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a, b);
      for (let i = 1; i < 6; i++) c.lineTo(a + (f.text.x - a) * i / 6, b + (f.text.y - b) * i / 6 + (i % 2 ? 6 : -6));
      c.lineTo(f.text.x, f.text.y); c.stroke();
    } else if (f.kind === 'ring') {
      const r = f.r * (1 - t * t);
      circle(c, a, b, r, f.color, 1 + 3 * t);
      c.globalAlpha *= 0.12; circle(c, a, b, r, f.color);
    } else {
      c.fillStyle = f.color;
      for (let i = 0; i < 6; i++) {
        const angle = i * TAU / 6 + 0.43, d = 4 + f.r * (1 - t);
        c.fillRect(a + d * cos(angle), b + d * sin(angle), 3 * t, 4 * t);
      }
    }
    c.restore();
  }
  function player(c) {
    const color = B.frenzy ? gold : sky;
    c.save(); c.translate(x, y);
    c.scale(1, 0.33); circle(c, 0, 63, 22, '#38dfff30'); circle(c, 0, 63, 21, color, 2.8);
    c.restore();
    c.save(); c.translate(x, y); c.rotate(B.time * 0.9); c.setLineDash([2, 7]);
    circle(c, 0, 0, 32, B.frenzy ? '#ffcc59' : '#59eefcad', 1.8);
    c.restore();
    const pose = B.hurt > .65 ? 'hurt' : penPose > 0 ? 'attack' : run || dashTime > 0 ? undefined : 'idle';
    actor(c, 'hero', x, y, heroSize(), pose === 'attack' ? penFace : face, walk + B.time * 0.38, safe > 0 && B.hurt > 0 ? 0.5 * B.hurt : 0, pose);
    if (levels.orbit) for (let i = 0; i < tabs(); i++) {
      const a = tabAngle(i), r = orbitRadius(i);
      c.save(); c.translate(x + r * cos(a), y + r * sin(a)); c.rotate(a);
      poly(c, [-5, -9, 5, -9, 5, 10, 0, 6, -5, 10], '#a064ec', '#ffe58e', 1.8);
      c.fillStyle = '#fff1b6'; c.fillRect(-2, -5, 4, 5); c.restore();
    }
    if (levels.drone) for (let i = 0; i < (levels.drone === 3 ? 2 : 1); i++) {
      const a = droneX(i), b = droneY();
      c.fillStyle = '#281d49'; c.fillRect(a - 9, b - 7, 18, 15);
      c.fillStyle = '#ffedce'; c.fillRect(a - 8, b - 6, 16, 11);
      c.fillStyle = '#8352b0'; c.fillRect(a - 1, b - 6, 2, 11);
      c.fillStyle = '#96ffff'; c.fillRect(a - 8, b + 5, 16, 2); c.fillRect(a - 3, b + 8, 6, 2 + run * 2);
    }
  }
  function draw(c) {
    c.save(); c.lineJoin = 'round';
    for (const f of fields) drawField(c, f);
    for (const e of mobs) if (e.warning > 0) corridor(c, e);
    for (const d of drops) drawDrop(c, d);
    for (const f of effects) if (f.kind === 'knockout') drawEffect(c, f);
    for (const e of mobs) if (e.kind === 'deer' && !e.boss) creature(c, e);
    for (const e of mobs) if (e.kind !== 'deer' || e.boss) creature(c, e);
    for (const f of effects) if (f.kind === 'ghost') drawEffect(c, f);
    for (const p of bullets) if (!p.hostile) projectile(c, p);
    player(c);
    for (const f of effects) if (f.kind !== 'ghost' && f.kind !== 'knockout') drawEffect(c, f);
    for (const p of bullets) if (p.hostile) projectile(c, p);
    c.restore();
  }
})();
