// The rules, with no interface and no timers. The room decides when each step plays.
// Everything here is the full truth. Only view() may be sent to a player.
export const MIN_PLAYERS = 5, MAX_PLAYERS = 10;
export const QUESTS = 5, TO_WIN = 3, MAX_REJECTS = 5;

// Traitors at the table, and how many people each quest needs.
export const PLOTTERS = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export const CREWS = {
  5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
};
// Fail cards that sink a quest. The fourth takes two once seven or more play.
export const failsNeeded = (n, quest) => (n >= 7 && quest === 3 ? 2 : 1);

// side: 'loyal' serves Arthur, 'plot' works against him.
export const ROLES = {
  merlin:  { side: 'loyal' }, // knows the traitors, and must not be found out
  percival: { side: 'loyal' }, // sees two people: Merlin and Morgana
  knight:   { side: 'loyal' },
  assassin:    { side: 'plot' },  // hunts Merlin at the end
  morgana:   { side: 'plot' },  // looks like Merlin to Percival
  mordred:   { side: 'plot' },  // Merlin cannot see him
  oberon:     { side: 'plot' },  // does not know the other traitors, nor they him
  traitor:   { side: 'plot' },
};
export const sideOf = role => ROLES[role].side;
// Characters the host can add. Each uses one traitor's place.
export const EXTRAS = { percival: ['percival', 'morgana'], mordred: ['mordred'], oberon: ['oberon'] };
export const EXTRA_KEYS = Object.keys(EXTRAS);
// Which of the chosen extras fit this many players. the Assassin always takes one place.
export const fitting = (chosen, n) => EXTRA_KEYS.filter(k => chosen.includes(k)).slice(0, Math.max(0, (PLOTTERS[n] ?? 2) - 1));

export function rolesFor(n, chosen = []) {
  const roles = ['merlin', 'assassin', ...fitting(chosen, n).flatMap(k => EXTRAS[k])];
  const count = side => roles.filter(r => sideOf(r) === side).length;
  while (count('plot') < PLOTTERS[n]) roles.push('traitor');
  while (roles.length < n) roles.push('knight');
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
    no, phase: 'roles', leader: start, quest: 0, rejects: 0, crew: [], votes: {}, cards: {}, ready: [],
    seats: ids.map((id, i) => ({ id, role: roles[i] })),
    log: [],  // every proposal with its votes
    quests: [], // how each finished quest went: { ok, fails, crew }
    target: null, winner: null, why: null,
  };
}
const seat = (g, id) => g.seats.find(s => s.id === id);
export const crewSize = g => CREWS[g.seats.length][g.quest];
export const leaderId = g => g.seats[g.leader].id;

// What a player learned at the start: [{ id, as }], as 'plot' or 'percival'.
export function knows(g, id) {
  const { role } = seat(g, id);
  const list = (as, test) => g.seats.filter(s => s.id !== id && test(s.role)).map(s => ({ id: s.id, as }));
  if (role === 'merlin') return list('plot', r => sideOf(r) === 'plot' && r !== 'mordred');
  if (role === 'percival') return list('percival', r => r === 'merlin' || r === 'morgana');
  if (sideOf(role) === 'plot' && role !== 'oberon') return list('plot', r => sideOf(r) === 'plot' && r !== 'oberon');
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
    g.log.push({ quest: g.quest, leader: leaderId(g), crew: g.crew, votes: g.votes, passed: up * 2 > g.seats.length }); // a tie fails
    if (!g.log.at(-1).passed) g.rejects++;
    g.phase = 'votes';
  }
  return true;
}
export function play(g, id, fail) {
  if (g.phase !== 'task' || !g.crew.includes(id) || typeof fail !== 'boolean' || g.cards[id] === fail) return false;
  if (fail && sideOf(seat(g, id).role) === 'loyal') return false;
  g.cards[id] = fail;
  if (Object.keys(g.cards).length === g.crew.length) {
    const fails = Object.values(g.cards).filter(Boolean).length;
    g.quests.push({ ok: fails < failsNeeded(g.seats.length, g.quest), fails, crew: g.crew });
    g.cards = {}; // who played what is never kept
    g.phase = 'result';
  }
  return true;
}
export function strike(g, id, who) {
  if (g.phase !== 'strike' || seat(g, id)?.role !== 'assassin' || !seat(g, who) || sideOf(seat(g, who).role) === 'plot') return false;
  g.target = who;
  const hit = seat(g, who).role === 'merlin';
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
  const won = g.quests.filter(d => d.ok).length;
  if (won >= TO_WIN) g.phase = 'strike';
  else if (g.quests.length - won >= TO_WIN) end(g, 'plot', 'quests');
  else { g.quest++; nextLeader(g); }
}
// The deciding quest needs no pause: the game is won the moment it is lost.
export const decided = g => g.phase === 'result' && g.quests.filter(d => !d.ok).length >= TO_WIN;

// Everyone the table is waiting for.
export function acting(g) {
  switch (g.phase) {
    case 'roles': return g.seats.map(s => s.id).filter(id => !g.ready.includes(id));
    case 'crew': return [leaderId(g)];
    case 'vote': return g.seats.map(s => s.id).filter(id => !(id in g.votes));
    case 'task': return g.crew.filter(id => !(id in g.cards));
    case 'strike': return g.seats.filter(s => s.role === 'assassin').map(s => s.id);
    default: return [];
  }
}

// The game as one player may see it. Built field by field, so a secret can only
// get out if it is named here.
export function view(g, id) {
  const mine = seat(g, id), over = g.phase === 'over', late = over || g.phase === 'strike';
  return {
    no: g.no, phase: g.phase, leader: leaderId(g), quest: g.quest, rejects: g.rejects, crew: g.crew,
    seats: g.seats.map(s => ({ id: s.id, role: over || (late && sideOf(s.role) === 'plot') ? s.role : null })),
    acting: acting(g), quests: g.quests, log: g.log, target: over ? g.target : null, winner: g.winner, why: g.why,
    roles: rolesInPlay(g),
    me: mine && { role: mine.role, knows: knows(g, id), vote: g.phase === 'vote' ? g.votes[id] ?? null : null, card: g.phase === 'task' ? g.cards[id] ?? null : null },
  };
}
// Which characters are in this game, in a fixed order that says nothing about seats.
export const rolesInPlay = g => Object.keys(ROLES).flatMap(r => g.seats.filter(s => s.role === r).map(() => r));
