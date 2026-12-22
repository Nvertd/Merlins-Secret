// The rules, with no interface and no timers. The room decides when each step plays.
// Everything here is the full truth. Only view() may be sent to a player.
export const MIN_PLAYERS = 5, MAX_PLAYERS = 10;
export const DAYS = 5, TO_WIN = 3, MAX_REJECTS = 5;

// Conspirators at the table, and how many people each day's task needs.
export const PLOTTERS = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export const CREWS = {
  5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
};
// Daggers that ruin a day's task. Day four takes two once seven or more play.
export const daggersNeeded = (n, day) => (n >= 7 && day === 3 ? 2 : 1);

// side: 'loyal' stands with Caesar, 'plot' wants him gone.
export const ROLES = {
  spurinna:  { side: 'loyal' }, // the augur: knows the conspirators, and must not be found out
  calpurnia: { side: 'loyal' }, // dreams of two people: Spurinna and Decimus
  citizen:   { side: 'loyal' },
  brutus:    { side: 'plot' },  // names the augur at the end
  decimus:   { side: 'plot' },  // looks like the augur to Calpurnia
  cassius:   { side: 'plot' },  // Spurinna cannot see him
  casca:     { side: 'plot' },  // does not know the other conspirators, nor they him
  plotter:   { side: 'plot' },
};
export const sideOf = role => ROLES[role].side;
// Characters the host can add. Each uses one conspirator's place.
export const EXTRAS = { dream: ['calpurnia', 'decimus'], cassius: ['cassius'], casca: ['casca'] };
export const EXTRA_KEYS = Object.keys(EXTRAS);
// Which of the chosen extras fit this many players. Brutus always takes one place.
export const fitting = (chosen, n) => EXTRA_KEYS.filter(k => chosen.includes(k)).slice(0, Math.max(0, (PLOTTERS[n] ?? 2) - 1));

export function rolesFor(n, chosen = []) {
  const roles = ['spurinna', 'brutus', ...fitting(chosen, n).flatMap(k => EXTRAS[k])];
  const count = side => roles.filter(r => sideOf(r) === side).length;
  while (count('plot') < PLOTTERS[n]) roles.push('plotter');
  while (roles.length < n) roles.push('citizen');
  return roles;
}

// below(n) returns a whole number from 0 to n - 1.
export function shuffle(list, below) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function newGame(ids, start, no, chosen, below) {
  const roles = shuffle(rolesFor(ids.length, chosen), below);
  return {
    no, phase: 'roles', leader: start, day: 0, rejects: 0, crew: [], votes: {}, cards: {}, ready: [],
    seats: ids.map((id, i) => ({ id, role: roles[i] })),
    log: [],  // every proposal with its votes
    days: [], // how each finished day went: { ok, daggers, crew }
    target: null, winner: null, why: null,
  };
}
const seat = (g, id) => g.seats.find(s => s.id === id);
export const crewSize = g => CREWS[g.seats.length][g.day];
export const leaderId = g => g.seats[g.leader].id;

// What a player learned at the start: [{ id, as }], as 'plot' or 'dream'.
export function knows(g, id) {
  const { role } = seat(g, id);
  const list = (as, test) => g.seats.filter(s => s.id !== id && test(s.role)).map(s => ({ id: s.id, as }));
  if (role === 'spurinna') return list('plot', r => sideOf(r) === 'plot' && r !== 'cassius');
  if (role === 'calpurnia') return list('dream', r => r === 'spurinna' || r === 'decimus');
  if (sideOf(role) === 'plot' && role !== 'casca') return list('plot', r => sideOf(r) === 'plot' && r !== 'casca');
  return [];
}

