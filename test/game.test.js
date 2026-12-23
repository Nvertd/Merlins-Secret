import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../docs/game.js';
import { Room, NAME_MAX } from '../docs/room.js';
import { FIRST, SECOND } from '../docs/names.js';
import { STRINGS } from '../docs/strings.js';
import { artSvg } from '../docs/art.js';
import { stamped } from '../stamp.js';
import { CHANGES } from '../docs/changes.js';

const below = n => Math.floor(Math.random() * n);
const ids = n => Array.from({ length: n }, (_, i) => 'p' + (i + 1));
const all = ['percival', 'mordred', 'oberon'];
// A game with known roles, in seat order.
function fixed(roles, start = 0) {
  const g = G.newGame(ids(roles.length), start, 1, [], below);
  g.seats.forEach((s, i) => { s.role = roles[i]; });
  g.phase = 'crew';
  return g;
}
const five = ['merlin', 'percival', 'knight', 'assassin', 'morgana'];
function propose(g, crew) { const l = G.leaderId(g); crew.forEach(id => assert.ok(G.choose(g, l, id))); assert.ok(G.propose(g, l)); }
function quest(g, crew, fails = []) {
  propose(g, crew);
  g.seats.forEach(s => G.vote(g, s.id, true));
  G.afterVotes(g);
  crew.forEach(id => assert.ok(G.play(g, id, fails.includes(id))));
}

test('sides and group sizes follow the published numbers', () => {
  assert.deepEqual([5, 6, 7, 8, 9, 10].map(n => G.PLOTTERS[n]), [2, 2, 3, 3, 3, 4]);
  for (let n = 5; n <= 10; n++) for (let m = 0; m < 8; m++) {
    const roles = G.rolesFor(n, all.filter((_, i) => m >> i & 1));
    assert.equal(roles.length, n);
    assert.equal(roles.filter(r => G.sideOf(r) === 'plot').length, G.PLOTTERS[n]);
    assert.ok(roles.includes('merlin') && roles.includes('assassin'));
    assert.equal(roles.includes('percival'), roles.includes('morgana'));
  }
  assert.equal(G.failsNeeded(6, 3), 1);
  assert.equal(G.failsNeeded(7, 3), 2);
  assert.equal(G.failsNeeded(7, 4), 1);
});

test('each character knows exactly what they should', () => {
  const g = fixed(['merlin', 'percival', 'knight', 'knight', 'knight', 'knight', 'assassin', 'morgana', 'mordred', 'oberon']);
  const k = id => G.knows(g, id).map(x => x.id);
  assert.deepEqual(k('p1'), ['p7', 'p8', 'p10']);
  assert.deepEqual(k('p2'), ['p1', 'p8']);
  assert.ok(G.knows(g, 'p2').every(x => x.as === 'percival'));
  assert.deepEqual(k('p3'), []);
  assert.deepEqual(k('p7'), ['p8', 'p9']);
  assert.deepEqual(k('p9'), ['p7', 'p8']);
  assert.deepEqual(k('p10'), []);
});

test('ties fail, five rejections lose, the lead moves on', () => {
  const g = fixed(['merlin', 'knight', 'knight', 'knight', 'assassin', 'traitor'], 4);
  for (let r = 0; r < 5; r++) {
    assert.equal(G.leaderId(g), g.seats[(4 + r) % 6].id);
    propose(g, ['p1', 'p2']);
    g.seats.forEach((s, i) => G.vote(g, s.id, i < 3));
    assert.equal(g.log.at(-1).passed, false);
    G.afterVotes(g);
  }
  assert.deepEqual([g.phase, g.winner, g.why], ['over', 'plot', 'rejects']);
});

test('only the leader picks, only in full, and votes can change until the last', () => {
  const g = fixed(five);
  assert.equal(G.choose(g, 'p2', 'p1'), false);
  G.choose(g, 'p1', 'p1');
  assert.equal(G.propose(g, 'p1'), false);
  G.choose(g, 'p1', 'p2');
  assert.equal(G.choose(g, 'p1', 'p3'), false);
  G.propose(g, 'p1');
  G.vote(g, 'p1', true);
  assert.ok(G.vote(g, 'p1', false));
  assert.equal(G.vote(g, 'nobody', true), false);
});

