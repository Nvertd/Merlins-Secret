# Merlin’s Secret

An online hidden-role game for 5 to 10 friends, made by Nvertd with Claude. Camelot sends
out five quests. The loyal need three to succeed, the traitors need three to fail, and nobody is sure who is who.

Play: https://nvertd.github.io/Merlins-Secret/

## Credit

Inspired by **The Resistance: Avalon**, designed by **Don Eskridge**. Merlin’s Secret is an unofficial,
independent game with its own name, artwork, wording and code. Its characters come from Arthurian legend. It is not affiliated
with or endorsed by the makers of Avalon. If you enjoy it, please buy the original.

## How it is built

The page in `docs/` is served by GitHub Pages as it is, with no build step. A Cloudflare Worker with one
Durable Object per room deals the characters and checks every move.

| File | What it does |
|---|---|
| `docs/game.js` | Rules. `view()` is the only thing a player is ever sent |
| `docs/room.js` | The referee: players, steps, timing |
| `docs/net.js` | Connection to the server |
| `docs/app.js`, `docs/style.css`, `docs/art.js` | Interface and drawings |
| `docs/addressbar.js` | Keeps the address bar hidden while playing on an iPhone |
| `docs/strings.js` | All text |
| `worker/index.js` | Cloudflare wrapper around `room.js` |

    npm install
    npm run dev      # play locally, one tab per player
    npm test
    npm run stamp    # after every change in docs/, sets the build tag

**Debug mode** (a switch when creating a room) records steps, connections and errors, without names,
characters, votes or cards. The host can save the log to `logs/` on the `debug-logs` branch.
