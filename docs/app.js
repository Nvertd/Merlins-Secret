import { PLOTTERS, CREWS, MIN_PLAYERS, MAX_PLAYERS, MAX_REJECTS, EXTRA_KEYS, failsNeeded, fitting, sideOf } from './game.js';
import { connect, playersHere, trace, VERSION } from './net.js';
import { t, fill } from './strings.js';
import { CHANGES } from './changes.js';
import { randomName } from './names.js';
import { artSvg } from './art.js';
import { entryName, logFile, githubLink } from './debuglog.js';
import { keepBarShrunk, barShowing } from './addressbar.js';
import './hints.js'; // titles show at once on hover
import { REPORT_REPO, LOG_BRANCH } from './config.js';
import { cleanName, NAME_MAX, VOTES_MS, CARD_MS, GAP_MS, resultMs } from './room.js';
import qrcode from './vendor/qrcode.js';

const BUILD = document.querySelector('meta[name=build]')?.content || 'unknown'; // changes with every update
const $app = document.getElementById('app');
const store = {
  get(k) { try { return localStorage.getItem('merlins-secret:' + k) ?? ''; } catch { return ''; } },
  set(k, v) { try { localStorage.setItem('merlins-secret:' + k, v); } catch {} },
};

// el('button.btn', { onclick }, child, ...) builds DOM. Text is never parsed as HTML.
function el(spec, props = {}, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}

const TOAST_MS = 2400;
const toasts = []; // shown one after another, so none is lost
function toast(text) {
  if (toasts.includes(text) || toasts.length > 5) return;
  toasts.push(text);
  if (toasts.length === 1) nextToast();
}
function nextToast() {
  const e = document.getElementById('toast');
  if (!toasts.length) return;
  e.textContent = toasts[0];
  e.classList.add('show');
  setTimeout(() => {
    e.classList.remove('show');
    setTimeout(() => { toasts.shift(); nextToast(); }, 500);
  }, TOAST_MS);
}

// ---- Icons and marks -------------------------------------------------------
const icon = path => {
  const s = el('span.icon', { ariaHidden: 'true' });
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  return s;
};
const BOOK = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.300c-.7.4-1 .9-1 1.700M12 17v.01"/>';
const COPY = '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>';
const SIGNAL = '<path d="M2.5 9a14 14 0 0 1 19 0M6 12.8a9 9 0 0 1 12 0M9.3 16.4a4.2 4.2 0 0 1 5.4 0M12 20v.01"/>';
const CROSS = '<path d="M6 6l12 12M18 6L6 18"/>';
const DICE = '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M9 9v.01M15 9v.01M12 12v.01M9 15v.01M15 15v.01"/>';
const HOUSE = '<path d="M3.500 11.500 12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>';
// Pieces: vote tokens, quest cards, and the team's shield.
const CHECK = '<path d="M5 12.500l4.500 4.500L19 7.500"/>';
const CUP = '<path d="M7 4h10c0 5-1.500 8-5 8s-5-3-5-8zM12 12v5M8 20.500c.5-2 2-3.500 4-3.500s3.500 1.500 4 3.500zM7 6H4c0 3 1.500 4.500 4 4.500M17 6h3c0 3-1.500 4.500-4 4.500"/>';
const BROKEN = '<path d="M9 14L4 19M6 12l6 6M10 13l3-4 .5 3 3-2L20 4l-6 2.500M12.500 15.500l2-1"/>';
const SHIELD = '<path d="M12 3l7.500 2.500V12c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V5.500z"/>';
const STAR = '<path d="M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"/>';
const GEAR = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>';
const STOP = '<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx=".5"/>';
const HISTORY = '<path d="M3.500 12a8.500 8.500 0 1 0 2.800-6.300L3.500 8.200M3.500 3.500v4.700h4.700M12 7.500V12l3 2"/>';
const PEN = '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>', CROWN = '<path d="M4 18h16M4.5 14.5 3 6.5l5 3.5 4-6 4 6 5-3.5-1.5 8z"/>';
const EXIT = '<path d="M14 4H6v16h8M11 12h10M17.5 8.5 21 12l-3.5 3.5"/>', BUG = '<path d="M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM4 8l4 2M20 8l-4 2M3.5 13H8M16 13h4.5M4 19l4-2M20 19l-4-2"/>';
// A hand that swipes up, leaving a trail.
const SWIPE = '<svg viewBox="0 0 96 120"><path class="trail" pathLength="1" d="M42 92V22"/><path class="tipend" d="M30 32 42 20l12 12"/><g class="hand"><path d="M36 78V50a6 6 0 0 1 12 0v18l17 4.500a8 8 0 0 1 5.800 9.300L67.500 97a10 10 0 0 1-9.800 8H45a12 12 0 0 1-9.600-4.800L24.500 86a5.500 5.500 0 0 1 8.200-7.300z"/></g></svg>';
// Words on wide screens, icons on phones.
const tool = (path, label, onclick, cls = '') => el('button.link.tool' + cls, { onclick, title: label, ariaLabel: label }, icon(path), el('span.word', {}, label));
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z"/>';


const art = key => { const e = el('span.art', { ariaHidden: 'true' }); e.innerHTML = artSvg(key); return e; };

const ENTER_FULL = '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', EXIT_FULL = '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>';
const page = document.documentElement;
const isFull = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
// iPhones can't go full screen; there swipeTip helps instead.
const canFull = !!(document.fullscreenEnabled ?? document.webkitFullscreenEnabled) && !/iPhone|iPod/.test(navigator.userAgent);
// Already opened from the Home Screen, where there are no browser bars to hide.
const asApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function fullButton() {
  if (asApp || !canFull) return null;
  const b = el('button.link.iconbtn.full', { type: 'button', onclick: async () => {
    try {
      if (isFull()) await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
      else await (page.requestFullscreen ?? page.webkitRequestFullscreen).call(page);
    } catch { toast(t('err_full_screen')); }
  } });
  paintFull(b);
  return b;
}
function paintFull(b) {
  b.replaceChildren(icon(isFull() ? EXIT_FULL : ENTER_FULL));
  b.title = b.ariaLabel = t(isFull() ? 'exitFull' : 'enterFull');
}
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => document.querySelectorAll('.full').forEach(paintFull));
function themeButton() {
  const root = document.documentElement;
  const b = el('button.link.iconbtn', { type: 'button', onclick: () => {
    if (root.dataset.theme === 'light') delete root.dataset.theme; else root.dataset.theme = 'light';
    store.set('theme', root.dataset.theme ?? 'dark');
    paint();
  } });
  const paint = () => {
    const light = root.dataset.theme === 'light';
    b.replaceChildren(icon(light ? MOON : SUN));
    b.title = b.ariaLabel = t(light ? 'toDark' : 'toLight');
    document.querySelector('meta[name=theme-color]').content = light ? '#e9edf3' : '#36393f';
  };
  paint();
  return b;
}

// ---- Profile ---------------------------------------------------------------
const me = { name: cleanName(store.get('name')), avatar: store.get('avatar') };
const HUES = ['#2f59d9', '#a8390f', '#0d7a58', '#7a3fa8', '#8a5a00', '#a32f68', '#25707f', '#5d6b1f', '#6a4632', '#7d3b5c'];

