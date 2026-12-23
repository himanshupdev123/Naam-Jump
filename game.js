const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const params = new URLSearchParams(location.search);
let naam = (params.get('naam') || store.get('nj-naam') || 'Ram').slice(0, 30);
const target = parseInt(params.get('beat')) || 0;
if (target) $('challenge').textContent = `A friend chanted ${naam} ${target} times. Can you chant more?`;

['Ram', 'Krishna', 'Hari', 'Radha', 'Vitthal', 'Jai Shri Ram', 'Jai Shri Krishna', 'Sai Ram', 'Narayana', 'Om Namah Shivaya'].forEach(n => {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => { naam = n; $('custom').value = ''; mark(); };
  $('names').append(b);
});
function mark() { [...$('names').children].forEach(b => b.classList.toggle('on', b.textContent === naam)); }
mark();
$('custom').oninput = e => { naam = e.target.value; mark(); };

let W, H, ac, analyser, buf, over;
const friends = [['Eagle', 0, '#7a4a24', '#fff'], ['Parrot', 108, '#2faa4a', '#e53935'], ['Peacock', 324, '#1767b0', '#19b394'], ['Golden Garuda', 1008, '#e8a317', '#fff2c2']];
let hero, speed, dist, cars, readyT, hearts, safe, things, spawn, scroll = 0, total = +store.get('nj-total') || 0;
function showFriend() {
  hero = friends.filter(f => total >= f[1]).pop();
  const next = friends.find(f => total < f[1]);
  $('friend').textContent = `Your bird: ${hero[0]}. ` + (next ? `${next[1] - total} japs to unlock ${next[0]}.` : 'All birds unlocked!');
}
showFriend();
let mode = ['slash', 'race', 'wall'].includes(params.get('mode')) ? params.get('mode') : 'fly', balls = [], cleared, slash = null;
const bad = ['Anger', 'Fear', 'Worry', 'Jealousy', 'Laziness', 'Greed'];
const bestKey = () => ({ fly: 'nj-best-', slash: 'nj-slash-', race: 'nj-race-', wall: 'nj-wall-' })[mode] + naam.toLowerCase();
const rules = {
  wall: 'Your ninja runs up the wall. When spikes come near, chant once to leap to the other wall. You have 3 hearts.',
  fly: 'Chant to fly up, pause to glide down. Catch flowers, dodge clouds and do not touch the ground. You have 3 hearts.',
  slash: 'A dark volcano throws up bad thoughts. Each chant cuts one. If one falls back uncut, you lose a heart. You have 3.',
  race: 'Your lane is always clear. Each chant boosts your car. The road never ends, so tap Finish when you are done.'
};
function pickMode(m) {
  mode = m;
  for (const id in rules) $(id).classList.toggle('on', id === m);
  $('rules').textContent = rules[m];
}
for (const id in rules) $(id).onclick = () => pickMode(id);
pickMode(mode);

function race(dt) {
  if (seg) speed += 60 * dt;
  speed = Math.max(60, Math.min(600, speed - (speed - 60) * 0.35 * dt));
  dist += speed * dt / 10; spawn -= speed * dt;
  if (spawn < 0) {
    spawn = 170;
    cars.push({ lane: Math.random() < 0.5 ? -1 : 1, y: -80, c: ['#e53935', '#8e44ad', '#2e9e5b', '#f4f4f4'][Math.floor(Math.random() * 4)] });
  }
  for (const c of cars) c.y += (speed - 30) * dt;
  cars = cars.filter(c => c.y < H + 90);
}

let side = -1, ninjaX = -1, spikes = [], lastSpike = 1, climb = 0;
const gap = () => Math.min(130, W * 0.32); // half the distance between the walls
const ninjaY = () => H - 160;

function wall(dt) {
  safe -= dt; spawn -= dt;
  const v = 100 + Math.min(score, 80);
  climb += v * dt;
  ninjaX += Math.max(-dt * 9, Math.min(dt * 9, side - ninjaX));
  if (spawn < 0) {
    spawn = Math.max(unit * 1.5 + 1.2, 3 - score * 0.02); // long names get more time
    lastSpike = -lastSpike; // alternate walls, starting on the ninja's side
    spikes.push({ side: lastSpike, y: 150 });
  }
  for (const k of spikes) {
    k.y += v * dt;
    if (!k.done && Math.abs(k.y - ninjaY()) < 28 && Math.abs(ninjaX - k.side) < 0.5) {
      k.done = true;
      if (safe <= 0) hurt();
    } else if (!k.done && k.y > ninjaY() + 28) { k.done = true; points += 5; }
  }
  spikes = spikes.filter(k => k.y < H);
  if (hearts <= 0) end();
}