// ---- What players do. Each returns false when it is not allowed. ----
export function ready(g, id) {
  if (g.phase !== 'roles' || !seat(g, id) || g.ready.includes(id)) return false;
  g.ready.push(id);
  if (g.ready.length === g.seats.length) g.phase = 'crew';
  return true;
}
export function choose(g, id, who) {
  if (g.phase !== 'crew' || id !== leaderId(g) || !seat(g, who)) return false;
  if (g.crew.includes(who)) g.crew = g.crew.filter(x => x !== who);
  else if (g.crew.length < crewSize(g)) g.crew.push(who);
  else return false;
  return true;
}
export function propose(g, id) {
  if (g.phase !== 'crew' || id !== leaderId(g) || g.crew.length !== crewSize(g)) return false;
  g.votes = {};
  g.phase = 'vote';
  return true;
}
// A vote or card can be changed until the last one is in.
export function vote(g, id, yes) {
  if (g.phase !== 'vote' || !seat(g, id) || typeof yes !== 'boolean' || g.votes[id] === yes) return false;
  g.votes[id] = yes;
  if (Object.keys(g.votes).length === g.seats.length) {
    const up = Object.values(g.votes).filter(Boolean).length;
    g.log.push({ day: g.day, leader: leaderId(g), crew: g.crew, votes: g.votes, passed: up * 2 > g.seats.length }); // a tie fails
    if (!g.log.at(-1).passed) g.rejects++;
    g.phase = 'votes';
  }
  return true;
}
export function play(g, id, dagger) {
  if (g.phase !== 'task' || !g.crew.includes(id) || typeof dagger !== 'boolean' || g.cards[id] === dagger) return false;
  if (dagger && sideOf(seat(g, id).role) === 'loyal') return false;
  g.cards[id] = dagger;
  if (Object.keys(g.cards).length === g.crew.length) {
    const daggers = Object.values(g.cards).filter(Boolean).length;
    g.days.push({ ok: daggers < daggersNeeded(g.seats.length, g.day), daggers, crew: g.crew });
    g.cards = {}; // who played what is never kept
    g.phase = 'result';
  }
  return true;
}
export function strike(g, id, who) {
  if (g.phase !== 'strike' || seat(g, id)?.role !== 'brutus' || !seat(g, who) || sideOf(seat(g, who).role) === 'plot') return false;
  g.target = who;
  const hit = seat(g, who).role === 'spurinna';
  end(g, hit ? 'plot' : 'loyal', hit ? 'struck' : 'missed');
  return true;
}
function end(g, winner, why) {
  g.phase = 'over';
  g.winner = winner;
  g.why = why;
}
const nextLeader = g => {
  g.leader = (g.leader + 1) % g.seats.length;
  g.crew = [];
  g.votes = {};
  g.phase = 'crew';
};
// ---- Steps that play by themselves once the table has seen them ----
export function afterVotes(g) {
  if (g.phase !== 'votes') return;
  if (g.log.at(-1).passed) { g.rejects = 0; g.phase = 'task'; }
  else if (g.rejects >= MAX_REJECTS) end(g, 'plot', 'rejects');
  else nextLeader(g);
}
export function afterResult(g) {
  if (g.phase !== 'result') return;
  const won = g.days.filter(d => d.ok).length;
  if (won >= TO_WIN) g.phase = 'strike';
  else if (g.days.length - won >= TO_WIN) end(g, 'plot', 'days');
  else { g.day++; nextLeader(g); }
}
// The deciding day needs no pause: the game is won the moment it is lost.
export const decided = g => g.phase === 'result' && g.days.filter(d => !d.ok).length >= TO_WIN;

// Everyone the table is waiting for.
export function acting(g) {
  switch (g.phase) {
    case 'roles': return g.seats.map(s => s.id).filter(id => !g.ready.includes(id));
    case 'crew': return [leaderId(g)];
    case 'vote': return g.seats.map(s => s.id).filter(id => !(id in g.votes));
    case 'task': return g.crew.filter(id => !(id in g.cards));
    case 'strike': return g.seats.filter(s => s.role === 'brutus').map(s => s.id);
    default: return [];
  }
}

// The game as one player may see it. Built field by field, so a secret can only
// get out if it is named here.
export function view(g, id) {
  const mine = seat(g, id), over = g.phase === 'over', late = over || g.phase === 'strike';
  return {
    no: g.no, phase: g.phase, leader: leaderId(g), day: g.day, rejects: g.rejects, crew: g.crew,
    seats: g.seats.map(s => ({ id: s.id, role: over || (late && sideOf(s.role) === 'plot') ? s.role : null })),
    acting: acting(g), days: g.days, log: g.log, target: over ? g.target : null, winner: g.winner, why: g.why,
    roles: rolesInPlay(g),
    me: mine && { role: mine.role, knows: knows(g, id), vote: g.phase === 'vote' ? g.votes[id] ?? null : null, card: g.phase === 'task' ? g.cards[id] ?? null : null },
  };
}
// Which characters are in this game, in a fixed order that says nothing about seats.
export const rolesInPlay = g => Object.keys(ROLES).flatMap(r => g.seats.filter(s => s.role === r).map(() => r));