function paintAvatar(node, name, src, seed = 0) {
  const sig = name + '|' + src;
  if (node.sig === sig) return node;
  node.sig = sig;
  node.style.backgroundImage = src ? `url("${src}")` : '';
  node.style.backgroundColor = HUES[seed % HUES.length];
  node.textContent = src ? '' : [...(name || '?')][0].toUpperCase();
  return node;
}

async function shrinkPicture(file) { // center crop to 128 px so it is quick to share
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(img.naturalWidth, img.naturalHeight), size = 128;
    const c = el('canvas', { width: size, height: size }), x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, size, size);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

function profileFields(draft) {
  const av = el('.avatar');
  const clear = el('button.link.muted', { type: 'button', onclick: () => { draft.avatar = ''; paint(); } }, t('removePicture'));
  const paint = () => { paintAvatar(av, draft.name, draft.avatar); clear.hidden = !draft.avatar; };
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    if (!file.files[0]) return;
    try { draft.avatar = await shrinkPicture(file.files[0]); paint(); draft.changed?.(); } catch { toast(t('err_picture')); }
    file.value = '';
  } });
  const name = el('input.field', { value: draft.name, placeholder: t('namePlaceholder'), autocomplete: 'nickname', oninput: e => !e.isComposing && tidy(), oncompositionend: () => tidy() });
  name.setAttribute('aria-describedby', 'name-rule');
  const tidy = () => {
    const ok = cleanName(name.value);
    rule.classList.toggle('hit', ok !== name.value);
    if (ok !== name.value) name.value = ok;
    draft.name = ok;
    paint();
    draft.changed?.();
  };
  const rule = el('small', { id: 'name-rule' }, t('nameRule', { n: NAME_MAX }));
  paint();
  return el('div', {}, el('.me', {},
    el('button.pic', { type: 'button', ariaLabel: t('changePicture'), title: t('changePicture'), onclick: () => file.click() }, av),
    el('label', {}, t('yourName'), el('span.namebox', {}, name,
      el('button.reroll', { type: 'button', title: t('randomName'), ariaLabel: t('randomName'), onclick: () => { name.value = randomName(); tidy(); } }, icon(DICE))), rule), file), clear);
}
const saveMe = d => { me.name = d.name.trim(); me.avatar = d.avatar; for (const s of ['', mySlot]) { store.set('name' + s, me.name); store.set('avatar' + s, me.avatar); } };
const profile = () => ({ name: me.name, avatar: me.avatar });

function dialog(...kids) {
  const d = el('dialog', { onclose: () => d.remove(), onclick: e => { if (e.target === d) d.close(); } }, el('div', {}, kids.map(k => typeof k === 'function' ? k(() => d.close()) : k)));
  d.tabIndex = -1;
  document.body.append(d);
  d.showModal();
  d.focus({ preventScroll: true }); // otherwise the browser jumps to the first button, often at the bottom
  d.scrollTop = 0;
  return d;
}
function editProfile() {
  const draft = { ...me };
  dialog(el('h2', {}, t('profile')), profileFields(draft), close => el('.row', {},
    el('button.btn.primary', { onclick: () => { saveMe(draft); net?.send({ t: 'profile', ...profile() }); close(); } }, t('save')),
    el('button.btn', { onclick: close }, t('cancel'))));
}
function credit() {
  const [before, rest] = t('madeBy', { maker: '\u0000', claude: '\u0001' }).split('\u0000'), [mid, end] = rest.split('\u0001');
  return el('p.credit', {}, before, el('strong', {}, 'Nvertd'), mid, el('a', { href: 'https://claude.ai', target: '_blank', rel: 'noopener' }, 'Claude'), end);
}
function howTo() {
  dialog(el('h2', {}, t('howTo')), el('dl', {}, t('rules').map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))), credit(),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
}

const buildLine = (text = `build ${BUILD}`) => el('.build', {}, el('small.muted', {}, text),
  el('button.logbtn', { type: 'button', title: t('changes'), ariaLabel: t('changes'), onclick: e => { e.currentTarget.closest('dialog')?.close(); changeLog(); } }, icon(HISTORY)));
function changeLog() {
  const day = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  let shown;
  dialog(el('h2', {}, t('changes')), el('ol.timeline', { tabIndex: 0 }, CHANGES.flatMap(c => c.items.map((x, i) => {
    const same = shown === (shown = x.build); // a build is named once, on its first entry
    return el('li', {}, el('.when', {}, !i && el('time', { dateTime: c.date }, day.format(new Date(c.date))), !same && el('small', {}, x.build)), el('span', {}, x.en));
  }))),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
}

// ---- Identity: survives reloads, but separate tabs are separate players -----
let mySlot = 'x';
async function myKey() {
  const make = slot => {
    let k = store.get('key' + slot);
    if (!k) store.set('key' + slot, k = crypto.randomUUID());
    return k;
  };
  const claim = slot => { mySlot = slot; return make(slot); };
  if (!navigator.locks) return claim(0);
  let hint = '';
  try { hint = sessionStorage.getItem('merlins-secret:slot'); } catch {}
  for (const slot of [...new Set([hint || 0, 0, 1, 2, 3, 4, 5, 6, 7].map(Number))]) {
    const got = await new Promise(done => {
      navigator.locks.request('merlins-secret-slot-' + slot, { ifAvailable: true }, lock => {
        done(!!lock);
        if (lock) return new Promise(() => {}); // held until this tab closes
      });
    });
    if (got) { try { sessionStorage.setItem('merlins-secret:slot', slot); } catch {} return claim(slot); }
  }
  return crypto.randomUUID();
}
const keyReady = myKey();

// ---- Session ---------------------------------------------------------------
let net, state, avatars = {}, code = '', table;
const codeFromLink = () => (location.hash.slice(1).toUpperCase().match(/^[A-Z0-9]{5}$/) ?? [''])[0];
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

async function enter(room, create, debug) {
  if (!me.name) saveMe({ ...me, name: randomName() });
  code = room;
  Object.assign(trace, { lines: [], stage: 0, tries: 0, began: Date.now(), onChange: null });
  connecting();
  const key = await keyReady;
  if (code !== room) return;
  net?.close();
  net = connect({ code, key, create, debug, profile, onMessage, onStatus: s => { if (s === 'lost' && state) toast(t('reconnecting')); } });
}
// ---- Connection status and report ------------------------------------------
const inApp = () => (navigator.userAgent.match(/\b(Line|FBAN|FBAV|Instagram|MicroMessenger|Discord|Telegram)\b/i) ?? [])[1] ?? (/; wv\)/.test(navigator.userAgent) ? 'app webview' : 'none');
const reportText = () => [
  `Merlin’s Secret connection report`,
  `version ${VERSION}, build ${BUILD}, ${new Date().toISOString()}`,
  `room ${code}, ${state ? 'joined' : 'not joined, reached step ' + trace.stage + ' of 2'}, attempts ${trace.tries}`,
  `online ${navigator.onLine}, network ${navigator.connection?.type ?? navigator.connection?.effectiveType ?? 'unknown'}, in-app browser ${inApp()}`,
  navigator.userAgent, '', ...trace.lines].join('\n');