test('the loyal cannot betray, and nobody outside the group can play', () => {
  const g = fixed(five);
  propose(g, ['p1', 'p4']);
  g.seats.forEach(s => G.vote(g, s.id, true));
  G.afterVotes(g);
  assert.equal(G.play(g, 'p1', true), false);
  assert.equal(G.play(g, 'p2', false), false);
  G.play(g, 'p1', false);
  G.play(g, 'p4', true);
  assert.equal(g.quests[0].ok, false);
  assert.deepEqual(g.cards, {});
});

test('three failed quests win for the traitors', () => {
  const g = fixed(five);
  for (const c of [['p1', 'p4'], ['p1', 'p2', 'p4'], ['p1', 'p4']]) { quest(g, c, ['p4']); G.afterResult(g); }
  assert.deepEqual([g.phase, g.winner, g.why], ['over', 'plot', 'quests']);
});

test('three successful quests lead to the strike, which decides the game', () => {
  for (const [who, winner] of [['p1', 'plot'], ['p2', 'loyal']]) {
    const g = fixed(five);
    for (const c of [['p1', 'p2'], ['p1', 'p2', 'p3'], ['p1', 'p2']]) { quest(g, c); G.afterResult(g); }
    assert.equal(g.phase, 'strike');
    assert.equal(G.strike(g, 'p5', who), false);
    assert.equal(G.strike(g, 'p4', 'p5'), false);
    assert.ok(G.strike(g, 'p4', who));
    assert.equal(g.winner, winner);
  }
});

test('the fourth quest needs two fails with seven players', () => {
  for (const [fails, ok] of [[['p6'], true], [['p6', 'p7'], false]]) {
    const g = fixed(['merlin', 'knight', 'knight', 'knight', 'traitor', 'assassin', 'traitor']);
    g.quest = 3;
    quest(g, ['p1', 'p2', 'p6', 'p7'], fails);
    assert.equal(g.quests[0].ok, ok);
  }
});

// ---- The room --------------------------------------------------------------
function table(n, data, debug = false) {
  const inbox = {}, waits = [];
  const room = new Room({ send: (k, m) => { (inbox[k] ??= []).push(structuredClone(m)); }, save: d => { room && (room.saved = JSON.parse(JSON.stringify(d))); }, later: fn => { waits.push(fn); return () => { const i = waits.indexOf(fn); if (i >= 0) waits.splice(i, 1); }; } }, data);
  const key = i => 'key-0000000000000' + i;
  for (let i = 1; i <= n; i++) assert.equal(room.join(key(i), { name: 'Name' + i, create: i === 1, debug }), null);
  const last = i => inbox[key(i)].filter(m => m.t === 'state').at(-1);
  const say = (i, m) => room.message(key(i), { no: room.game?.no, step: room.step, ...m });
  const tick = () => waits.shift()?.();
  return { room, key, last, say, tick, inbox, waits };
}
const start = (n, extras = all, debug) => { const T = table(n, undefined, debug); for (const k of all) T.say(1, { t: 'extra', key: k, on: extras.includes(k) }); T.say(1, { t: 'start' }); return T; };

// What a player could work out from a message, checked against what they may know.
function checkSecrets(T, n) {
  const g = T.room.game;
  for (let i = 1; i <= n; i++) {
    const { game: v } = T.last(i), me = g.seats[i - 1];
    assert.deepEqual(Object.keys(v).sort(), ['acting', 'crew', 'leader', 'log', 'me', 'no', 'phase', 'quest', 'quests', 'rejects', 'roles', 'seats', 'target', 'why', 'winner']);
    assert.equal(v.me.role, me.role);
    assert.deepEqual(v.me.knows, G.knows(g, me.id));
    for (const s of v.seats) {
      const real = g.seats.find(x => x.id === s.id).role;
      if (g.phase === 'over') assert.equal(s.role, real);
      else if (g.phase === 'strike') assert.equal(s.role, G.sideOf(real) === 'plot' ? real : null);
      else assert.equal(s.role, null);
    }
    if (g.phase === 'vote') assert.equal(v.me.vote, g.votes[me.id] ?? null);
    for (const d of v.quests) assert.deepEqual(Object.keys(d).sort(), ['crew', 'fails', 'ok']);
  }
}

