// The referee: one Room per game code, run by the Cloudflare Durable Object.
import * as G from './game.js';
import { randomName } from './names.js';
import { DebugLog } from './debuglog.js';

const { MIN_PLAYERS, MAX_PLAYERS, EXTRA_KEYS } = G;
// How long each step stays on screen. Cards of a finished task turn over one by one.
export const VOTES_MS = 4500, CARD_MS = 450, GAP_MS = 200, RESULT_MS = 3200, LAST_MS = 1200;
export const resultMs = g => 600 + g.crew.length * (CARD_MS + GAP_MS) + (G.decided(g) ? LAST_MS : RESULT_MS);
// Unbiased random whole number from 0 to n - 1.
const below = n => {
  const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n;
  do crypto.getRandomValues(b); while (b[0] >= top);
  return b[0] % n;
};

export const NAME_MAX = 12;
// English letters and digits only.
export const cleanName = s => (typeof s === 'string' ? s.replace(/[^A-Za-z0-9]/g, '').slice(0, NAME_MAX) : '');
const cleanAvatar = s =>
  typeof s === 'string' && s.length < 40000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';

export class Room {
  // send(key, message) delivers to one player; save(data) persists the room.
  // later(fn, ms) is an optional timer that returns a cancel function; below replaces chance in tests.
  constructor({ send, save, later, below: chance }, data) {
    this.send = send;
    this.save = save;
    this.below = chance ?? below;
    this.later = later ?? ((fn, ms) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); });
    this.players = data?.players ?? []; // key is private to its owner; id is public
    this.owner = data?.owner ?? null; // who created the room
    this.game = data?.game ?? null;
    this.nextId = data?.nextId ?? 1;
    this.nextNo = data?.nextNo ?? 1;
    this.first = data?.first ?? null; // who started the last game
    this.pick = data?.pick ?? null; // player id the host chose to go first, or null for random
    this.extras = data?.extras ?? ['percival']; // characters the host added
    this.debug = data?.debug ?? false;
    this.logs = new DebugLog(() => this.summary(), data?.logs);
    this.steps = data?.steps ?? 1;
    this.schedule(); // carry on with a step that a restart interrupted
  }

  toJSON() {
    const { players, owner, game, nextId, nextNo, first, pick, extras, debug, step: steps } = this;
    return { players, owner, game, nextId, nextNo, first, pick, extras, debug, steps, logs: this.logs.toJSON() };
  }

  // Debug mode only. Players appear as p1, p2... and never by name. The host can read the log while
  // the game is on, so votes, cards and roles stay out of it.
  log(text) {
    if (this.debug) this.logs.add(text);
  }
  // The first line of every log entry.
  summary() {
    const who = this.players.map(p => p.id + (p.online ? '' : ' offline')).join(', ');
    return `here: ${who}; ${this.game ? `game ${this.where()} leader=${G.leaderId(this.game)}` : 'no game'}`;
  }
  // How far the game is, as everyone at the table can see.
  where() {
    const g = this.game;
    return `${g.phase} quest=${g.quest + 1} rejects=${g.rejects} won=${g.quests.map(d => (d.ok ? 'L' : 'D')).join('')}`;
  }

  // Returns an error code, or null when the player is in.
  join(key, msg) {
    if (typeof key !== 'string' || key.length < 16 || key.length > 64) return 'bad';
    let p = this.players.find(x => x.key === key);
    if (!p) {
      if (msg.create ? this.players.length : !this.players.length) return msg.create ? 'taken' : 'missing';
      if (this.game) return 'playing';
      if (this.players.length >= MAX_PLAYERS) { // whoever has been away longest makes room
        const away = this.players.filter(x => !x.online).sort((a, b) => (a.leftAt ?? 0) - (b.leftAt ?? 0))[0];
        if (!away) return 'full';
        this.players = this.players.filter(x => x !== away);
        this.log(away.id + ' replaced');
      }
      p = { key, id: 'p' + this.nextId++, online: true };
      if (msg.create) {
        this.owner = key;
        this.debug = msg.debug === true;
      }
      this.players.push(p);
      this.log(p.id + ' join');
    } else this.log(p.id + ' rejoin');
    p.online = true;
    delete p.leftAt;
    this.setProfile(p, msg);
    if (!this.cancel) this.schedule();
    this.push();
    this.sendAvatars();
    return null;
  }

  setProfile(p, msg) {
    p.name = cleanName(msg.name) || p.name || randomName();
    p.avatar = cleanAvatar(msg.avatar);
  }

  offline(key) {
    const p = this.players.find(x => x.key === key);
    if (!p || !p.online) return;
    p.online = false;
    p.leftAt = Date.now();
    this.log(p.id + ' offline');
    if (this.paused) this.schedule(); // stops the clock
    this.push();
  }

  // Left on purpose, which ends the log entry. Losing the connection or reloading doesn't.
  left(p) {
    p.online = false;
    p.leftAt = Date.now();
    this.log(p.id + ' left');
    this.logs.end();
    if (this.paused) this.schedule(); // stops the clock
  }

  // The owner while they are here. Otherwise whoever has been in the room longest:
  // players are kept in the order they joined.
  get host() {
    return this.players.find(p => p.online && p.key === this.owner) ?? this.players.find(p => p.online);
  }

  // Someone at the table has left, so nobody can move until they are back.
  get paused() {
    return !!this.game && this.game.phase !== 'over' && this.game.seats.some(s => !this.players.find(p => p.id === s.id)?.online);
  }

  message(key, msg) {
    const p = this.players.find(x => x.key === key);
    if (!p || !msg) return;
    const isHost = p === this.host, g = this.game;
    switch (msg.t) {
      case 'ready':
      case 'choose':
      case 'propose':
      case 'vote':
      case 'play':
      case 'strike': {
        // no and step make sure that a late or repeated tap cannot act on a newer moment.
        if (!g || this.paused || msg.no !== g.no || msg.step !== this.step) return;
        // Changing a vote or a card can give a player away, so only the first one is logged.
        const phase = g.phase, again = (phase === 'vote' && p.id in g.votes) || (phase === 'task' && p.id in g.cards);
        if (!this.act(g, p.id, msg)) return;
        if (!again || phase !== g.phase) this.log(`${p.id} ${msg.t}${msg.t === 'choose' ? ' ' + msg.id : ''}${phase === g.phase ? '' : ' -> ' + this.where()}`);
        // Many players act in the same step, so it only moves on with the phase.
        if (phase !== g.phase) this.moved();
        break;
      }
      case 'profile':
        this.setProfile(p, msg);
        this.sendAvatars();
        break;
      case 'start': {
        if (!isHost || (g && g.phase !== 'over')) return;
        const here = this.players.filter(x => x.online);
        if (here.length < MIN_PLAYERS) return;
        this.players = here;
        // From the room the host's choice counts. Rematches move on to the next player.
        const ids = here.map(x => x.id), chosen = ids.indexOf(this.pick), last = ids.indexOf(this.first);
        const start = g && last >= 0 ? (last + 1) % ids.length : !g && chosen >= 0 ? chosen : this.below(ids.length);
        this.first = ids[start];
        this.game = G.newGame(ids, start, this.nextNo++, this.extras, this.below);
        this.log(`start ${ids.join(' ')} first=${this.first} extras=${G.fitting(this.extras, ids.length).join('+')}`);
        this.moved();
        break;
      }
      case 'first':
        if (!isHost || g || (msg.id !== null && !this.players.some(x => x.id === msg.id))) return;
        this.pick = msg.id;
        break;
      case 'extra':
        if (!isHost || g || !EXTRA_KEYS.includes(msg.key) || typeof msg.on !== 'boolean') return;
        this.extras = EXTRA_KEYS.filter(k => (k === msg.key ? msg.on : this.extras.includes(k)));
        break;
      case 'lobby':
        if (!isHost || !g) return;
        this.log(g.phase === 'over' ? 'back to room' : 'game ended by host');
        if (g.phase !== 'over') this.logs.end(); // a finished game has already ended its entry
        this.game = null;
        this.moved();
        for (const x of this.players) if (x !== p && x.online) this.send(x.key, { t: 'notice', code: g.phase === 'over' ? 'back' : 'ended', name: p.name });
        break;
      case 'kick': {
        const who = this.players.find(x => x.id === msg.id);
        if (!isHost || g || !who || who === p) return;
        this.players = this.players.filter(x => x !== who);
        if (who.key === this.owner) this.owner = p.key; // removed for good, so the room changes hands
        this.send(who.key, { t: 'error', code: 'removed' });
        this.log('removed ' + who.id);
        if (who.online) this.logs.end();
        break;
      }
      case 'leave':
        this.left(p);
        break;
      case 'note': // device details and errors reported by a player's browser
        if (typeof msg.text === 'string') this.log(`${p.id} ${msg.text.replace(/\s+/g, ' ').slice(0, 180)}`);
        return;
      case 'log':
        if (isHost && this.debug) this.send(key, { t: 'log', entries: this.logs.entries });
        return;
      default:
        return;
    }
    this.push();
  }

  act(g, id, msg) {
    switch (msg.t) {
      case 'ready': return G.ready(g, id);
      case 'choose': return G.choose(g, id, msg.id);
      case 'propose': return G.propose(g, id);
      case 'vote': return G.vote(g, id, msg.yes);
      case 'play': return G.play(g, id, msg.fail);
      case 'strike': return G.strike(g, id, msg.id);
    }
  }

  // Changes with every step of every game.
  get step() { return this.steps ??= 1; }
  moved() {
    this.steps = this.step + 1;
    if (this.game?.phase === 'over') {
      this.log(`over winner=${this.game.winner} why=${this.game.why}`);
      this.logs.end();
    }
    this.schedule();
  }
  // Steps that play by themselves: the votes, then how the task went.
  schedule() {
    this.cancel?.();
    this.cancel = null;
    const g = this.game;
    if (this.paused) return; // it starts again when everyone is back
    const [ms, go] = g?.phase === 'votes' ? [VOTES_MS, G.afterVotes] : g?.phase === 'result' ? [resultMs(g), G.afterResult] : [];
    if (!go) return;
    this.cancel = this.later(() => {
      this.cancel = null;
      go(g);
      this.log('-> ' + this.where());
      this.moved();
      this.push();
    }, ms);
  }

  push() {
    this.save(this.toJSON());
    const players = this.players.map(({ id, name, online }) => ({ id, name, online }));
    for (const p of this.players) if (p.online) {
      this.send(p.key, { t: 'state', you: p.id, host: this.host?.id, debug: this.debug, extras: this.extras, step: this.step, players, pick: this.players.some(x => x.id === this.pick) ? this.pick : null, game: this.game && G.view(this.game, p.id) });
    }
  }

  // Pictures are bulky, so they travel only when someone joins or changes one.
  sendAvatars() {
    const avatars = Object.fromEntries(this.players.map(p => [p.id, p.avatar]));
    for (const p of this.players) if (p.online) this.send(p.key, { t: 'avatars', avatars });
  }
}