async function copyReport() {
  try { await navigator.clipboard.writeText(reportText()); toast(t('reportCopied')); } catch { prompt(t('copyReport'), reportText()); }
}
// Opens a new GitHub issue with the report filled in. The link is built when it is
// pressed, so it always holds the latest lines.
function issueUrl() {
  const role = !state ? 'joining' : state.you === state.host ? 'host' : 'player';
  const title = `Connection report: ${role}, room ${code}${state ? '' : `, stuck after step ${trace.stage} of 2`}`;
  const all = reportText().split('\n'), head = all.slice(0, 6);
  let log = all.slice(6);
  const build = () => `https://github.com/${REPORT_REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('```\n' + [...head, ...log].join('\n') + '\n```\n')}`;
  while (build().length > 7500 && log.length > 1) log = ['(older lines left out)', ...log.slice(log[0].startsWith('(older') ? 2 : 1)]; // GitHub refuses longer addresses
  return build();
}
const sendButton = cls => {
  const a = el('a.btn' + cls, { href: '#', target: '_blank', rel: 'noopener' }, t('sendReport'));
  const fresh = () => { a.href = issueUrl(); };
  a.addEventListener('click', fresh);
  a.addEventListener('auxclick', fresh);
  return a;
};
function connInfo() {
  dialog(el('h2', {}, t('connInfo')), el('p', {}, t('connIntro')), el('pre.log', { tabIndex: 0 }, reportText()), el('p.muted', {}, t('reportNote')),
    close => el('.row', {}, sendButton('.primary'), el('button.btn', { onclick: copyReport }, t('copyReport')), el('button.btn', { onclick: close }, t('close'))));
}
function connecting() {
  const began = Date.now(), steps = ['stepServer', 'stepJoin'].map(k => el('li', {}, t(k)));
  const why = el('p.why', { role: 'status' }), tries = el('p.muted'), log = el('pre.log', { tabIndex: 0 });
  const more = el('details', {}, el('summary', {}, t('details')), log);
  const copy = el('button.btn', { onclick: copyReport }, t('copyReport')), send = sendButton('.primary'), privacy = el('small.muted', {}, t('reportNote'));
  screen(el('.home', {}, el('div.homebox', {}, el('h2', {}, t('connecting')), el('ol.steps', {}, steps), why, tries, more,
    el('.row', {}, send, copy, el('button.btn', { onclick: () => quit() }, t('cancel'))), privacy, buildLine(`v${VERSION} \u00b7 ${BUILD}`))));
  let best = 0; // the furthest any attempt got says most about the cause
  const paint = () => {
    if (!log.isConnected) { clearInterval(tick); trace.onChange = null; return; }
    best = Math.max(best, trace.stage);
    steps.forEach((s, i) => { s.className = i < trace.stage ? 'done' : i === trace.stage ? 'now' : ''; });
    const slow = Date.now() - began > 8000 || trace.tries > 1;
    for (const e of [why, tries, more, copy, send, privacy]) e.hidden = !slow;
    if (!slow) return;
    why.textContent = t('slow') + ' ' + t(best ? 'whyRoom' : 'whyServer');
    tries.textContent = t('attempt', { n: Math.max(1, trace.tries) });
    if (log.textContent !== trace.lines.join('\n')) log.textContent = trace.lines.join('\n');
  };
  const tick = setInterval(paint, 1000);
  trace.onChange = () => queueMicrotask(paint);
  paint();
}
function onMessage(msg) {
  if (msg.t === 'error') {
    if (msg.code === 'taken') return enter(newCode(), true, wantDebug);
    if (['missing', 'removed'].includes(msg.code) && store.get('last' + mySlot) === code) store.set('last' + mySlot, '');
    return quit(t('err_' + msg.code));
  }
  if (msg.t === 'notice') return toast(t('notice_' + msg.code, { name: msg.name }));
  if (msg.t === 'log') return showLogs(msg.entries);
  if (msg.t === 'avatars') avatars = msg.avatars;
  if (msg.t === 'state') {
    if (!state) { history.replaceState(null, '', '#' + code); store.set('room' + mySlot, code); store.set('last' + mySlot, code); if (msg.debug) net.send({ t: 'note', text: device() }); }
    state = msg;
    store.set('lastAt' + mySlot, Date.now());
  }
  if (state) render();
}
// The way back to a room lasts this long after leaving it.
const BACK_MS = 10 * 60 * 1000;
addEventListener('pagehide', () => { if (state) store.set('lastAt' + mySlot, Date.now()); });
const alone = () => !state.players.some(p => p.online && p.id !== state.you);
function quit(error) {
  if (state) {
    store.set('lastAt' + mySlot, Date.now());
    if (alone()) store.set('last' + mySlot, ''); // nobody is left to go back to
    if (!error) net?.send({ t: 'leave' }); // so the room knows it wasn't a lost connection
  }
  net?.close();
  table?.stop();
  net = state = table = null;
  avatars = {};
  code = '';
  store.set('room' + mySlot, '');
  history.replaceState(null, '', location.pathname + location.search);
  home(error);
}
// Everything about this room or game in one place. Ending and leaving still ask first.
// It closes by itself when the border has drained.
const SETTINGS_MS = 3250;
const settingsButton = () => el('button.link.iconbtn', { type: 'button', title: t('settings'), ariaLabel: t('settings'), onclick: settings }, icon(GEAR));
function settings() {
  const option = (path, label, run, cls = '') => close => el('button.btn.option' + cls, { type: 'button', onclick: () => { close(); run(); } }, icon(path), label);
  const d = dialog(el('h2', {}, t('settings')), close => el('.options', {},
    option(SIGNAL, t('connInfo'), connInfo)(close),
    state.you === state.host && state.game && state.game.phase !== 'over' && option(STOP, t('endGame'), endGame)(close),
    option(EXIT, t('leave'), leave, '.danger')(close)),
    buildLine(),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
  d.classList.add('settings');
  const ring = el('span.countdown', { ariaHidden: 'true' });
  ring.innerHTML = '<svg><rect pathLength="1"/></svg>';
  ring.style.setProperty('--ms', SETTINGS_MS + 'ms');
  d.append(ring);
  const timer = setTimeout(() => d.close(), SETTINGS_MS);
  d.addEventListener('close', () => clearTimeout(timer));
}
function endGame() {
  dialog(el('h2', {}, t('endSure')), el('p', {}, t('endText')), close => el('.row', {},
    el('button.btn.primary.first', { onclick: close }, t('keepPlaying')), el('button.btn.danger', { onclick: () => { close(); net?.send({ t: 'lobby' }); } }, t('endGame'))))
    .querySelector('.first').focus({ preventScroll: true }); // Enter keeps playing
}
function leave() {
  dialog(el('h2', {}, t('leaveSure')), el('p', {}, t(alone() ? 'leaveLast' : 'leaveText')), close => el('.row', {},
    el('button.btn.primary.first', { onclick: close }, t('stay')), el('button.btn.danger', { onclick: () => { close(); quit(); } }, t('leave'))))
    .querySelector('.first').focus({ preventScroll: true }); // Enter stays
}
async function copyCode() {
  try { await navigator.clipboard.writeText(code); toast(t('codeCopied')); } catch { prompt(t('copyCode'), code); }
}
async function copyLink() {
  try { await navigator.clipboard.writeText(location.href); toast(t('copied')); } catch { prompt(t('copyLink'), location.href); }
}

// ---- Debug mode ------------------------------------------------------------
let wantDebug = false;
const device = () => `device ${innerWidth}x${innerHeight} ${navigator.userAgent}`;
const report = text => { if (state?.debug) net?.send({ t: 'note', text: 'error ' + text }); };
addEventListener('error', e => report(`${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', e => report(String(e.reason)));

function debugSetting() {
  const info = el('p.info', { id: 'debug-info', hidden: true }, t('debugInfo'));
  const more = el('button.infobtn', { type: 'button', title: t('debugWhat'), ariaLabel: t('debugWhat'), ariaExpanded: 'false', onclick: () => {
    info.hidden = !info.hidden;
    more.ariaExpanded = String(!info.hidden);
  } }, 'i');
  more.setAttribute('aria-controls', 'debug-info');
  const box = el('input', { type: 'checkbox', checked: wantDebug, onchange: () => { wantDebug = box.checked; } });
  box.setAttribute('role', 'switch');
  return el('.setting', {}, el('.settingrow', {}, el('label', {}, box, el('span', {}, t('debug'))), more), info);
}
// The debug page: every entry, newest first. Those chosen are saved or downloaded as one file.
function showLogs(entries) {
  if (!entries?.length) return;
  const list = entries.toReversed(), chosen = new Set([list[0]]);
  const boxes = list.map(e => el('input', { type: 'checkbox', checked: chosen.has(e), onchange: ev => { if (ev.target.checked) chosen.add(e); else chosen.delete(e); paint(); } }));
  const all = el('input', { type: 'checkbox', onchange: () => { list.forEach((e, i) => { boxes[i].checked = all.checked; if (all.checked) chosen.add(e); else chosen.delete(e); }); paint(); } });
  const save = el('a.btn.primary', { target: '_blank', rel: 'noopener' }), get = el('a.btn', {}, t('logDownload')), long = el('p.muted', { hidden: true }, t('logLong'));
  const paint = () => {
    const picked = list.filter(e => chosen.has(e));
    all.checked = picked.length === list.length;
    all.indeterminate = picked.length > 0 && !all.checked;
    URL.revokeObjectURL(get.href);
    for (const a of [save, get]) { a.removeAttribute('href'); a.ariaDisabled = String(!picked.length); }
    long.hidden = true;
    save.textContent = t('logSave');
    if (!picked.length) return;
    const file = logFile(picked, { title: 'Merlin\u2019s Secret', code, backend: 'cloudflare', build: BUILD, connections: trace.lines });
    const github = githubLink(file, REPORT_REPO, LOG_BRANCH);
    save.href = github.href;
    save.textContent = t(github.fits ? 'logSave' : 'logUpload');
    long.hidden = github.fits;
    get.href = URL.createObjectURL(new Blob([file.text], { type: 'text/plain' }));
    get.download = file.name;
  };
  paint();
  dialog(el('h2', {}, t('getLog')), el('p.muted', {}, t('logIntro')),
    el('.logs', {}, el('.logpick', {}, list.length > 1 && el('label.all', {}, all, t('logAll')), el('.loglist', {}, list.map((e, i) => el('label', {}, boxes[i], entryName(e))))),
      el('.logview', {}, el('small.muted', {}, t('logLatest', { name: entryName(list[0]) })), el('pre.log', { tabIndex: 0 }, list[0].lines.join('\n')))),
    long, close => el('.row', {}, save, get, el('button.btn', { onclick: close }, t('close')))).classList.add('debugpage');
}
const debugTools = () => !state.debug ? null : state.you === state.host
  ? tool(BUG, t('getLog'), () => net.send({ t: 'log' }), '.debugtag')
  : el('span.debugtag', { title: t('debugInfo') }, t('debugOn'));

// White on the dark theme, black on the light one, with a quiet border around it.
function qr() {
  const q = qrcode(0, 'M');
  q.addData(location.href);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  const box = el('.qr', { role: 'img', ariaLabel: t('qrLabel', { code }) });
  box.innerHTML = `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
  return box;
}

const screen = node => {
  table?.stop(); table = null;
  // Room redraws, such as someone joining, leave Settings open.
  if (!(node.matches('.lobby') && $app.querySelector('.lobby'))) document.querySelector('dialog.settings')?.close();
  $app.replaceChildren(node);
  keepBarShrunk(node.matches('.game'));
};

// ---- Home ------------------------------------------------------------------
// Takes the button away once its time is up or everyone has left the room.
function watchBack(button, room, until, gone) {
  let empty = 0;
  const check = async () => {
    if (!button.isConnected) return;
    const here = Date.now() < until && !document.hidden ? await playersHere(room) : null; // null: could not tell
    if (!button.isConnected) return;
    empty = here === 0 ? empty + 1 : 0;
    // Asked twice, because players who only lost their connection are back within seconds.
    if (Date.now() >= until || empty > 1) {
      if (store.get('last' + mySlot) === room) store.set('last' + mySlot, '');
      button.remove();
      return gone();
    }
    setTimeout(check, Math.min(empty ? 3000 : 5000, Math.max(0, until - Date.now())));
  };
  check();
}
function home(error) {
  const invited = codeFromLink(), until = Number(store.get('lastAt' + mySlot)) + BACK_MS;
  if (Date.now() >= until) store.set('last' + mySlot, '');
  const last = store.get('last' + mySlot);
  const back = last && !invited && el('button.btn.primary', { onclick: () => enter(last, false) }, t('backTo', { code: last }));
  const create = el('button.btn' + (back ? '' : '.primary'), { onclick: () => enter(newCode(), true, wantDebug) }, t('createRoom'));
  const err = el('p.error', { role: 'alert', hidden: !error }, error || '');
  const draft = { ...me, changed: () => saveMe(draft) };
  const field = el('input.field', { maxLength: 5, placeholder: t('roomCode'), ariaLabel: t('roomCode'), autocomplete: 'off', spellcheck: false });
  const join = e => {
    e.preventDefault();
    const c = field.value.trim().toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(c)) return enter(c, false);
    err.textContent = t('err_code');
    err.hidden = false;
  };
  screen(el('.home', {}, el('.corner.left.keep', {}, el('a.link.iconbtn', { href: 'https://nvertd.github.io/Nvertd-Games/', title: t('allGames'), ariaLabel: t('allGames') }, icon(HOUSE))), el('.corner', {}, fullButton() ?? '', themeButton()), el('div.homebox.split', {},
    el('.brand', {}, fan(), el('h1', {}, t('title')), credit(), el('p', {}, t('tagline'))),
    el('.setup', {}, profileFields(draft), err,
    el('.actions', {},
      back,
      invited
        ? el('button.btn.primary', { onclick: () => enter(invited, false) }, t('joinRoom', { code: invited }))
        : [create, debugSetting(),
           el('form.joinrow', { onsubmit: join }, field, el('button.btn', {}, t('join')))],
      el('button.btn', { onclick: howTo }, t('howTo'))), buildLine()))));
  if (back) watchBack(back, last, until, () => create.classList.add('primary'));
}

// ---- Lobby -----------------------------------------------------------------
const nameOf = id => state.players.find(p => p.id === id)?.name ?? '';
const seedOf = id => Number(id.slice(1)) - 1;
const face = id => paintAvatar(el('.avatar'), nameOf(id), avatars[id], seedOf(id));

// The host chooses who starts; everyone else only sees the current choice.
function firstPicker(host) {
  const label = id => id === null ? [icon(DICE), t('random')] : [face(id), el('span.who', {}, nameOf(id))];
  const pick = state.pick ?? null;
  if (!host) return el('.first-shown', {}, el('span.muted', {}, t('goesFirst')), el('span.choice', {}, label(pick)));
  const option = id => el('button', { type: 'button', ariaPressed: String(pick === id), onclick: () => net.send({ t: 'first', id }) }, label(id));
  return el('.first-pick', {}, el('p.muted', {}, t('goesFirst')), el('.segment', { role: 'group', ariaLabel: t('goesFirst') }, option(null), state.players.filter(p => p.online).map(p => option(p.id))));
}


// Characters the host adds to the game. Those that don't fit the player count are locked.
function extrasPicker(host, online) {
  const n = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, online)), used = fitting(state.extras, n), room = PLOTTERS[n] - 1;
  const names = t('extra'), info = t('extraInfo');
  const head = el('p.muted', {}, `${t('extras')}. ${t('extraFit', { n, k: room })}`);
  if (!host) return el('.first-shown', {}, el('span.muted', {}, t('extras')), el('span.choice.many', {}, used.map(k => names[k]).join(t('sep')) || t('noExtras')));
  return el('.first-pick', {}, head, el('.toggles', { role: 'group', ariaLabel: t('extras') }, EXTRA_KEYS.map(k => {
    const on = used.includes(k), full = !on && used.length >= room;
    return el('button', { type: 'button', ariaPressed: String(on), disabled: full, title: info[k], onclick: () => {
      // Make room first, so that a choice left over from a larger group never jumps the queue.
      for (const x of state.extras) if (x !== k && !used.includes(x)) net.send({ t: 'extra', key: x, on: false });
      net.send({ t: 'extra', key: k, on: !on });
    } }, art(k === 'percival' ? 'percival' : k), el('b', {}, names[k]), el('small', {}, info[k]));
  })));
}

