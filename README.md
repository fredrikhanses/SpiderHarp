# Spider Harp

Spider solitaire for tablets, in landscape and portrait.

**Play it: https://fredrikhanses.github.io/SpiderHarp/**

- Deals with 1, 2 or 4 suits, and a daily deal with a streak
- Points and bonuses for turned cards, empty columns, clean runs and quick pairs
- 52 levels, one for every card in the deck, that unlock harder deals, 16 tables, 20 card backs and extra hints
- Statistics: wins, losses, streaks, records and more
- Hints that explain themselves, earned by playing
- Cheat whenever you like: pay points to move a card or run to any column. Every cheat costs the same
- A clock during the deal, switched on in the settings, and the time on the score sheet
- Green clubs and yellow diamonds, a setting that makes four suits easier to tell apart
- Drag, or tap a card and then a column. With one-tap moves switched on, a tapped card finds its own place. On a keyboard: arrow keys and Enter, `H` hint, `U` undo, `D` deal a row, `C` cheat
- In English and Swedish, where it is called Spindelharpan. It follows the device's language until you pick one with the EN / SV switch on the home page
- Progress and the current game are saved on the device. Add it to the home screen to play full screen and offline

## Running it locally

There is nothing to build or install. Serve the folder and open it:

    python -m http.server 8000

Then go to http://localhost:8000. The tests run in the browser at http://localhost:8000/tests/.

## Code

| File | What it does |
| --- | --- |
| `js/engine.js` | Rules, scoring, undo, hints and cheats, as pure functions |
| `js/progress.js` | Levels, unlocks, daily streak, statistics and the score sheet |
| `js/table.js` | The card table: layout, animation, drag, tap and keyboard |
| `js/art.js` | Suits, icons and card faces |
| `js/backs.js` | Card back pictures |
| `js/i18n.js` | All texts, in English and Swedish |
| `js/app.js` | Pages, saving and wiring |

The fonts, Besley and Libre Franklin, are under the SIL Open Font License (`fonts/OFL.txt`).