test('random full games at every size finish, and never leak a secret', () => {
  const ends = {};
  for (let n = 5; n <= 10; n++) for (let r = 0; r < 60; r++) {
    const T = start(n, all.filter(() => Math.random() < .5), true), g = T.room.game;
    let guard = 0;
    while (g.phase !== 'over') {
      assert.ok(guard++ < 2000);
      checkSecrets(T, n);
      const acting = G.acting(g), who = acting.length && acting[below(acting.length)], i = Number(who && who.slice(1));
      if (g.phase === 'roles') T.say(i, { t: 'ready' });
      else if (g.phase === 'crew') { if (g.crew.length < G.crewSize(g)) T.say(i, { t: 'choose', id: ids(n).filter(x => !g.crew.includes(x))[below(n - g.crew.length)] }); else T.say(i, { t: 'propose' }); }
      else if (g.phase === 'vote') T.say(i, { t: 'vote', yes: Math.random() < (r % 3 ? .65 : .3) });
      else if (g.phase === 'task') T.say(i, { t: 'play', fail: G.sideOf(g.seats[i - 1].role) === 'plot' && Math.random() < .5 });
      else if (g.phase === 'strike') { const l = g.seats.filter(s => G.sideOf(s.role) === 'loyal'); T.say(i, { t: 'strike', id: l[below(l.length)].id }); }
      else T.tick();
    }
    checkSecrets(T, n);
    ends[g.why] = (ends[g.why] ?? 0) + 1;
    // Logs can become public in the middle of a game.
    const log = T.room.logs.entries.flatMap(e => e.lines).filter(l => !l.includes(' start ')).join('\n'); // the start line lists the host's public choice of extras
    assert.doesNotMatch(log, /merlin|percival|knight|assassin|morgana|mordred|oberon|traitor|true|false|Name\d/);
    assert.equal(T.room.logs.entries.length, 1);
    assert.match(T.room.logs.entries[0].lines.at(-1), /over winner=(loyal|plot) why=\w+$/);
  }
  assert.deepEqual(Object.keys(ends).sort(), ['missed', 'quests', 'rejects', 'struck']);
});

test('debug log: a new entry after a game ends or a player leaves, not after a reload', () => {
  const T = start(6, [], true), logs = T.room.logs, count = () => logs.entries.length;
  T.room.offline(T.key(6));
  T.room.join(T.key(6), {});
  assert.equal(count(), 1);
  T.say(6, { t: 'leave' });
  assert.ok(T.room.paused);
  T.room.offline(T.key(6)); // the connection closes right after
  assert.match(logs.entries[0].lines.at(-1), /p6 left$/);
  T.room.join(T.key(6), {});
  assert.equal(count(), 2);
  assert.match(logs.entries[1].lines[0], /^0\.0 here: p1, .*; game roles quest=1/);
  T.say(1, { t: 'lobby' });
  assert.equal(count(), 2);
  T.say(1, { t: 'start' });
  assert.equal(count(), 3);
  assert.match(logs.entries[2].lines[0], /game roles quest=1/);
  assert.deepEqual(new Room({ send() {}, save() {}, later: () => () => {} }, structuredClone(T.room.toJSON())).logs.toJSON(), logs.toJSON());
});

test('debug log: changing a vote or a card is not recorded', () => {
  const T = start(5, [], true), g = T.room.game, lines = w => T.room.logs.entries.at(-1).lines.filter(l => l.includes('p1 ' + w)).length;
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'ready' });
  const l = Number(G.leaderId(g).slice(1));
  T.say(l, { t: 'choose', id: 'p1' }); T.say(l, { t: 'choose', id: 'p2' }); T.say(l, { t: 'propose' });
  T.say(1, { t: 'vote', yes: true }); T.say(1, { t: 'vote', yes: false });
  assert.equal(lines('vote'), 1);
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'vote', yes: true });
  T.tick();
  assert.equal(g.phase, 'task');
  T.say(1, { t: 'play', fail: false }); T.say(1, { t: 'play', fail: false });
  assert.equal(lines('play'), 1);
});