function lobby() {
  const host = state.you === state.host, online = state.players.filter(p => p.online).length, enough = online >= MIN_PLAYERS;
  const act = (path, label, onclick) => el('button.act', { type: 'button', title: label, ariaLabel: label, onclick }, icon(path));
  const rows = state.players.map(p => el('li' + (p.online ? '' : '.gone'), {}, face(p.id), el('span.who', {}, p.name),
    p.id === state.host && el('span.crown', { title: t('host'), role: 'img', ariaLabel: t('host') }, icon(CROWN)),
    !p.online && el('small.muted', {}, t('offline')),
    p.id === state.you ? act(PEN, t('editProfile'), editProfile)
      : host && act(CROSS, t('removePlayer', { name: p.name }), () => net.send({ t: 'kick', id: p.id }))));
  while (rows.length < MIN_PLAYERS || (rows.length % 2 && rows.length < MAX_PLAYERS)) rows.push(el('li.empty', {}, el('.avatar'), el('span.who', {}, t('openSeat'))));
  const exit = el('button.link.iconbtn', { type: 'button', title: t('leave'), ariaLabel: t('leave'), onclick: leave }, icon(EXIT));
  screen(el('.home.lobby', {}, el('.corner.left', {}, exit), el('.corner', {}, debugTools(),
    el('button.btn.howto', { type: 'button', onclick: howTo }, t('howTo')),
    settingsButton(), fullButton() ?? '', themeButton()), el('div.homebox', {},
    el('.lobbyside', {}, el('.share', {},
      el('button.qrbtn', { type: 'button', title: t('copyLink'), ariaLabel: t('copyLink'), onclick: copyLink }, qr(), el('small.muted', {}, t('clickCopy'))),
      el('.coderow', {}, el('h1', {}, code), el('button.iconbtn', { type: 'button', title: t('copyCode'), ariaLabel: t('copyCode'), onclick: copyCode }, icon(COPY)))),
      el('ul.roster', {}, rows)),
    el('.lobbyside', {},
      extrasPicker(host, online),
      enough && firstPicker(host),
      host && el('button.btn.primary', { disabled: !enough, onclick: () => net.send({ t: 'start' }) }, t('start')),
      el('p.muted', {}, !enough ? t('needPlayers', { n: MIN_PLAYERS - online })
        : t('sides', { loyal: online - PLOTTERS[online], plot: PLOTTERS[online] }) + (host ? '' : '. ' + t('waitHost', { name: nameOf(state.host) })))))));
}

