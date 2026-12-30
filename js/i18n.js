// Every text in the game, in English and Swedish.
// Entries are plain text, lists, or functions that fill in numbers and names.

const en = {
  name: 'Spider Harp', manifest: 'manifest.webmanifest',
  locale: 'en-US', dateLocale: 'en-GB',
  // cards
  suits: { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' },
  card: (r, suit) => `${{ 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' }[r] || r} of ${suit}`,
  levelCard: (r, suit) => `${['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'][r - 1]} of ${suit}`,
  suitCount: (n) => (n === 1 ? '1 suit' : `${n} suits`),
  // shared
  points: 'points', level: (n) => `Level ${n}`, home: 'Home', backHome: 'Back to home', language: 'Language',
  pointsPage: 'How points work', pointsLink: 'Points', collection: 'Collection',
  dealSuits: (suits) => `Deal ${suits}`, playDaily: 'Play daily deal',
  goal: (need, level) => `of ${need} points to level ${level}`, goalTop: 'points at the top level',
  // home
  hints: 'hints', continueGame: 'Continue game', dailyPrefix: 'Daily deal, ', runsOf: (n) => `${n} of 8 runs`, pointCount: (n) => `${n} points`,
  startNew: 'Start a new deal', quick: 'One-tap moves', settings: 'Settings', showTime: 'Show time', aboutTime: 'See a clock at the top of the table while you play.', aboutQuick: 'Tap a card and it moves to a place where it fits.', fourColors: 'Green clubs and yellow diamonds', aboutFour: 'Makes the four suits easier to tell apart.', opensAt: (n) => `Opens at level ${n}`,
  modeNotes: { 1: 'Easiest to win. Points count as usual.', 2: 'A bit harder. Points count 1.5 times if you win.', 4: 'The hardest. Points count double if you win.' },
  daily: 'Daily deal', continueDaily: 'Continue daily deal',
  dailyDone: "Today's deal is won. Come back tomorrow to keep your streak going.",
  dailyFirst: 'Win today to start a streak.', dailyNext: (n) => `Win today to make it ${n} days in a row.`,
  dailyReward: (n) => `That adds <b>${n} points</b> and <b>1 hint</b>.`,
  suitReward: { 1: 'One suit', 2: 'Two suits', 4: 'Four suits' }, tableReward: (i) => `${en.tableNames[i]} table`, backReward: (i) => `${en.backNames[i]} back`,
  // table
  leave: 'Leave table', time: 'Time', moves: 'moves', newDeal: 'New deal', undo: 'Undo', dealRow: 'Deal<br>a row', hint: 'Hint',
  runsDone: (n) => `${n} of 8 runs complete`, rowsLeft: (n) => `Deal a row, ${n} left`,
  inColumn: (card, c) => `${card}, column ${c}`, emptyColumn: (c) => `Column ${c}, empty`,
  youWon: 'You won!', seeScore: 'See your score', makeMove: 'Make this move',
  hintRow: 'Deal a new row.', hintOnto: (card, target) => `Move the ${card} onto the ${target}.`, hintEmpty: (card) => `Move the ${card} to the empty column.`,
  cheat: 'Cheat', stuck: 'No good moves left.', stuckHow: 'Undo, or break the rules once.', cheatFor: (n) => `Cheat for ${n} points`,
  cheatHow: (n) => `Move a card or run to <b>any column</b>. You pay ${n} points when it lands.`, cheatStop: 'Cancel',
  why: {
    completes: 'It completes a run.', turns: 'It turns over a hidden card.', clears: 'It clears the column.',
    builds: 'It builds a longer run.', frees: 'It frees the card below.', leads: 'It opens the way for a better move.', row: 'Nothing useful is left on the table.',
  },
  msg: {
    start: 'Drag a card, or tap it and then tap a column.', startQuick: 'Tap a card to move it, or drag it.', noPlace: 'There is no place for that card right now.', target: 'Now tap the column to move to.',
    sequence: 'Only cards of one suit in order move together.', rank: 'That card needs to go on one rank higher.',
    noMove: 'No good move found, so no hint was used.', noHints: 'No hints left. Every second run you complete earns one.',
    noUndo: 'Nothing to undo.', undone: 'Move undone. Undo costs 5 points.',
    noRows: 'No rows left to deal.',
  },
  bonus: { turned: 'Card turned', empty: 'Empty column', run: 'Run complete', clean: 'Clean run', pair: 'Quick pair', hint: 'Hint', cheat: 'Cheat' },
  // end of a deal
  askTitle: 'End this deal?', askText: (n) => `You keep the <b>${n} points</b> you scored. The suit multiplier and win bonuses only count when you win.`,
  endDeal: 'End deal', keepPlaying: 'Keep playing',
  won: 'You won the deal', ended: 'Deal ended', reached: (n) => `You reached level ${n}`,
  colScore: 'Score', colCount: 'Count', colPoints: 'Points', total: 'Total',
  sheet: { run: 'Runs completed', turned: 'Cards turned', clean: 'Clean runs', empty: 'Empty columns', pair: 'Quick pairs' },
  sheetSaved: (n) => `Moves under ${n}`, sheetNothing: 'Nothing scored yet', sheetCheats: 'Cheats', sheetDebt: 'Debt cleared', dailyStreak: 'Daily streak', day: (n) => `Day ${n}`,
  gainTable: (i) => `${en.tableNames[i]} table unlocked`, gainBack: (i) => `${en.backNames[i]} card back unlocked`,
  gainSuits: (n) => `${n}-suit deals unlocked`, gainHints: (n) => (n === 1 ? 'Extra hint' : 'Extra hints'),
  next: (reward, level) => `Next: ${reward} at level ${level}`, use: 'Use it', inUse: 'In use',
  // collection
  tables: 'Tables', backs: 'Card backs',
  tableNames: ['Green', 'Burgundy', 'Blue', 'Walnut', 'Rosewood', 'Terracotta', 'Aubergine', 'Cherry', 'Teal', 'Sapphire', 'Slate', 'Amethyst', 'Moss', 'Spruce', 'Heather', 'Midnight'],
  backNames: ['Red', 'Navy', 'Amber', 'Black', 'Web', 'Hearts', 'Coral', 'Plum', 'Sunset', 'Rose', 'Harlequin', 'Ocean', 'Emerald', 'Starry', 'Crown', 'Clover', 'Forest', 'Honeycomb', 'Aurora', 'Harp'],
  levelsIn: (suit, from, to) => `Levels ${from} to ${to}, ${suit}`, chooseSuit: 'Levels to show', moreGains: (n) => `${n} more in the collection`,
  locked: (name, level) => `${name}, level ${level}`,
  // statistics
  stats: 'Statistics', deals: 'Deals', all: 'All', played: 'Played', wins: 'Wins', losses: 'Losses', winRate: 'Win rate', percent: (n) => `${n}%`,
  bestScore: 'Best score', fewestMoves: 'Fewest moves to win', fastestWin: 'Fastest win',
  reset: 'Reset', resetTitle: 'Reset statistics?', resetYes: 'Reset', resetNo: 'Keep them',
  resetText: 'All counts and records start again from zero, and <b>this can\'t be undone</b>. You keep your level, points, hints and daily streak.',
  streaks: 'Streaks', winStreak: 'Wins in a row', bestIs: (n) => `Best: ${n}`, dailyWins: 'Daily deals won',
  along: 'Along the way', cleanWins: 'Wins without cheating', hintsUsed: 'Hints used', undosUsed: 'Undos', movesMade: 'Moves made',
  pointsScored: 'Points scored', timePlayed: 'Time played', duration: (h, m) => (h ? `${h} h ${m} min` : `${m} min`),
  // how points work
  whilePlaying: 'While you play', whenWinning: 'When you win', colBonus: 'Bonus', colHow: 'How you earn it', movesSaved: 'Moves saved',
  how: {
    turned: 'Uncover a face-down card.', empty: 'Clear a column for the first time.', run: 'Build king to ace in one suit.',
    clean: 'Finish a run with no undo or cheat since the last one.', pair: (n) => `Finish two runs within ${n} moves.`, undo: 'Take back a move.', cheat: 'Move cards to any column.',
    saved: (n) => `For every move under ${n}.`, streak: 'For each day in a row, up to 7 days.',
  },
  harder: 'Harder deals pay more',
  earning: 'Earning hints', earn: ['You start with three.', 'For every second run you complete.', 'For each new level.', 'For winning the daily deal.'],
};

const sv = {
  name: 'Spindelharpan', manifest: 'manifest.sv.webmanifest',
  locale: 'sv-SE', dateLocale: 'sv-SE',
  suits: { s: 'spader', h: 'hjärter', d: 'ruter', c: 'klöver' },
  card: (r, suit) => `${suit} ${{ 1: 'ess', 11: 'knekt', 12: 'dam', 13: 'kung' }[r] || r}`,
  levelCard: (r, suit) => `${suit} ${['ess', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'knekt', 'dam', 'kung'][r - 1]}`,
  suitCount: (n) => (n === 1 ? '1 färg' : `${n} färger`),
  points: 'poäng', level: (n) => `Nivå ${n}`, home: 'Hem', backHome: 'Tillbaka till startsidan', language: 'Språk',
  pointsPage: 'Så fungerar poängen', pointsLink: 'Poäng', collection: 'Samling',
  dealSuits: (suits) => `Spela med ${suits}`, playDaily: 'Spela dagens giv',
  goal: (need, level) => `av ${need} poäng till nivå ${level}`, goalTop: 'poäng på högsta nivån',
  hints: 'tips', continueGame: 'Fortsätt spelet', dailyPrefix: 'Dagens giv, ', runsOf: (n) => `${n} av 8 sviter`, pointCount: (n) => `${n} poäng`,
  startNew: 'Börja en ny giv', quick: 'Flytta med ett tryck', settings: 'Inställningar', showTime: 'Visa tid', aboutTime: 'Se en klocka överst på bordet medan du spelar.', aboutQuick: 'Tryck på ett kort så flyttas det till en plats där det passar.', fourColors: 'Gröna klöver och gula ruter', aboutFour: 'Gör det lättare att skilja de fyra färgerna åt.', opensAt: (n) => `Öppnas på nivå ${n}`,
  modeNotes: { 1: 'Lättast att vinna. Poängen räknas som vanligt.', 2: 'Lite svårare. Poängen räknas 1,5 gånger om du vinner.', 4: 'Svårast. Poängen räknas dubbelt om du vinner.' },
  daily: 'Dagens giv', continueDaily: 'Fortsätt dagens giv',
  dailyDone: 'Du har vunnit dagens giv. Kom tillbaka i morgon för att hålla sviten vid liv.',
  dailyFirst: 'Vinn i dag för att börja en daglig svit.', dailyNext: (n) => `Vinn i dag så blir det ${n} dagar i rad.`,
  dailyReward: (n) => `Det ger <b>${n} poäng</b> och <b>1 tips</b>.`,
  suitReward: { 1: 'En färg', 2: 'Två färger', 4: 'Fyra färger' },
  // \u00ad marks where a long word may break.
  tableReward: (i) => ['Grönt bord', 'Vinrött bord', 'Blått bord', 'Valnöts\u00adbord', 'Rosenträ\u00adbord', 'Terrakotta\u00adbord', 'Aubergine\u00adbord', 'Körsbärs\u00adbord',
    'Turkost bord', 'Safir\u00adbord', 'Skiffer\u00adbord', 'Ametist\u00adbord', 'Moss\u00adbord', 'Gran\u00adbord', 'Ljung\u00adbord', 'Midnatts\u00adbord'][i],
  backReward: (i) => ['Röd baksida', 'Blå baksida', 'Brons\u00adbaksida', 'Svart baksida', 'Nät\u00adbaksida', 'Hjärt\u00adbaksida', 'Korall\u00adbaksida', 'Plommon\u00adbaksida', 'Solnedgång', 'Ros\u00adbaksida',
    'Harlekin\u00adbaksida', 'Havs\u00adbaksida', 'Smaragd\u00adbaksida', 'Stjärn\u00adbaksida', 'Kron\u00adbaksida', 'Klöver\u00adbaksida', 'Skogs\u00adbaksida', 'Bikake\u00adbaksida', 'Norrskens\u00adbaksida', 'Harp\u00adbaksida'][i],
  leave: 'Lämna bordet', time: 'Tid', moves: 'drag', newDeal: 'Ny giv', undo: 'Ångra', dealRow: 'Dela ut<br>en rad', hint: 'Tips',
  runsDone: (n) => `${n} av 8 sviter klara`, rowsLeft: (n) => `Dela ut en rad, ${n} kvar`,
  inColumn: (card, c) => `${card}, kolumn ${c}`, emptyColumn: (c) => `Kolumn ${c}, tom`,
  youWon: 'Du vann!', seeScore: 'Se dina poäng', makeMove: 'Gör draget',
  hintRow: 'Dela ut en ny rad.', hintOnto: (card, target) => `Flytta ${card} till ${target}.`, hintEmpty: (card) => `Flytta ${card} till den tomma kolumnen.`,
  cheat: 'Fuska', stuck: 'Inga bra drag kvar.', stuckHow: 'Ångra, eller bryt mot reglerna en gång.', cheatFor: (n) => `Fuska för ${n} poäng`,
  cheatHow: (n) => `Flytta kort till <b>valfri kolumn</b>. Det kostar ${n} poäng när de landar.`, cheatStop: 'Avbryt',
  why: {
    completes: 'Det gör en svit klar.', turns: 'Det vänder ett dolt kort.', clears: 'Det tömmer kolumnen.',
    builds: 'Det bygger en längre svit.', frees: 'Det frigör kortet under.', leads: 'Det banar väg för ett bättre drag.', row: 'Det finns inget bra drag kvar på bordet.',
  },
  msg: {
    start: 'Dra ett kort, eller tryck på det och sedan på en kolumn.', startQuick: 'Tryck på ett kort för att flytta det, eller dra det.', noPlace: 'Det finns ingen plats för kortet just nu.', target: 'Tryck på kolumnen du vill flytta till.',
    sequence: 'Bara kort i samma färg och i ordning kan flyttas tillsammans.', rank: 'Kortet måste läggas på ett kort som är ett steg högre.',
    noMove: 'Inget bra drag hittades, så inget tips användes.', noHints: 'Du har inga tips kvar. Du får ett för varannan svit du gör klar.',
    noUndo: 'Det finns inget att ångra.', undone: 'Draget är ångrat. Det kostar 5 poäng.',
    noRows: 'Det finns inga rader kvar att dela ut.',
  },
  bonus: { turned: 'Vänt kort', empty: 'Tom kolumn', run: 'Klar svit', clean: 'Ren svit', pair: 'Snabbt par', hint: 'Tips', cheat: 'Fusk' },
  askTitle: 'Avsluta given?', askText: (n) => `Du behåller de <b>${n} poäng</b> du har fått. Multiplikatorn för färger och vinstbonusarna räknas bara om du vinner.`,
  endDeal: 'Avsluta given', keepPlaying: 'Fortsätt spela',
  won: 'Du vann given', ended: 'Given är avslutad', reached: (n) => `Du nådde nivå ${n}`,
  colScore: 'Resultat', colCount: 'Antal', colPoints: 'Poäng', total: 'Totalt',
  sheet: { run: 'Klara sviter', turned: 'Vända kort', clean: 'Rena sviter', empty: 'Tomma kolumner', pair: 'Snabba par' },
  sheetSaved: (n) => `Drag under ${n}`, sheetNothing: 'Inga poäng än', sheetCheats: 'Fusk', sheetDebt: 'Struken skuld', dailyStreak: 'Daglig svit', day: (n) => `Dag ${n}`,
  gainTable: (i) => `${sv.tableReward(i)} upplåst`, gainBack: (i) => `${sv.backReward(i)} upplåst`,
  gainSuits: (n) => `Givar med ${n} färger upplåsta`, gainHints: () => 'Extra tips',
  next: (reward, level) => `Härnäst: ${reward} på nivå ${level}`, use: 'Använd', inUse: 'Används',
  tables: 'Bord', backs: 'Baksidor',
  tableNames: ['Grönt', 'Vinrött', 'Blått', 'Valnöt', 'Rosenträ', 'Terrakotta', 'Aubergine', 'Körsbär', 'Turkost', 'Safir', 'Skiffer', 'Ametist', 'Mossa', 'Gran', 'Ljung', 'Midnatt'],
  backNames: ['Röd', 'Blå', 'Brons', 'Svart', 'Nät', 'Hjärtan', 'Korall', 'Plommon', 'Solnedgång', 'Ros', 'Harlekin', 'Hav', 'Smaragd', 'Stjärnor', 'Krona', 'Klöver', 'Skog', 'Bikaka', 'Norrsken', 'Harpa'],
  levelsIn: (suit, from, to) => `Nivå ${from} till ${to}, ${suit}`, chooseSuit: 'Nivåer att visa', moreGains: (n) => `${n} till i samlingen`,
  locked: (name, level) => `${name}, nivå ${level}`,
  stats: 'Statistik', deals: 'Givar', all: 'Alla', played: 'Spelade', wins: 'Vinster', losses: 'Förluster', winRate: 'Andel vinster', percent: (n) => `${n} %`,
  bestScore: 'Högsta poäng', fewestMoves: 'Vinst med minst drag', fastestWin: 'Snabbaste vinst',
  reset: 'Nollställ', resetTitle: 'Nollställa statistiken?', resetYes: 'Nollställ', resetNo: 'Behåll',
  resetText: 'Alla antal och rekord börjar om från noll, och <b>det går inte att ångra</b>. Du behåller din nivå, dina poäng och tips och din dagliga svit.',
  streaks: 'I rad', winStreak: 'Vinster i rad', bestIs: (n) => `Bäst: ${n}`, dailyWins: 'Vunna dagens giv',
  along: 'Längs vägen', cleanWins: 'Vinster utan fusk', hintsUsed: 'Använda tips', undosUsed: 'Ångrade drag', movesMade: 'Gjorda drag',
  pointsScored: 'Poäng totalt', timePlayed: 'Speltid', duration: (h, m) => (h ? `${h} h ${m} min` : `${m} min`),
  whilePlaying: 'Medan du spelar', whenWinning: 'När du vinner', colBonus: 'Bonus', colHow: 'Så får du den', movesSaved: 'Sparade drag',
  how: {
    turned: 'Vänd upp ett dolt kort.', empty: 'Töm en kolumn för första gången.', run: 'Bygg från kung till ess i en färg.',
    clean: 'Gör klar en svit utan att ha ångrat eller fuskat sedan den förra.', pair: (n) => `Gör klart två sviter inom ${n} drag.`, undo: 'Ta tillbaka ett drag.', cheat: 'Flytta kort till valfri kolumn.',
    saved: (n) => `För varje drag under ${n}.`, streak: 'För varje dag i rad, upp till 7 dagar.',
  },
  harder: 'Svårare givar ger mer',
  earning: 'Så får du tips', earn: ['Du börjar med tre.', 'För varannan svit du gör klar.', 'För varje ny nivå.', 'För att vinna dagens giv.'],
};

export const LANGUAGES = { en, sv };
export const LANGUAGE_NAMES = { en: 'English', sv: 'Svenska' };

// The texts in use. Read it as T.t.home, so a change of language shows everywhere.
export const T = { lang: 'en', t: en };
export function setLanguage(lang) {
  T.lang = LANGUAGES[lang] ? lang : 'en';
  T.t = LANGUAGES[T.lang];
}
// Swedish on a Swedish device, English everywhere else, until the player chooses.
export const deviceLanguage = () => (/^sv\b/i.test(navigator.language || '') ? 'sv' : 'en');