test('play pauses while someone is away, and they come back to their own seat', () => {
  const T = start(5), g = T.room.game;
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'ready' });
  const role = g.seats[2].role;
  T.room.offline(T.key(3));
  const lead = Number(G.leaderId(g).slice(1)) === 3 ? 1 : Number(G.leaderId(g).slice(1));
  T.say(lead, { t: 'choose', id: 'p1' });
  assert.equal(g.crew.length, 0);
  assert.equal(T.room.join('key-stranger-0000000', { name: 'New' }), 'playing');
  assert.equal(T.room.join(T.key(3), {}), null);
  assert.equal(T.last(3).game.me.role, role);
  assert.equal(T.room.paused, false);
});

test('a restart in the middle of a result carries on', () => {
  const T = start(5), g = T.room.game;
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'ready' });
  const l = Number(G.leaderId(g).slice(1));
  T.say(l, { t: 'choose', id: 'p1' }); T.say(l, { t: 'choose', id: 'p2' }); T.say(l, { t: 'propose' });
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'vote', yes: true });
  assert.equal(g.phase, 'votes');
  const waits = [], again = new Room({ send() {}, save() {}, later: fn => { waits.push(fn); return () => {}; } }, JSON.parse(JSON.stringify(T.room)));
  waits[0]();
  assert.equal(again.game.phase, 'task');
});

test('late taps from an earlier step are ignored', () => {
  const T = start(5), old = T.room.step;
  for (let i = 1; i <= 5; i++) T.say(i, { t: 'ready' });
  const g = T.room.game, l = Number(G.leaderId(g).slice(1));
  T.say(l, { t: 'choose', id: 'p1', step: old });
  assert.equal(g.crew.length, 0);
});

test('the host settles the room, hands over and gets it back', () => {
  const T = table(5);
  T.say(2, { t: 'start' });
  assert.equal(T.room.game, null);
  T.room.offline(T.key(1));
  assert.equal(T.last(2).host, 'p2');
  T.room.join(T.key(1), {});
  assert.equal(T.last(2).host, 'p1');
  T.say(1, { t: 'first', id: 'p4' });
  T.say(1, { t: 'start' });
  assert.equal(T.last(5).game.leader, 'p4');
  T.say(1, { t: 'lobby' });
  assert.equal(T.inbox[T.key(3)].at(-2).code, 'ended');
  assert.equal(T.room.game, null);
});

test('four cannot start, ten can, and an eleventh replaces whoever left first', () => {
  const four = table(4);
  four.say(1, { t: 'start' });
  assert.equal(four.room.game, null);
  const T = table(10);
  assert.equal(T.room.join('key-stranger-0000000', { name: 'New' }), 'full');
  T.room.offline(T.key(7));
  assert.equal(T.room.join('key-stranger-0000000', { name: 'New' }), null);
  assert.ok(!T.room.players.some(p => p.id === 'p7'));
});

test('texts, drawings, names and the build tag are complete', () => {
  for (const r of Object.keys(G.ROLES)) { assert.ok(STRINGS.en.role[r]); assert.match(artSvg(r), /<path/); assert.doesNotMatch(artSvg(r), /NaN|undefined/); }
  for (let d = 0; d < 5; d++) { assert.ok(STRINGS.en.quest[d]); assert.ok(artSvg('quest' + d)); }
  for (const a of FIRST) for (const b of SECOND) assert.match(a + b, new RegExp(`^[A-Za-z0-9]{1,${NAME_MAX}}$`));
  const app = readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8');
  for (const [, k] of app.matchAll(/\bt\('(\w+)'/g)) if (!k.endsWith('_')) assert.ok(k in STRINGS.en, 'missing text ' + k);
  assert.equal(stamped(), readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), 'run npm run stamp');
});

test('change log: newest first, every entry with its build', () => {
  const dates = CHANGES.map(c => c.date);
  assert.deepEqual(dates, [...new Set(dates)].sort().reverse());
  for (const x of CHANGES.flatMap(c => c.items)) {
    assert.ok(x.en);
    assert.match(x.build, /^[0-9a-f]{7}$/, x.en + ': run `npm run stamp`');
  }
});