function drawWall() {
  const mid = W / 2, d = gap();
  g.fillStyle = '#1d1840'; g.fillRect(0, 0, W, H);
  for (const k of [-1, 1]) {
    g.fillStyle = '#8a5a44'; g.fillRect(k < 0 ? 0 : mid + d, 0, mid - d, H);
    g.fillStyle = '#6b4232';
    for (let ly = climb % 40 - 40; ly < H; ly += 40) g.fillRect(k < 0 ? 0 : mid + d, ly, mid - d, 4);
  }
  for (const k of spikes) {
    g.fillStyle = '#ff5252'; g.beginPath();
    g.moveTo(mid + k.side * d, k.y - 24); g.lineTo(mid + k.side * (d - 42), k.y); g.lineTo(mid + k.side * d, k.y + 24); g.fill();
  }
  if (safe <= 0 || Math.floor(safe * 10) % 2) {
    const x = mid + ninjaX * (d - 18), y0 = ninjaY(), step = Math.sin(climb / 12) * 10;
    g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath();
    g.moveTo(x, y0 + 8); g.lineTo(x - 10, y0 + 28 + step); g.moveTo(x, y0 + 8); g.lineTo(x + 10, y0 + 28 - step); g.stroke();
    g.fillStyle = '#111'; g.fillRect(x - 10, y0 - 12, 20, 24);
    circle(x, y0 - 22, 14, '#111');
    g.fillStyle = '#ffd9b0'; g.fillRect(x - 10, y0 - 27, 20, 7);
    g.fillStyle = '#e53935'; g.fillRect(x - 14, y0 - 36, 28, 6); g.fillRect(x - side * 24, y0 - 34, 14, 4);
  }
  if (state === 'play') text('❤️'.repeat(Math.max(0, hearts)), mid, 126, 18);
}

function car(x, cy, color) {
  g.fillStyle = '#111';
  for (const dx of [-27, 19]) for (const dy of [-30, 14]) g.fillRect(x + dx, cy + dy, 8, 20);
  g.fillStyle = color; g.beginPath(); g.roundRect(x - 22, cy - 40, 44, 80, 14); g.fill();
  g.fillStyle = '#bfe6ff'; g.fillRect(x - 15, cy - 20, 30, 16); g.fillRect(x - 15, cy + 16, 30, 10);
}
const carY = () => H - 130 - (speed - 60) / 540 * H * 0.25;

function drawRace() {
  const lane = Math.min(100, W / 3.4), mid = W / 2;
  g.fillStyle = '#3f8f46'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#454555'; g.fillRect(mid - lane * 1.5, 0, lane * 3, H);
  g.fillStyle = '#fff';
  for (let ly = (dist * 10) % 80 - 80; ly < H; ly += 80) for (const k of [-0.5, 0.5]) g.fillRect(mid + k * lane - 3, ly, 6, 40);
  for (const c of cars) car(mid + c.lane * lane, c.y, c.c);
  if (speed > 110) { const f = Math.min(70, speed / 6); circle(mid, carY() + 45 + f / 3, f / 4, '#ff7a1a'); circle(mid, carY() + 45, f / 6, '#ffe066'); }
  car(mid, carY(), '#ffb300');
  if (state === 'play') text(`${Math.round(dist)} m at ${Math.round(speed / 3)} km/h`, mid, 126, 18);
}

function bird(x, cy) {
  const [, , body, head] = hero, flap = Math.sin(performance.now() / (seg ? 70 : 180)) * 22;
  const poly = (color, ...p) => { g.fillStyle = color; g.beginPath(); p.forEach(([a, b]) => g.lineTo(x + a, cy + b)); g.fill(); };
  poly(body, [-4, -4], [-30, -16 - flap], [-12, 6]); // far wing
  poly(body, [-16, 0], [-44, -8], [-42, 12]); // tail
  g.fillStyle = body; g.beginPath(); g.ellipse(x, cy, 24, 13, 0, 0, 7); g.fill();
  circle(x + 22, cy - 8, 11, head);
  poly('#ffb300', [30, -12], [45, -5], [31, -2]);
  circle(x + 25, cy - 11, 2.5, '#111');
  poly(body, [10, 0], [-14, -30 - flap], [-6, -12 - flap / 2], [-18, -10 - flap / 2], [-12, 2]);
}

