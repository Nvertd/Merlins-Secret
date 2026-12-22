// All text lives here, one block per language. English only until the design settles.
export const STRINGS = {
  en: {
    sep: ', ', title: 'Daggers of Rome', tagline: 'Five days to the Ides of March. Someone at this table holds a dagger.',
    madeBy: 'Inspired by The Resistance: Avalon, designed by Don Eskridge.\nmade by {maker} with {claude}',
    toLight: 'Switch to light mode', toDark: 'Switch to dark mode', allGames: 'All games',
    yourName: 'Your name', namePlaceholder: 'Name', nameRule: 'English letters and numbers, up to {n}', randomName: 'Random name', changePicture: 'Change picture', removePicture: 'Remove picture',
    createRoom: 'Create a room', roomCode: 'Room code', join: 'Join', joinRoom: 'Join room {code}', backTo: 'Back to room {code}',
    howTo: 'How to play', rulesShort: 'Rules', settings: 'Settings', save: 'Save', cancel: 'Cancel', close: 'Close', profile: 'Your profile', editProfile: 'Edit your profile',
    copyLink: 'Copy invite link', clickCopy: 'Click to copy link', copyCode: 'Copy room code', codeCopied: 'Room code copied', copied: 'Link copied', qrLabel: 'QR code that opens the invite link for room {code}',
    goesFirst: 'First consul', random: 'Random', host: 'Host', offline: 'Offline', openSeat: 'Open seat', removePlayer: 'Remove {name}',
    start: 'Start game', needPlayers: '{n} more to start. The game takes 5 to 10 players.', waitHost: 'Waiting for {name} to start the game.',
    extras: 'Extra characters', noExtras: 'None', extraFit: 'With {n} players, {k} can join.', sides: '{loyal} loyal, {plot} conspirators',
    extra: { dream: 'Calpurnia + Decimus', cassius: 'Cassius', casca: 'Casca' },
    extraInfo: {
      dream: 'Calpurnia dreams of two people: Spurinna and Decimus. She can\u2019t tell which is which.',
      cassius: 'A conspirator Spurinna can\u2019t see.',
      casca: 'A conspirator who works alone. He and the others don\u2019t know each other.',
    },
    debug: 'Debug mode', debugWhat: 'What debug mode does', debugOn: 'Debug', getLog: 'Debug log',
    debugInfo: 'Records steps, connections, errors and each player\u2019s browser, without names, characters or votes. Nothing is sent until the host saves the log to GitHub, where it is public.',
    logIntro: 'Everything recorded in this room so far. It will be public once saved.', logSave: 'Save to GitHub', logDownload: 'Download', logUpload: 'Open GitHub upload',
    logLong: 'This log is too long to hand over directly. Download it, then drop the file on the GitHub upload page.',

    role: {
      spurinna: ['Spurinna', 'You read the omens and see the conspirators. Guide the loyal, but quietly: if Brutus names you at the end, all is lost.'],
      calpurnia: ['Calpurnia', 'You dreamed of two people. One is Spurinna, the other is Decimus. Protect the real one.'],
      citizen: ['Loyal Roman', 'You know nothing but your own loyalty. Watch the votes and find the conspirators.'],
      brutus: ['Brutus', 'Ruin three days. If the loyal hold out, you get one strike: name Spurinna and you still win.'],
      decimus: ['Decimus', 'You haunt Calpurnia\u2019s dream beside Spurinna. Make her trust the wrong one.'],
      cassius: ['Cassius', 'The omens don\u2019t show you. Spurinna has no idea what you are.'],
      casca: ['Casca', 'You work alone. The other conspirators don\u2019t know you, and you don\u2019t know them.'],
      plotter: ['Conspirator', 'Win the loyal over, then ruin three days from within.'],
    },
    side: { loyal: 'Loyal', plot: 'Conspirator' },
    know: { plot: 'Conspirators you know', dream: 'One of them is Spurinna' }, knowNone: 'You know nobody\u2019s side.', hiddenOne: 'Cassius is hidden from you.', loneOne: 'Casca is out there too, unknown to you.',
    yourRole: 'Your character', flip: 'Tap to look', alone: 'Make sure nobody sees your screen', ready: 'Ready', waitReady: 'Waiting for {names}', peek: 'Look at your character', inPlay: 'In this game',

    day: ['Guard the Forum', 'Unload the grain ships', 'Watch the city gates', 'Search the bathhouse', 'Bring Caesar to the Senate'],
    dayNo: 'Day {n}', dayTitle: 'Day {n}: {name}', needs: 'Takes {n} people', twoDaggers: 'Takes two daggers to ruin', rejects: 'Rejected proposals: {n} of 5',
    pickCrew: 'Pick {n} people', pickCrewSmall: 'Tap players, yourself included', theyPick: '{name} is picking {n} people', send: 'Propose',
    voteOn: 'Send these {n}?', voteSmall: 'You can change your vote until everyone has voted', approve: 'Approve', reject: 'Reject', lastChance: 'If this is rejected, the conspirators win',
    passed: 'Approved', failed: 'Rejected', score: '{up} to {down}',
    playCard: 'Play a card in secret', loyalOnly: 'The loyal can only serve', plotMay: 'Serve, or use your dagger', serve: 'Serve', betray: 'Betray', theyPlay: 'They are playing their cards', cards: '{n} of {all} played',
    dayOk: 'The day is saved', dayBad: 'The day is ruined', daggers: ['No daggers', '1 dagger', '{n} daggers'],
    strikeYou: 'Who is Spurinna?', strikeSmall: 'Talk with the conspirators, then tap one player', strikeThey: '{name} is looking for Spurinna', strikeTheySmall: 'Three days saved. One strike remains.', strike: 'Strike {name}',
    waiting: 'Waiting for {names} to rejoin', waitTitle: 'Waiting for players to rejoin', waitText: 'Play resumes when everyone is back.',
    consul: 'Consul', going: 'Going', votedYes: 'Approved', votedNo: 'Rejected', table: 'Players',
    history: 'Consul {name}', noVotes: 'No proposals yet.',
    winLoyal: 'The loyal win', winPlot: 'The conspirators win',
    why: { days: 'Three days were ruined', rejects: 'Five proposals in a row were rejected', struck: 'Brutus found Spurinna: {name}', missed: 'Brutus struck {name}, who isn\u2019t Spurinna' },
    again: 'Play again', backToRoom: 'Back to room', seeBoard: 'See the table', result: 'Result', waitAgain: 'Waiting for the host to start again.',

    endGame: 'End game', endSure: 'End this game for everyone?', endText: 'Everyone goes back to the room, and this game is lost.', keepPlaying: 'Keep playing',
    notice_ended: '{name} ended the game', notice_back: '{name} brought everyone back to the room',
    leave: 'Leave', stay: 'Stay', leaveSure: 'Leave this game?', leaveText: 'You can come back from the home page for 10 minutes.', leaveLast: 'Nobody else is here, so you will need the room code to come back.',
    connecting: 'Connecting to the room\u2026', reconnecting: 'Connection lost. Reconnecting\u2026', stepServer: 'Reach the game server', stepJoin: 'Join the room',
    attempt: 'Attempt {n}', slow: 'This is taking longer than usual.', whyServer: 'Your browser can\u2019t reach the game server. Check your connection, or try another network.', whyRoom: 'The server answered, but the room didn\u2019t. Try reloading the page.',
    details: 'Connection details', connInfo: 'Connection info', connIntro: 'What this browser saw while connecting. If someone is stuck, send this and their report.',
    copyReport: 'Copy report', sendReport: 'Send to GitHub', reportCopied: 'Report copied', reportNote: 'No names, characters or network addresses are included. Sending needs a GitHub account, and the report will be public.',
    err_missing: 'There is no open room with that code. Check it with your host.', err_playing: 'That room is in the middle of a game. Ask the host to return to the room, then join.', err_full: 'That room already has 10 players.',
    err_removed: 'The host removed you from the room.', err_bad: 'Could not join. Reload and try again.', err_picture: 'That file could not be read as a picture. Try a JPG or PNG.', err_code: 'Room codes have 5 letters or numbers.',
    rules: [
      ['Two sides', 'The loyal want to save three of the five days. The conspirators want to ruin three. Your character is secret.'],
      ['Each day', 'The consul picks who goes. Everyone votes on it. More than half must approve, or the next player becomes consul. Five rejections in a row and the conspirators win.'],
      ['The task', 'Those who go each play a card in secret. The loyal must serve. Conspirators may betray. One dagger ruins the day. With 7 or more players, day 4 takes two.'],
      ['The last strike', 'When three days are saved, the conspirators step forward and Brutus names one player. If it is Spurinna, the conspirators win after all.'],
      ['Characters', 'Spurinna sees the conspirators. Calpurnia dreams of Spurinna and Decimus, but can\u2019t tell them apart. Cassius is hidden from Spurinna. Casca and the other conspirators don\u2019t know each other.'],
      ['Past days', 'Tap a day at the top to see who went and how everyone voted.'],
    ],
  },
};
export const t = (key, vars = {}) => {
  const s = STRINGS.en[key] ?? key;
  return typeof s === 'string' ? fill(s, vars) : s;
};
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