// ---- Characters ------------------------------------------------------------
const roleName = r => t('role')[r][0];
const questName = d => t('quest')[d];
function roleCard(role) {
  return el('.rolecard.' + sideOf(role), {}, art(role), el('b', {}, roleName(role)), el('small', {}, t('side')[sideOf(role)]));
}
// The home page's three cards. They lean toward the pointer, and a tap turns one over to
// somebody else: nobody here is who they seem.
function fan() {
  const shown = ['percival', 'assassin', 'merlin'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return el('.fan', { ariaHidden: 'true' }, shown.map((first, i) => {
    const front = el('.facing.' + first, {}, roleCard(first)), sides = el('.sides', {}, front, cardBack()), card = el('.turncard', {}, sides);
    card.style.setProperty('--i', i);
    const lean = (x, y) => { card.style.setProperty('--x', x); card.style.setProperty('--y', y); };
    const follow = e => {
      const r = card.getBoundingClientRect();
      card.classList.add('near');
      lean(((e.clientX - r.left) / r.width - .5).toFixed(3), ((e.clientY - r.top) / r.height - .5).toFixed(3));
    };
    const rest = () => { card.classList.remove('near'); lean(0, 0); };
    card.addEventListener('pointerdown', follow);
    card.addEventListener('pointermove', follow);
    for (const type of ['pointerleave', 'pointercancel']) card.addEventListener(type, rest);
    let turning = false;
    const swap = () => {
      const others = Object.keys(t('role')).filter(r => !shown.includes(r));
      shown[i] = others[Math.floor(Math.random() * others.length)];
      front.className = 'facing ' + shown[i];
      front.replaceChildren(roleCard(shown[i]));
    };
    card.addEventListener('click', () => {
      if (turning) return;
      if (still) return swap();
      turning = true;
      const turn = (from, to, easing) => sides.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }], { duration: 320, easing, fill: 'forwards' });
      const away = turn(0, 180, 'ease-in');
      away.onfinish = () => {
        swap(); // while only the back shows
        const back = turn(180, 360, 'cubic-bezier(.3, .7, .2, 1)');
        back.onfinish = () => { away.cancel(); back.cancel(); turning = false; };
      };
    });
    return card;
  }));
}
const cardBack = () => el('.rolecard.back', {}, icon(STAR));
const person = (id, more) => el('.wperson', {}, face(id), el('span.pname', {}, nameOf(id)), more ?? '');
// Everything this player knows. Shown only when they ask for it, in case others can see the screen.
function secrets(g) {
  const { role, knows } = g.me, has = r => g.roles.includes(r);
  const extra = role === 'merlin' && has('mordred') ? t('hiddenOne') : sideOf(role) === 'plot' && role !== 'oberon' && has('oberon') ? t('loneOne') : '';
  return el('.secrets', {}, roleCard(role), el('.told', {}, el('p', {}, t('role')[role][1]),
    knows.length ? el('.known.' + knows[0].as, {}, el('b', {}, t('know')[knows[0].as]), el('.faces', {}, knows.map(k => person(k.id)))) : el('p.muted', {}, t('knowNone')),
    extra && el('p.muted', {}, extra)));
}
// Good and evil characters in this game, without saying who has them.
function inPlay(g) {
  const count = new Map();
  for (const r of g.roles) count.set(r, (count.get(r) ?? 0) + 1);
  return el('.inplay', {}, el('small.muted', {}, t('inPlay')), el('.chips', {}, [...count].map(([r, n]) => el('span.chip.' + sideOf(r), {}, art(r), roleName(r) + (n > 1 ? ` \u00d7${n}` : '')))));
}
function peek() {
  const g = state.game;
  if (!g?.me) return;
  const d = dialog(secrets(g), inPlay(g), close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
  d.setAttribute('aria-label', t('yourRole'));
}

// ---- Table: built once per game, then updated in place so things can animate -
const act = msg => net?.send({ no: state.game.no, step: state.step, ...msg });
// A border that drains until what it surrounds goes away.
function countdown(ms) {
  const ring = el('span.countdown', { ariaHidden: 'true' });
  ring.innerHTML = '<svg><rect pathLength="1"/></svg>';
  ring.style.setProperty('--ms', ms + 'ms');
  return ring;
}

// On iPhones only a finger can shrink the address bar. This asks for that swipe when the table opens
// with the bar showing. The swipe goes through to the page, and the window leaves as it starts.
const SWIPE_MS = 4000, SWIPED = 10; // ms, px
function swipeTip() {
  const ring = el('span.countdown', { ariaHidden: 'true' }), hand = el('.swipehand', { ariaHidden: 'true' });
  ring.innerHTML = '<svg><rect pathLength="1"/></svg>';
  ring.style.setProperty('--ms', SWIPE_MS + 'ms');
  hand.innerHTML = SWIPE;
  const tip = el('.swipetip', { role: 'status' }, el('.swipebox', {}, hand, el('h2', {}, t('swipeUp')), el('p.muted', {}, t('swipeWhy')), ring));
  const listening = new AbortController(), { signal } = listening, top = scrollY;
  let touching = false, startY = 0;
  const leave = () => { tip.style.pointerEvents = 'none'; setTimeout(() => tip.remove(), 200); };
  const close = () => {
    if (signal.aborted) return;
    listening.abort();
    clearTimeout(timer);
    tip.classList.add('gone');
    // It must stay under the finger until that lifts. Otherwise the page never hears that it did,
    // and the swipe can land on the table below instead of the page.
    if (!touching) leave();
  };
  const timer = setTimeout(close, SWIPE_MS);
  tip.addEventListener('touchstart', e => { touching = true; startY = e.touches[0].clientY; }, { passive: true });
  tip.addEventListener('touchmove', e => { if (startY - e.touches[0].clientY > SWIPED) close(); }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) tip.addEventListener(type, e => {
    touching = e.touches.length > 0;
    if (signal.aborted && !touching) leave();
  }, { passive: true });
  addEventListener('scroll', () => { if (scrollY - top > SWIPED) close(); }, { signal, passive: true });
  addEventListener('resize', () => { if (!barShowing()) close(); }, { signal });
  document.body.append(tip);
  return close;
}
function buildTable(g) {
  const T = { no: g.no, step: null, people: [], quests: [], sel: null, looked: false, timers: new Set() };
  T.after = (ms, fn) => { const id = setTimeout(() => { T.timers.delete(id); if (table === T) fn(); }, ms); T.timers.add(id); };
  T.stop = () => { T.timers.forEach(clearTimeout); clearTimeout(T.asking); T.closeTip?.(); };
  const n = g.seats.length, mineAt = g.seats.findIndex(s => s.id === state.you);
  g.seats.forEach((s, i) => {
    const mine = i === mineAt, turn = (i - mineAt + n) % n, angle = Math.PI / 2 + turn / n * 2 * Math.PI;
    const P = { id: s.id, i, mine, avatar: el('.avatar'), name: el('span.name'), badge: el('span.badge'), note: el('span.note') };
    P.root = el('button.seat' + (mine ? '.self' : ''), { type: 'button', onclick: () => tapSeat(P.id) }, el('span.pic2', {}, P.avatar, P.badge), P.name, P.note);
    P.order = turn;
    P.root.style.setProperty('--x', Math.cos(angle).toFixed(4));
    P.root.style.setProperty('--y', Math.sin(angle).toFixed(4));
    T.people.push(P);
  });
  for (let d = 0; d < 5; d++) {
    const two = failsNeeded(n, d) > 1, b = el('button.quest', { type: 'button', onclick: () => history1(d) }, el('span.medal', {}, art('quest' + d)), el('span.need', {}, String(CREWS[n][d]), two && el('span.two', { title: t('twoFails') }, icon(BROKEN), icon(BROKEN))));
    T.quests.push(b);
  }
  T.pips = el('.pips', { role: 'img' }, Array.from({ length: MAX_REJECTS }, () => el('i')));
  T.status = el('.status', { role: 'status' });
  T.stage = el('.stage');
  T.extra = el('.extra');
  T.role = el('button.myrole', { type: 'button', title: t('peek'), ariaLabel: t('peek'), onclick: peek }, cardBack());
  const others = T.people.filter(P => !P.mine).sort((a, b) => a.order - b.order), self = T.people[mineAt];
  T.view = el('.game', {},
    el('header.top', {}, T.debug = el('span'), tool(BOOK, t('rulesShort'), howTo), settingsButton(), fullButton() ?? '', themeButton()),
    el('.table', {}, el('.core', {}, el('.track', {}, el('.quests', {}, T.quests), T.pips), el('.middle', {}, T.status, T.stage, T.extra)),
      el('.others', { role: 'group', ariaLabel: t('table') }, others.map(P => P.root)), el('.mine', {}, self.root, T.role)));
  screen(T.view);
  if (barShowing()) T.closeTip = swipeTip();
  return T;
}

function tapSeat(id) {
  const g = state.game, T = table;
  if (T.picking === 'crew') return act({ t: 'choose', id });
  if (T.picking === 'strike' && !g.seats.find(s => s.id === id).role) {
    T.sel = T.sel === id ? null : id;
    return drawTable();
  }
  if (id === state.you) editProfile();
}

// Who went on a past quest, who voted for it, and what came of it.
function history1(d) {
  const g = state.game, list = g.log.filter(x => x.quest === d), shown = shownQuests(g)[d];
  const names = ids => ids.map(nameOf).join(t('sep'));
  dialog(el('h2', {}, t('questTitle', { n: d + 1, name: questName(d) })),
    el('p.muted', {}, [t('needs', { n: CREWS[g.seats.length][d] }), failsNeeded(g.seats.length, d) > 1 && t('twoFails'), shown && `${t(shown.ok ? 'questOk' : 'questBad')}, ${failText(shown.fails)}`].filter(Boolean).join('. ') + '.'),
    list.length ? el('.past', {}, list.map(x => {
      const side = yes => g.seats.map(s => s.id).filter(id => x.votes[id] === yes);
      return el('.proposal' + (x.passed ? '.passed' : ''), {}, el('.phead', {}, el('span', {}, t('history', { name: nameOf(x.leader) })), el('b', {}, t(x.passed ? 'passed' : 'failed'))),
        el('p', {}, icon(SHIELD), names(x.crew)), side(true).length ? el('p.up', {}, icon(CHECK), names(side(true))) : '', side(false).length ? el('p.down', {}, icon(CROSS), names(side(false))) : '');
    })) : el('p', {}, t('noVotes')),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
}
const failText = n => fill(t('fails')[Math.min(n, 2)], { n });
// A quest's outcome stays off the track until its cards have turned over.
const shownQuests = g => (g.phase === 'result' ? g.quests.slice(0, -1) : g.quests);

const choiceCard = (cls, path, label, on, onclick, off, tip) => {
  const b = el('button.choicecard.' + cls + (on ? '.chosen' : ''), { type: 'button', disabled: !!off, title: tip, ariaPressed: String(on), onclick }, icon(path), el('b', {}, label));
  return b;
};
const button = (label, onclick, cls = '', disabled = false) => el('button.btn' + cls, { type: 'button', onclick, disabled }, label);
const namesOf = ids => ids.map(nameOf).join(t('sep'));

// The middle of the table for each step: a headline, a line below it, cards and buttons.
function middle(T, g, missing) {
  const you = state.you, mine = g.acting.includes(you), size = CREWS[g.seats.length][g.quest], leader = nameOf(g.leader);
  if (missing.length) return { head: t('waiting', { names: namesOf(missing) }) };
  switch (g.phase) {
    case 'roles':
      if (!T.looked && mine) return { head: t('yourRole'), small: t('alone'), stage: [el('button.flip', { type: 'button', onclick: () => { T.looked = true; drawTable(); } }, cardBack(), el('b', {}, t('flip')))] };
      return { head: t('yourRole'), stage: [secrets(g), inPlay(g)], extra: mine ? [button(t('ready'), () => act({ t: 'ready' }), '.primary')] : [el('small.muted', {}, t('waitReady', { names: namesOf(g.acting) }))] };
    case 'crew':
      return mine ? { head: t('pickCrew', { n: size }), small: t('pickCrewSmall'), extra: [button(t('send'), () => act({ t: 'propose' }), '.primary', g.crew.length !== size)] }
        : { head: t('theyPick', { name: leader, n: size }), small: t('questTitle', { n: g.quest + 1, name: questName(g.quest) }) };
    case 'vote': {
      const cast = yes => () => act({ t: 'vote', yes }), last = g.rejects === MAX_REJECTS - 1;
      return { head: t('voteOn', { n: size }), small: last ? t('lastChance') : t('voteSmall'), warn: last, stage: [el('.cards' + (g.me.vote === null ? '' : '.picked'), {},
        choiceCard('yes.token', CHECK, t('approve'), g.me.vote === true, cast(true)), choiceCard('no.token', CROSS, t('reject'), g.me.vote === false, cast(false)))] };
    }
    case 'votes': {
      const x = g.log.at(-1), up = Object.values(x.votes).filter(Boolean).length;
      return { stage: [el('.panel' + (x.passed ? '.good' : '.bad'), {}, el('h2', {}, t(x.passed ? 'passed' : 'failed')), el('.score', {}, el('span.up', {}, icon(CHECK), String(up)), el('span.down', {}, icon(CROSS), String(g.seats.length - up))), countdown(VOTES_MS))] };
    }
    case 'task': {
      if (!g.crew.includes(you)) return { head: t('theyPlay'), small: t('cards', { n: g.crew.length - g.acting.length, all: g.crew.length }) };
      const loyal = sideOf(g.me.role) === 'loyal', use = fail => () => act({ t: 'play', fail });
      return { head: t('playCard'), small: t(loyal ? 'loyalOnly' : 'plotMay'), stage: [el('.cards' + (g.me.card === null ? '' : '.picked'), {},
        choiceCard('yes', CUP, t('success'), g.me.card === false, use(false)), choiceCard('no', BROKEN, t('fail'), g.me.card === true, use(true), loyal))] };
    }
    case 'result': {
      const d = g.quests.at(-1), all = d.crew.length, step = CARD_MS + GAP_MS;
      const cards = Array.from({ length: all }, (_, i) => {
        const bad = i >= all - d.fails, c = el('.turner', {}, el('.side.behind', {}, icon(STAR)), el('.side.front.' + (bad ? 'no' : 'yes'), {}, icon(bad ? BROKEN : CUP)));
        c.style.setProperty('--at', 300 + i * step + 'ms');
        return c;
      });
      const text = el('.outcome', {}, el('h2', {}, t(d.ok ? 'questOk' : 'questBad')), el('p.muted', {}, failText(d.fails)));
      text.style.setProperty('--at', 300 + all * step + 'ms');
      return { stage: [el('.panel' + (d.ok ? '.good' : '.bad'), {}, el('.turners', {}, cards), text, countdown(resultMs(g)))] };
    }
    case 'strike': {
      if (!mine) return { head: t('strikeThey', { name: namesOf(g.acting) }), small: t('strikeTheySmall') };
      return { head: t('strikeYou'), small: t('strikeSmall'), extra: T.sel ? [button(t('strike', { name: nameOf(T.sel) }), () => { const id = T.sel; T.sel = null; act({ t: 'strike', id }); }, '.danger')] : [] };
    }
    default: return { head: t(g.winner === 'loyal' ? 'winLoyal' : 'winPlot'), small: whyText(g), extra: [button(t('result'), () => { T.hide = false; T.result.hidden = false; })] };
  }
}
const whyText = g => fill(t('why')[g.why], { name: g.target ? nameOf(g.target) : '' });

// The host can end the wait. It cannot be closed: it goes away when everyone is back.
function askHost(T, missing) {
  clearTimeout(T.asking);
  if (!missing.length || state.you !== state.host) {
    T.ask?.remove();
    T.ask = null;
    return;
  }
  const show = () => {
    if (table !== T) return;
    T.ask?.remove();
    T.ask = el('.ask', { role: 'alertdialog', ariaLabel: t('waitTitle') }, el('h2', {}, t('waitTitle')),
      el('.missing', {}, missing.map(id => el('.waitfor', {}, face(id), el('span.pname', {}, nameOf(id))))), el('p.muted', {}, t('waitText')),
      el('button.btn.danger', { onclick: () => net.send({ t: 'lobby' }) }, t('backToRoom')));
    T.view.append(T.ask);
  };
  if (T.ask) show();
  else T.asking = setTimeout(show, 1500); // a quick reload should not flash it
}

function drawTable() {
  const g = state.game;
  if (table?.no !== g.no) { table = buildTable(g); }
  const T = table, moved = T.step !== state.step, over = g.phase === 'over';
  T.step = state.step;
  if (moved) T.sel = null;
  const missing = over ? [] : g.seats.filter(s => !state.players.find(p => p.id === s.id)?.online).map(s => s.id);
  const busy = missing.length > 0, mine = !busy && g.acting.includes(state.you);
  T.picking = mine && ['crew', 'strike'].includes(g.phase) ? g.phase : null;
  T.debug.replaceChildren(debugTools() ?? '');
  T.view.classList.toggle('dealing', g.phase === 'roles');

  const size = CREWS[g.seats.length][g.quest], votes = g.phase === 'votes' ? g.log.at(-1).votes : null;
  for (const P of T.people) {
    const { role } = g.seats[P.i], gone = missing.includes(P.id), going = g.crew.includes(P.id) && !over && g.phase !== 'strike', leads = g.leader === P.id && !['roles', 'strike', 'over'].includes(g.phase);
    paintAvatar(P.avatar, nameOf(P.id), avatars[P.id], seedOf(P.id));
    P.name.textContent = nameOf(P.id);
    P.root.classList.toggle('turn', !busy && g.acting.includes(P.id));
    P.root.classList.toggle('away', gone);
    P.root.classList.toggle('going', going);
    P.root.classList.toggle('chosen', T.sel === P.id);
    P.root.classList.toggle('pick', T.picking === 'crew' ? going || g.crew.length < size : T.picking === 'strike' && !role);
    P.root.classList.toggle('plot', !!role && sideOf(role) === 'plot');
    P.root.classList.toggle('loyal', !!role && sideOf(role) === 'loyal');
    const marks = [leads && ['lead', CROWN, t('leader')], going && ['go', SHIELD, t('going')], votes && [votes[P.id] ? 'up' : 'down', votes[P.id] ? CHECK : CROSS, t(votes[P.id] ? 'votedYes' : 'votedNo')]].filter(Boolean);
    const sig = marks.map(m => m[0]).join();
    if (P.badge.sig !== sig) {
      P.badge.sig = sig;
      P.badge.replaceChildren(...marks.map(([cls, path, label]) => { const e = icon(path); e.className = 'icon mark ' + cls; e.title = label; return e; }));
    }
    P.note.textContent = role ? roleName(role) : '';
    P.root.ariaLabel = [nameOf(P.id), ...marks.map(m => m[2]), P.note.textContent].filter(Boolean).join(t('sep'));
  }
  const quests = shownQuests(g);
  T.quests.forEach((b, d) => {
    const x = quests[d], now = !over && g.phase !== 'strike' && g.quest === d;
    b.classList.toggle('ok', !!x?.ok);
    b.classList.toggle('lost', !!x && !x.ok);
    b.classList.toggle('now', now);
    b.title = b.ariaLabel = t('questTitle', { n: d + 1, name: questName(d) }) + (x ? `. ${t(x.ok ? 'questOk' : 'questBad')}, ${failText(x.fails)}` : '');
  });
  [...T.pips.children].forEach((p, i) => p.classList.toggle('on', i < g.rejects));
  T.pips.ariaLabel = T.pips.title = t('rejects', { n: g.rejects });
  T.role.hidden = g.phase === 'roles' || over;

  // Rebuilt only when it says something new, so nothing flickers while others vote.
  const sig = JSON.stringify([state.step, missing, T.looked, T.sel, g.me.vote, g.me.card, g.crew.length, g.phase === 'roles' || g.phase === 'task' ? g.acting : 0, state.players.map(p => p.name)]);
  if (T.sig !== sig) {
    T.sig = sig;
    const m = middle(T, g, missing);
    T.status.replaceChildren(m.head ? el('b', {}, m.head) : '', m.small ? el('small' + (m.warn ? '.warn' : ''), {}, m.small) : '');
    T.stage.replaceChildren(...(m.stage ?? []));
    T.extra.replaceChildren(...(m.extra ?? []));
  }
  askHost(T, missing);
  drawResult(T, g, over);
}

function drawResult(T, g, over) {
  const seen = !!T.result; // only the first showing is animated
  T.result?.remove();
  T.result = null;
  if (!over) return;
  const host = state.you === state.host, enough = state.players.filter(p => p.online).length >= MIN_PLAYERS;
  const team = side => g.seats.filter(s => sideOf(s.role) === side), lost = g.winner === 'loyal' ? 'plot' : 'loyal';
  const one = s => person(s.id, el('small.' + sideOf(s.role), {}, roleName(s.role)));
  T.result = el('.veil' + (seen ? '.seen' : ''), { hidden: !!T.hide }, el('.result.' + g.winner, { role: 'dialog', ariaLabel: t('result') },
    el('div', {}, el('.trophy', {}, icon(g.winner === 'loyal' ? CUP : BROKEN)), el('h2', {}, t(g.winner === 'loyal' ? 'winLoyal' : 'winPlot')), el('p.muted', {}, whyText(g))),
    el('.won', {}, team(g.winner).map(one)),
    el('.losers', {}, team(lost).map(one)),
    host ? el('.row', {}, el('button.btn.primary', { disabled: !enough, onclick: () => net.send({ t: 'start' }) }, t('again')), el('button.btn', { onclick: () => net.send({ t: 'lobby' }) }, t('backToRoom')),
        state.debug && el('button.btn.withicon', { onclick: () => net.send({ t: 'log' }) }, icon(BUG), t('getLog')))
      : el('p.muted', {}, t('waitAgain')),
    el('.row', {}, el('button.link', { onclick: () => { T.hide = true; T.result.hidden = true; } }, t('seeBoard')), !host && el('button.link', { onclick: leave }, t('leave')))));
  T.view.append(T.result);
}

function render() {
  if (state.game?.seats.some(s => s.id === state.you)) drawTable();
  else lobby();
}

// Reloading mid-game drops you straight back into your seat.
keyReady.then(() => {
  if (store.get('name' + mySlot)) Object.assign(me, { name: cleanName(store.get('name' + mySlot)), avatar: store.get('avatar' + mySlot) });
  if (!me.name) saveMe({ ...me, name: randomName() }); // kept until they change it
  const link = codeFromLink();
  if (link && store.get('room' + mySlot) === link) enter(link, false);
  else home();
});
addEventListener('hashchange', () => { const c = codeFromLink(); if (c && c !== code) { net?.close(); net = state = null; home(); } });