function cut() { // chop the most urgent fireball: falling first, then the oldest
  const b = balls.find(o => o.vy > 0) || balls[0];
  if (!b) return;
  balls.splice(balls.indexOf(b), 1);
  cleared++; points += 4;
  slash = { x: b.x, y: b.y, t: 0.35 };
}

function volcano(dt) {
  safe -= dt; spawn -= dt;
  const gr = 110, top = H - 150;
  if (spawn < 0) {
    spawn = Math.max(unit * 1.5, 2.8 - cleared * 0.03); // long names get more time
    const peak = 170 + Math.random() * Math.max(20, H * 0.45 - 170);
    balls.push({ x: W / 2, y: top, vx: (Math.random() - 0.5) * W * 0.16, vy: -Math.sqrt(2 * gr * Math.max(40, top - peak)), label: bad[Math.floor(Math.random() * bad.length)] });
  }
  for (const b of balls) { b.vy += gr * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
  const missed = balls.filter(b => b.vy > 0 && b.y > top);
  if (missed.length && safe <= 0) hurt();
  balls = balls.filter(b => !missed.includes(b));
  if (hearts <= 0) end();
}

function drawVolcano(dt) {
  g.fillStyle = '#3a2230'; g.beginPath();
  g.moveTo(W / 2 - 150, H - 40); g.lineTo(W / 2 - 40, H - 150); g.lineTo(W / 2 + 40, H - 150); g.lineTo(W / 2 + 150, H - 40); g.fill();
  circle(W / 2, H - 150, 18, '#ff6a2a');
  for (const b of balls) {
    circle(b.x, b.y, 38, '#ff6a2a66'); circle(b.x, b.y, 30, '#8b1e2d');
    text(b.label, b.x, b.y + 5, 14);
  }
  if (slash && slash.t > 0) {
    slash.t -= dt;
    g.strokeStyle = '#fff3b0'; g.lineWidth = 8; g.beginPath();
    g.moveTo(slash.x - 60, slash.y + 40); g.lineTo(slash.x + 60, slash.y - 40); g.stroke();
    text('🌸 ✨ 🌸', slash.x, slash.y + 8, 26);
  }
  if (state === 'play') text('❤️'.repeat(Math.max(0, hearts)), W / 2, 126, 18);
}

function resize() {
  W = innerWidth; H = innerHeight;
  cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio;
  g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
addEventListener('resize', resize); resize();

let state = 'menu', y, vy, score, points, combo, best, words = [], flash = '', flashT = 0;
let floor, listenT, on, unit, samples, seg, quiet, voiced, counted, sinceCount;

async function start() {
  naam = naam.trim() || 'Ram';
  store.set('nj-naam', naam);
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      await ac.resume();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false, noiseSuppression: true } });
      analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      buf = new Float32Array(1024);
      ac.createMediaStreamSource(stream).connect(analyser);
      over = new Audio('gameover.mp3');
    }
    await ac.resume();
  } catch (e) {
    ac = null;
    $('micmsg').textContent = 'Please allow the microphone, then tap the button again.';
    return;
  }
  $('micmsg').textContent = '';
  $('menu').hidden = $('over').hidden = true;
  document.activeElement.blur();
  state = 'quiet'; listenT = 0; floor = 0; samples = []; seg = quiet = 0;
  y = H * 0.45; vy = 0; score = points = combo = voiced = counted = sinceCount = 0; words = []; balls = []; cleared = 0; slash = null; speed = 60; dist = 0; cars = []; side = ninjaX = -1; spikes = []; lastSpike = 1; climb = 0; things = []; hearts = 3; safe = 0; spawn = 1;
  best = +store.get(bestKey()) || 0;
}

function loudness() {
  analyser.getFloatTimeDomainData(buf);
  let s = 0;
  for (const v of buf) s += v * v;
  return Math.sqrt(s / buf.length);
}

function say(t) { flash = t; flashT = 2; }

function count() {
  score++;
  store.set('nj-total', ++total);
  if (friends.some(f => f[1] === total)) say('New friend unlocked!');
  combo = sinceCount < unit * 2 + 1.2 ? combo + 1 : 1;
  sinceCount = 0;
  points += 1 + Math.floor(combo / 11);
  vy = -140;
  if (mode === 'slash') cut();
  if (mode === 'wall') side = -side;
  if (mode === 'race') speed = Math.min(600, speed + 90);
  words.push({ x: W * 0.28 + Math.random() * 60, y: mode === 'slash' ? H - 170 : mode === 'race' ? carY() - 50 : mode === 'wall' ? ninjaY() - 60 : y - 40, a: 1 });
  if (score % 108 === 0) say('Mala complete!');
  else if ([11, 27, 54].includes(score)) say(score + ' japs. Keep going!');
  else if (best && score === best + 1) say('New best!');
  else if (target && score === target + 1) say('You passed your friend!');
}

