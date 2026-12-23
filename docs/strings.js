// All text lives here, one block per language. English only until the design settles.
export const STRINGS = {
  en: {
    sep: ', ', title: 'Merlin’s Secret', tagline: 'Five quests for Camelot. Not everyone at this table wants them to succeed.',
    madeBy: 'Inspired by The Resistance: Avalon, designed by Don Eskridge.\nmade by {maker} with {claude}',
    toLight: 'Switch to light mode', toDark: 'Switch to dark mode', allGames: 'All games',
    enterFull: 'Full screen', exitFull: 'Exit full screen', err_full_screen: 'This browser didn\u2019t allow full screen.',
    homeScreen: 'This browser can\u2019t go full screen, but the game can open like an app.',
    homeStep1: 'Tap the browser\u2019s Share button', homeStep2: 'Choose \u201cAdd to Home Screen\u201d', homeStep3: 'Open the game from there',
    homeRoom: 'Do this between games. Your seat, name and picture stay in this browser, so join again with the room code.',
    yourName: 'Your name', namePlaceholder: 'Name', nameRule: 'English letters and numbers, up to {n}', randomName: 'Random name', changePicture: 'Change picture', removePicture: 'Remove picture',
    createRoom: 'Create a room', roomCode: 'Room code', join: 'Join', joinRoom: 'Join room {code}', backTo: 'Back to room {code}',
    changes: 'Change log',
    howTo: 'How to play', rulesShort: 'Rules', settings: 'Settings', save: 'Save', cancel: 'Cancel', close: 'Close', profile: 'Your profile', editProfile: 'Edit your profile',
    copyLink: 'Copy invite link', clickCopy: 'Click to copy link', copyCode: 'Copy room code', codeCopied: 'Room code copied', copied: 'Link copied', qrLabel: 'QR code that opens the invite link for room {code}',
    goesFirst: 'First leader', random: 'Random', host: 'Host', offline: 'Offline', openSeat: 'Open seat', removePlayer: 'Remove {name}',
    start: 'Start game', needPlayers: '{n} more to start. The game takes 5 to 10 players.', waitHost: 'Waiting for {name} to start the game.',
    extras: 'Extra characters', noExtras: 'None', extraFit: 'With {n} players, {k} can join.', sides: '{loyal} loyal, {plot} traitors',
    extra: { percival: 'Percival + Morgana', mordred: 'Mordred', oberon: 'Oberon' },
    extraInfo: {
      percival: 'Percival sees two people: Merlin and Morgana. He can\u2019t tell which is which.',
      mordred: 'A traitor Merlin can\u2019t see.',
      oberon: 'A traitor who works alone. He and the others don\u2019t know each other.',
    },
    debug: 'Debug mode', debugWhat: 'What debug mode does', debugOn: 'Debug', getLog: 'Debug log',
    debugInfo: 'Records steps, connections, errors and each player\u2019s browser, without names, characters or votes. Nothing is sent until the host saves the log to GitHub, where it is public.',
    logIntro: 'Everything recorded in this room so far. It will be public once saved.', logSave: 'Save to GitHub', logDownload: 'Download', logUpload: 'Open GitHub upload',
    logLong: 'This log is too long to hand over directly. Download it, then drop the file on the GitHub upload page.',

    role: {
      merlin: ['Merlin', 'You see who the traitors are. Guide the loyal, but quietly: if the Assassin finds you at the end, all is lost.'],
      percival: ['Percival', 'You sense magic in two people. One is Merlin, the other is Morgana. Protect the real one.'],
      knight: ['Loyal Knight', 'You know nothing but your own loyalty. Watch the votes and find the traitors.'],
      assassin: ['Assassin', 'Make three quests fail. If the loyal hold out, you get one strike: find Merlin and you still win.'],
      morgana: ['Morgana', 'To Percival you look just like Merlin. Win that trust, then break it.'],
      mordred: ['Mordred', 'Merlin\u2019s sight misses you. Nobody can warn the loyal about you.'],
      oberon: ['Oberon', 'You work alone. The other traitors don\u2019t know you, and you don\u2019t know them.'],
      traitor: ['Traitor', 'Win the loyal over, then make three quests fail from within.'],
    },
    side: { loyal: 'Loyal', plot: 'Traitor' },
    know: { plot: 'Traitors you know', percival: 'One of them is Merlin' }, knowNone: 'You know nobody\u2019s side.', hiddenOne: 'Mordred is hidden from you.', loneOne: 'Oberon is out there too, unknown to you.',
    yourRole: 'Your character', flip: 'Tap to look', alone: 'Make sure nobody sees your screen', ready: 'Ready', waitReady: 'Waiting for {names}', peek: 'Look at your character', inPlay: 'In this game',

    quest: ['Hold the bridge', 'Ride out at dawn', 'Break the siege', 'Cross the dark wood', 'Find the Grail'],
    questNo: 'Quest {n}', questTitle: 'Quest {n}: {name}', needs: 'Takes {n} people', twoFails: 'It takes two Fails to sink it', rejects: 'Rejected teams: {n} of 5',
    pickCrew: 'Pick a team of {n}', pickCrewSmall: 'Tap players, yourself included', theyPick: '{name} is picking a team of {n}', send: 'Propose team',
    voteOn: 'Send these {n}?', voteSmall: 'You can change your vote until everyone has voted', approve: 'Approve', reject: 'Reject', lastChance: 'If this is rejected, the traitors win',
    passed: 'Approved', failed: 'Rejected', score: '{up} to {down}',
    playCard: 'Play a card in secret', loyalOnly: 'The loyal can only play Success', plotMay: 'Play Success or Fail', success: 'Success', fail: 'Fail', theyPlay: 'They are playing their cards', cards: '{n} of {all} played',
    questOk: 'The quest succeeds', questBad: 'The quest fails', fails: ['No Fails', '1 Fail', '{n} Fails'],
    strikeYou: 'Who is Merlin?', strikeSmall: 'Talk with the traitors, then tap one player', strikeThey: '{name} is looking for Merlin', strikeTheySmall: 'Three quests succeeded. One strike remains.', strike: 'Strike {name}',
    waiting: 'Waiting for {names} to rejoin', waitTitle: 'Waiting for players to rejoin', waitText: 'Play resumes when everyone is back.',
    leader: 'Leader', going: 'On the team', votedYes: 'Approved', votedNo: 'Rejected', table: 'Players',
    history: '{name}\u2019s team', noVotes: 'No teams yet.',
    winLoyal: 'The loyal win', winPlot: 'The traitors win',
    why: { quests: 'Three quests failed', rejects: 'Five teams in a row were rejected', struck: 'The Assassin found Merlin: {name}', missed: 'The Assassin struck {name}, who isn\u2019t Merlin' },
    again: 'Play again', backToRoom: 'Back to room', seeBoard: 'See the table', result: 'Result', waitAgain: 'Waiting for the host to start again.',

    endGame: 'End game', endSure: 'End this game for everyone?', endText: 'Everyone goes back to the room, and this game is lost.', keepPlaying: 'Keep playing',
    notice_ended: '{name} ended the game', notice_back: '{name} brought everyone back to the room',
    leave: 'Leave', stay: 'Stay', leaveSure: 'Leave this room?', leaveText: 'You can come back from the home page for 10 minutes.', leaveLast: 'Nobody else is here, so you will need the room code to come back.',
    connecting: 'Connecting to the room\u2026', reconnecting: 'Connection lost. Reconnecting\u2026', stepServer: 'Reach the game server', stepJoin: 'Join the room',
    attempt: 'Attempt {n}', slow: 'This is taking longer than usual.', whyServer: 'Your browser can\u2019t reach the game server. Check your connection, or try another network.', whyRoom: 'The server answered, but the room didn\u2019t. Try reloading the page.',
    details: 'Connection details', connInfo: 'Connection info', connIntro: 'What this browser saw while connecting. If someone is stuck, send this and their report.',
    copyReport: 'Copy report', sendReport: 'Send to GitHub', reportCopied: 'Report copied', reportNote: 'No names, characters or network addresses are included. Sending needs a GitHub account, and the report will be public.',
    err_missing: 'There is no open room with that code. Check it with your host.', err_playing: 'That room is in the middle of a game. Ask the host to return to the room, then join.', err_full: 'That room already has 10 players.',
    err_removed: 'The host removed you from the room.', err_bad: 'Could not join. Reload and try again.', err_picture: 'That file could not be read as a picture. Try a JPG or PNG.', err_code: 'Room codes have 5 letters or numbers.',
    // Newest first: [date, short title]. Group small changes, and leave out ones players won't notice.
    changeLog: [
      ['2026-12-23', 'Full screen button'],
      ['2026-12-22', 'New name and setting: Merlin\u2019s Secret, in Camelot'],
      ['2026-12-22', 'First version, as Daggers of Rome'],
    ],
    rules: [
      ['Two sides', 'The loyal need three of the five quests to succeed. The traitors need three to fail. Your character is secret.'],
      ['The team', 'The leader picks who goes. Everyone votes on it. More than half must approve, or the next player becomes leader. Five rejections in a row and the traitors win.'],
      ['The quest', 'Everyone on the team plays a card in secret. The loyal must play Success. Traitors may play Fail. One Fail sinks the quest. With 7 or more players, quest 4 takes two.'],
      ['The last strike', 'When three quests succeed, the traitors step forward and the Assassin names one player. If it is Merlin, the traitors win after all.'],
      ['Characters', 'Merlin sees the traitors. Percival sees Merlin and Morgana, but can\u2019t tell them apart. Mordred is hidden from Merlin. Oberon and the other traitors don\u2019t know each other.'],
      ['Past quests', 'Tap a quest at the top to see who went and how everyone voted.'],
    ],
  },
};
export const t = (key, vars = {}) => {
  const s = STRINGS.en[key] ?? key;
  return typeof s === 'string' ? fill(s, vars) : s;
};
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