function update(dt) {
  const vol = loudness();
  if (state === 'quiet') {
    listenT += dt; floor = Math.max(floor, vol);
    if (listenT > 1) { on = Math.min(0.08, Math.max(0.015, floor * 2)); state = 'learn'; }
    return;
  }
  const loud = vol > (seg ? on * 0.6 : on);
  if (loud) { seg += quiet + dt; quiet = 0; } else if (seg) quiet += dt;
  const ended = seg && quiet > 0.18;

  if (state === 'ready') {
    if ((readyT -= dt) <= 0) { state = 'play'; seg = quiet = 0; say('Go! Keep chanting!'); $('finish').hidden = mode !== 'race'; }
    return;
  }
  if (state === 'learn') {
    if (ended) {
      if (seg - quiet > 0 && seg > 0.15) samples.push(seg);
      seg = quiet = 0;
      if (samples.length === 3) {
        unit = Math.max(0.22, samples.sort((a, b) => a - b)[1]);
        state = 'ready'; readyT = 1.8;
      }
    }
    return;
  }

  sinceCount += dt;
  if (loud) {
    voiced += dt;
    // first count at 60% of the name, then one per full name length
    if (voiced >= unit * (counted + 0.6)) { counted++; count(); }
    vy -= 260 * dt;
  }
  if (ended) seg = quiet = voiced = counted = 0;
  if (mode === 'slash') return volcano(dt);
  if (mode === 'race') return race(dt);
  if (mode === 'wall') return wall(dt);
  if (!score) return; // no falling before the first jap

  vy += (100 + Math.min(score, 108) / 2) * dt;
  vy = Math.max(-200, Math.min(vy, 220));
  y += vy * dt;
  if (y < 150) { y = 150; vy = 0; }
  safe -= dt; spawn -= dt;
  const speed = 90 + Math.min(score, 108);
  scroll += speed * dt;
  if (spawn < 0) {
    spawn = 1.6;
    things.push({ x: W + 40, y: 170 + Math.random() * Math.max(60, H - 310), cloud: Math.random() < Math.min(0.45, score / 60) });
  }
  for (const o of things) {
    o.x -= speed * dt;
    if (o.done || Math.hypot(o.x - W * 0.28, o.y - y) > 40) continue;
    if (!o.cloud) { o.done = true; points += 5; }
    else if (safe <= 0) hurt();
  }
  things = things.filter(o => !o.done && o.x > -50);
  if (y > H - 80) { y = H - 80; vy = -200; if (safe <= 0) hurt(); }
  if (hearts <= 0) end();
}

function hurt() { hearts--; safe = 1.5; say(hearts ? 'Oops! Keep chanting!' : ''); }

function end() {
  state = 'over';
  if (mode !== 'race') { over.currentTime = 0; over.play().catch(() => {}); }
  $('finish').hidden = true;
  if (score > best) store.set(bestKey(), score);
  const today = new Date().toDateString(), last = store.get('nj-day');
  let streak = +store.get('nj-streak') || 0;
  if (last !== today) {
    const yest = new Date(Date.now() - 864e5).toDateString();
    streak = last === yest ? streak + 1 : 1;
    store.set('nj-day', today); store.set('nj-streak', streak);
  }
  $('final').textContent = `${score} × ${naam}`;
  $('stats').textContent = `Points ${points}. Best ${Math.max(best, score)} japs. ${streak}-day streak.` + (mode === 'slash' ? ` ${cleared} dark thoughts cleared.` : '') + (mode === 'race' ? ` You drove ${Math.round(dist)} m.` : '');
  showFriend();
  $('over').hidden = false;
}

function text(t, x, ty, size, color = '#fff') {
  g.font = `700 ${size}px system-ui`; g.textAlign = 'center'; g.fillStyle = color;
  g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#3b2a6b'; g.strokeText(t, x, ty, W - 24);
  g.fillText(t, x, ty, W - 24);
}
function circle(x, cy, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, cy, r, 0, 7); g.fill(); }

function draw(dt) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  const hue = 200 + Math.floor((score || 0) / 27) * 35; // new sky every 27 japs
  sky.addColorStop(0, `hsl(${hue},80%,62%)`); sky.addColorStop(1, '#ffe7b0');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  circle(W - 55, 150, 34, '#ffe066');
  for (const [r, sp, color] of [[130, 0.2, '#9ad67a'], [80, 0.5, '#5fb65a']])
    for (let x = -((scroll * sp) % (r * 1.6)) - r; x < W + r * 2; x += r * 1.6) circle(x, H - 20, r, color);
  g.fillStyle = '#3f8f46'; g.fillRect(0, H - 56, W, 56);
  if (mode === 'slash' && state !== 'menu') { // the sky brightens as darkness is cleared
    const light = 14 + Math.min(cleared || 0, 50);
    g.fillStyle = `hsl(${250 - light * 4},60%,${light}%)`; g.fillRect(0, 0, W, H - 56);
  }
  if (mode === 'race' && state !== 'menu') drawRace();
  if (mode === 'wall' && state !== 'menu') drawWall();
  if (state === 'menu') return;

  if (state === 'quiet') text('Stay quiet for a moment…', W / 2, H / 3, 22);
  if (state === 'learn') {
    text(`Voice test ${samples.length + 1} of 3`, W / 2, H / 3, 26, '#ffc857');
    text(`Say “${naam}” once, then pause`, W / 2, H / 3 + 36, 20);
    text([0, 1, 2].map(i => i < samples.length ? '✅' : '⚪').join('  '), W / 2, H / 3 + 76, 24);
  }
  if (state === 'ready') text('You’re all set!', W / 2, H / 3, 32, '#ffc857');
  if (state === 'play') {
    text(`${score} japs`, W / 2, 50, 34);
    text(`${points} points${combo >= 11 ? `, bonus ×${1 + Math.floor(combo / 11)}` : ''}`, W / 2, 76, 15);
    for (let i = 0; i < 27; i++) // each bead is 4 japs: 108 fills the mala
      circle(W / 2 - 130 + i * 10, 100, 4, i < Math.floor((score % 108) / 4) ? '#ffc857' : '#ffffff44');
    if (!score && mode === 'fly') text(`Chant “${naam}” to fly`, W / 2, H * 0.3, 20);
  }
  words = words.filter(w => w.a > 0);
  for (const w of words) {
    w.y -= 60 * dt; w.a -= dt * 0.6;
    g.globalAlpha = Math.max(0, w.a); text(naam, w.x, w.y, 20, '#ffe3a3'); g.globalAlpha = 1;
  }
  if (mode === 'slash') drawVolcano(dt);
  else if (mode === 'fly') {
  for (const o of things) {
    if (o.cloud) for (const [dx, dy, r] of [[-18, 4, 16], [0, -6, 22], [20, 4, 16]]) circle(o.x + dx, o.y + dy, r, '#66708f');
    else text('🌸', o.x, o.y + 10, 30);
  }
  const x = W * 0.28;
  if (state === 'play') text('❤️'.repeat(Math.max(0, hearts)), W / 2, 126, 18);
  if (seg) circle(x, y, 38, '#ffffff99'); // glow while the voice is heard
  if (safe <= 0 || Math.floor(safe * 10) % 2) {
    bird(x, y);
  }
  }
  if (flashT > 0) { flashT -= dt; text(flash, W / 2, H * 0.22, 26, '#ffc857'); }
}

let prev = 0;
requestAnimationFrame(function loop(t) {
  const dt = Math.min((t - prev) / 1000, 0.05); prev = t;
  if (state !== 'menu' && state !== 'over') update(dt);
  draw(dt);
  requestAnimationFrame(loop);
});

$('start').onclick = $('again').onclick = start;
$('finish').onclick = end;
function showStep(n) {
  $('step1').hidden = n !== 1;
  $('step2').hidden = n !== 2;
}
function backToMenu(n) {
  $('over').hidden = true; $('menu').hidden = false;
  state = 'menu'; score = 0;
  showStep(n);
}
$('next').onclick = () => showStep(2);
$('back').onclick = () => showStep(1);
$('change').onclick = () => backToMenu(2);
$('games').onclick = () => backToMenu(1);
$('share').onclick = async () => {
  const url = `${location.origin}${location.pathname}?naam=${encodeURIComponent(naam)}&beat=${score}&mode=${mode}`;
  const msg = `I chanted ${naam} ${score} times on Naam Jump. Can you chant more?`;
  try {
    if (navigator.share) await navigator.share({ title: 'Naam Jump', text: msg, url });
    else { await navigator.clipboard.writeText(msg + ' ' + url); $('share').textContent = 'Link copied'; }
  } catch {}
};
