# Undercache: development notes

A daily dig for Reddit on Devvit Web, in the spirit of geocaching. The world is one archipelago that grows by an island a day, and the new island's post is pinned. Every island is about five screens of map and starts uncharted for each player. Each island gives you three digs: each one uncovers the ground around it. Caches come with riddles. Solve the riddle and one dig is enough. You can hide a cache of your own with a riddle, and it becomes a post the community works out in the comments.

## How a day works

- **One new island a day** (the code calls an island a site), added at midnight UTC. Each community has its own islands: an island's shape is drawn on the server when it opens (see Nothing is trusted). The daily post is pinned and the previous one unpinned.
- **One permanent world.** Every island so far sits on the world map (the compass button, top left), each drawn as far as that player has charted it, with how many of its caches they have found. Tap one to sail there from any post. Nothing on an old island is ever reset: its caches, logbooks and each player's charted ground stay. Islands take their places on a honeycomb spiral outward from the first (`src/shared/world.ts`), so none ever moves.
- **Three digs on every island** (`DIGS_PER_ISLAND`). They belong to the island, not to the day: each of the Keeper’s islands gives a player three, once (`own:{sid}:{user}`), and they keep until they are used. When they are gone the player can come back with a spare dig (`SPARES_PER_DAY`, 2 a day for all islands together, `spare:{day}:{user}`), from the day after their first dig there. So an island is three digs for everybody on the day they land on it, and a miss costs a night. A dig uncovers the 3 x 3 around it. What you have uncovered is yours alone and stays uncovered for good.
- **What stands on an island** (`src/shared/site.ts`). There are 289 kinds of thing (a lighthouse, a piano, whale bones, a rocket) and an island gets 27 to 50 of them, so every island is a different splice and a riddle has that much to point at. The old chart shows most of them from the start, drawn in ink. The rest appear only when the ground they stand on is uncovered. One kind that comes in colours (flags, tents, rowboats, parasols, doors, balloons) stands there two to four times over, each in different paint, and paint doesn’t show through the fog. Any thing can be turned to face west (`west`: its drawing is flipped). Five kinds are props for scenes (`byHand`: table, chair, footprints, headstone, arrowsign, drawn in `scripts/art/props.mjs`): they have no home, the generator never picks them, and they are the last five of `LANDMARK_KINDS`. Tapping a thing gives its plain name and anything written on it.
- **The Keeper’s caches.** Three are buried on every site before anyone arrives: an easy one, a tricky one and a hard one, worth 10, 20 and 30 points (25, 50 and 75 to the first finder). A cache is under a thing or in open ground: `over` in `dig` (`src/shared/engine.ts`) makes a dig on any square of the thing find what is under it. The riddles are written by hand for each island and kept in a bank (`src/shared/bank.ts`, built from `scripts/bank-draft.mjs` by `scripts/bank.mjs build`, which checks every square, length and rule). Each island of the bank is kept whole in that file, as it was grown, so the generator can change and new things can be drawn without moving anything; only `scripts/bank.mjs build regrow` grows them again. On top of that the draft gives each island a scene (`SCENES`: things set down by hand, some with writing) and writing on things it already had (`WORDS`); `siteOf` puts the world’s dress on, then the scene, then the writing. Writing on a scene’s thing is open to anyone who taps it. Writing on any other thing is `sealed`: `markOf` sends it only to a player who has uncovered the thing, so it is the second half of a riddle that cannot be skipped. A test requires a cache under every sealed thing, so three digs always clear an island. What a riddle may and may not be is written at the head of `scripts/bank-draft.mjs`, with how each set is checked by a blind judge. Every island is one of the bank’s 32, taken in turn; when the bank has been gone through it starts again, so more have to be written before then. The bank holds every answer: it is server code only, and the repository should stay private while the game is live. Only the easy cache puts a number on a hole.
- **The number on a hole** is the steps (north, south, east, west) to the nearest of the Keeper's caches you haven't found, if one is within `EARSHOT` (3) steps. Further away, the hole shows nothing. The numbers stay live: find a cache and your old holes point at the next one.
- **Player caches, each on its hider's own island** (`offer`, `settle`, `hide` in `src/shared/engine.ts`). A player picks an island from `ISLES_OFFERED` (3) grown from seeds drawn on the server, and sees all of it. One hide a day, anywhere on its land, with a riddle of 12 to 160 letters that can't name the square (a grid reference like F7 is refused). The sheet for writing it shows up to four things that stand near the spot, and marks any that a finder can't see from the start (one the chart leaves out, or a colour). Nobody digs on their own island, and nothing of a player's is buried on one of the Keeper's.
- **A player's cache only turns up for someone digging for it.** It never puts a number on a hole, and a dig finds it only if that dig is looking for it: the client sends the id of the cache whose riddle is showing above the map as `target`. So the riddle is the only way to one, however many players are digging on the island, and an island can hold many without anyone stumbling on them. Where a player looked for a cache in vain is remembered (`tried:{sid}:{user}`) and shown as a red cross while that riddle is showing. A hole can be dug again, but only to look for a cache that hasn't been looked for there.
- **Room grows with the players.** Every hider has an island of their own, so there is no cap on caches. A cache somebody has found is never dug up; one nobody has found can be dug up by its owner (`unbury`). A cache has no last finder. The tenth (`LOGBOOK_PAGE`) is a feat for them and for the hider.

- **Three counts of digs.** An island's own (`DIGS_PER_ISLAND`, 3, never refilled), the day's spare digs for going back to one of the Keeper's islands (`SPARES_PER_DAY`, 2), and the day's digs on other players' islands (`VISITS_PER_DAY`, 2), so a visit never costs a dig at the Keeper's and each player brings the same few digs to what other players made. `digsOn` in `src/client/words.ts` says which count the next dig on the island in view comes out of, and the shovels in the top bar are drawn for that one: plain for the island's own, gold for spare digs, blue for visits. A view carries what the screens need: `own` and `back` for the island, `fresh` (the Keeper's islands the player has never dug on), and on `me` the `sparesLeft` and `behind` (the islands a spare dig could take them back to today, kept in `behind:{user}`). When an island's own three run out, the sheet that sums it up offers where there is more to dig, side by side: on the Keeper's side the islands they have not dug on (or else a spare dig for going back), and on the players' side their islands (or else the player's own). The way to what other players made is always one of the two, however many of the Keeper's islands there are.

- **Building never breaks a riddle.** `build` in `engine.ts` places, moves, turns round (`turn`), writes on (`write`, up to `WORDS_MAX` letters, sealed or not, checked by `checkWords`) and removes things on the owner’s island with no locks (only a bridge stays). A cache can be buried under a thing. A thing that is changed or taken away is kept in the island’s `marks` with `until`, for as long as a cache buried while it stood is still there (at most `PAST_KEPT`). A visitor is sent those as `site.past`, and `asIt` in `src/client/words.ts` puts together the island as it was when the riddle they hunt was written. The owner always sees the island as it is.
- **Players' islands are never on the Keeper's map.** `picks` in `engine.ts` chooses three for a visitor from a fixed number of islands (the six newest and six from anywhere in the list, by the visitor's name and the day), so it costs the same for ten islands or ten thousand, a visitor sees the same three all day, and a crowd is spread over all of them. `balance.test.ts` checks the cost. The owner is sent where visitors dug for each cache in vain (`missed:{cid}`).
- **Points are for finding.** Every find counts on the all-time board. The board for today (`lb:d:{day}`) counts the day's own island and the one player's cache a day, so it is not led by whoever is new and has the most islands behind them. 25 for being first to one of the Keeper's caches, 10 for a later find of one. A player's cache is worth 10, for the first one found each day; more that day count as finds and score nothing. Being first to a player's cache is recorded (logbook, flair, titles) but scores no extra.
- **Royalties are for hiding**, and have their own board. Burying a cache earns nothing. Each different player who finds a cache of yours earns you one royalty, once a week (weeks start on Monday, UTC). Royalties earned while you were away are shown once when you come back.
- **Stars are for good riddles.** A player has one star a day, to give to a riddle a player wrote, once they have solved it (`star` in `engine.ts`). A star is one more royalty for the riddle's writer. It follows the rule royalties do: a player's star reaches the same hider once a week, and a star that is turned away for that isn't spent. The riddle given the most stars in a day is the riddle of the day (`crown`): among equals, the one more players have found, then the older one. It is crowned by the first request after the day is over or by the daily job, whichever comes first. Its writer earns Laureate, its post's flair turns gold, and it heads the riddles board, which lists the riddles given the most stars over the last seven days (`praised`).
- **Why two scores.** A hider can tell a friend, or a second account, where their cache is, so anything paid for a player's cache can be arranged. Only the server knows where the Keeper's caches are, so they carry most of the points and the bonus for being first. What can be arranged is capped at what one honest find a day is worth, and a royalty takes another player, as does a star. See Balance.
- **Logbooks.** Every cache lists who found it, in order, with the first marked, the title each finder wears, and the line they signed with. A finder signs with a line of up to 80 letters (`checkNote`: like a riddle, it can't name a square), and can sign again to replace it. For a cache with a post of its own, one more button puts the line under that post as the player's comment.
- **Keepsakes** (`src/shared/keepsakes.ts`). Each of the Keeper's caches holds one of 24 keepsakes (12 common, 8 uncommon, 4 rare), chosen from the island's own random number when it opens, and no two caches on an island hold the same one. Everybody who finds the cache gets the same keepsake, so where a thing is can be passed on, and an old island is worth going back to. The odds get better with the riddle: the first cache holds something rare 2% of the time, the second 8%, the third 25% (`ODDS`). A player holds a count of each (`keeps:{user}`), and their page shows the whole set, with the ones they are missing as shapes. Caches hidden by players hold nothing. Filling the set takes about 93 finds of the Keeper's caches (31 islands cleared); the first five kinds take about 5 finds and twelve take about 16.
- **Titles** (`src/shared/rules.ts`). Eight ladders, each counting one thing: caches found, first finds, royalties for hiding, islands cleared of the Keeper's caches, keepsakes collected, days in a row, kinds of thing in the field guide, and squares charted first. A rung is held when its number is reached, so a ladder is worked out from the player's record and never stored. Nine feats are things that happened once (Hat Trick, Cold Case, Last Word, On the Map, Laureate and so on) and are kept as a list. 40 titles in all.
- **The field guide and charting** (`dig` in `src/shared/engine.ts`). A dig adds to `guide:{user}` every kind of thing it brings out from under the fog that the player had never uncovered, and claims in `chart:{sid}` every square of land round the hole that nobody had uncovered before. `charters:{sid}` keeps how many squares each player claimed on an island, and the one with the most is its `chief`, whose name the world map shows. Both come back in the dig's response (`guide`, `charted`) and are shown on a slip over the map.
- **Tiers.** Every title has a tier from 1 to 4 (`tier` on each rung and feat). The top of each ladder and the two rarest feats are tier 4. In the game a title is a tag with its kind's emblem, and the tier decides how much is made of it (`.pill.t1` to `.pill.t4` in `index.css`): plain, a bronze trim, a silver frame with a band of light that crosses it, then gold leaf that shimmers, with a crown and two sparks. A player's page has a crest in the same four steps. Nothing moves under `prefers-reduced-motion`.
- **The title worn, and flair.** A player wears one title: the ladder they are furthest up, or the ladder or feat they chose. Wearing a ladder means wearing its highest rung, so it grows as they climb. It is shown beside their name on the boards and in logbooks, and it is their user flair. A flair on Reddit is one colour and one line of text, so the tier is written into the text: a mark for the kind, the title with the number that earned it, and a star for each tier above the first ("⛏️ Pathfinder · 61 finds ★★"). The colour is its kind's (`TITLE_COLOURS`), except that a top-tier title is gold whatever its kind, with a crown for its mark (`titleLook`). Flair is only set over no flair, or over flair Undercache set itself.
- **The next title in reach** (`nextGoal`) is the rung the player is closest to, across all ladders. It is shown on the end-of-day card and on the player's page, and on a find only when it is one step away. A streak is climbed with the run of days they are on, not their best.
- **Each title is announced once** (`untold` in `engine.ts`), whether it was earned by the player's own dig or by somebody else's while they were away (a hider's royalties, or a riddle of the day).
- **A player's page.** Tapping a name shows the title they wear, their ladders, and their shelf: every cache they hid, newest first, with its riddle, how it is doing and the last line signed in its logbook. A cache that was dug up to make room stays on the shelf. The page also says where the player's island is, with a button to sail there. The shelf never says where a cache is to somebody who hasn't found it.
- **Seals and gold tags.** An island the player has cleared of the Keeper's caches is stamped with a seal on the world map. An island where something rare is still buried for that player carries a gold tag, and so does the riddle that leads to it.
- **No chat.** Talk happens in Reddit's comments. A cache hidden by a player is a post of its own, and each of the Keeper's riddles links to the comments of its island's post (`postUrl` on the view). There used to be a live chat in the game. It duplicated the comments, it needed a crowd at the same moment, and what was typed in it never passed through Reddit's filters or mod queue.

## Layout

| Path | What it is |
| --- | --- |
| `src/shared/site.ts` | The island: a 36 x 40 grid generated from a seed. `recipeOf` gives its size, shape and world (`theme`: ten of them). The land is cut from smooth noise inside a ring of open sea, then fresh water is cut into it (`wet`: a lake, ponds, and rivers that run downhill from a spring to the sea, kept as `pools` and `rivers`), then every cell gets its ground (sand, grass, woods, rock, meadow, marsh, field, high ground). Also what stands on it: 284 kinds of thing, each with its plain name, the ground it likes, whether it comes in colours or points, and for the 53 big ones its `shape` (rows of `#` for squares it stands on and `o` for squares it leaves open). `spanOf`, `footprint` and `openIn` turn a shape into cells. A bridge is the one thing that stands on water. The things of the five newer worlds are written into this file by `scripts/art/all.mjs` (between the `worlds:` markers). Also the grid's column names. |
| `src/shared/dress.ts` | Which islands of the bank wear the dress of one of the newer worlds: the world, the things swapped (same square, same shape) and the big things added. The bank keeps each island as it was grown and the dress is put on when the island is read (`siteOf`), so no riddle moves. Written by `scripts/riddles/dress.mjs`, which only swaps things no riddle speaks of and checks all three riddles afterwards. |
| `src/shared/bank.ts` | The Keeper's riddles, written by hand: for each island, its seed, its land and everything on it exactly as they were when the riddles were written, and three riddles with the cells they are buried on. Written by `scripts/bank.mjs build` from `scripts/bank-draft.mjs`. The build keeps the layout of an island already in the bank, so the generator and the art can change without moving a riddle off its square; `build regrow` grows every island again, and then every riddle has to be rewritten. `scripts/islands.mjs` prints islands as text. The riddles are written in `scripts/riddles/data.mjs`, each with the relation that fixes its square (halfway between two things, the square a rainbow leaves open, and so on); `scripts/riddles/cands.mjs` lists what an island has and `scripts/riddles/check.mjs` checks every riddle against its island and writes the draft. Never imported from `src/client`. |
| `src/shared/keepsakes.ts` | The 24 keepsakes, how rare each is, and which ones the Keeper's caches on an island hold. Their drawings are in `src/client/sprites.ts`. |
| `src/shared/bots.ts` | Players that don't read riddles: one follows the numbers, one digs at random, one taps the things the chart shows. Used by `npm run balance` and `balance.test.ts` to check the game stays hard for them. |
| `src/shared/ring.ts` | A player and their accomplices burying caches for each other for a week, played with the real rules, to check the boards can't be climbed that way. |
| `src/shared/world.ts` | Where each island sits on the world map. |
| `src/shared/rules.ts` | Digs per day, how far a hole can sense a cache, how many finders and caches there is room for, the two scores and why there are two, riddle and note limits, and the titles: ladders, feats, which one is worn, and the next one in reach. |
| `src/shared/engine.ts` | All the rules, against a small key-value `Store`: opening a site, what one player may see, the world map, digging, hiding, logbooks and signing them, stars and the riddle of the day, ranks, a player's page, taking a player off the boards, removing what a player wrote, deleting a player. The Redis schema is documented at the top. |
| `src/shared/memory.ts` | The `Store` in memory, for the demo and the tests. |
| `src/server/core/store.ts` | The `Store` on Devvit Redis. |
| `src/server/core/post.ts` | The daily post (and pinning), test posts, a post per player cache, and post flair. |
| `src/server/core/days.ts` | Day ids, daily numbers, which site or cache a post shows, and which islands a player may sail to. |
| `src/server/core/social.ts`, `laurel.ts`, `privacy.ts`, `stats.ts`, `journey.ts`, `avatars.ts` | Follow and the flair for the title worn, crowning yesterday's riddle of the day, delete-my-data, per-site counters, Devvit Journeys, Snoovatars. |
| `src/server/routes/api.ts` | `/api/init`, `/api/world`, `/api/isles`, `/api/isle/offer`, `/api/isle/settle`, `/api/isle/build`, `/api/isle/unbury`, `/api/dig`, `/api/hide`, `/api/logbook`, `/api/sign`, `/api/sign-post`, `/api/star`, `/api/riddles`, `/api/wear`, `/api/player`, `/api/ranks`, `/api/share`, `/api/follow` |
| `src/client/chart.ts` | The ground as pixels: the smoothed coastline, distance from the shore, what is charted, and the colour of every pixel in both looks. What never changes about an island (its coast, and the whole sheet in ink) is worked out once and kept, so a dig only repaints the newly charted ground. |
| `src/client/map.ts` | Draws the sheet through a window the player drags about: the ground, what is scattered and standing on it, the surf, the cursor, then the border, the margins with the grid's letters and numbers, and the small chart of the whole island. Also the whole-island chart for the feed card. |
| `src/client/sprites.ts` | The palette, and sprites hand-drawn as rows of palette letters: the first twelve things, trees, rocks, chests, keepsakes, the emblems on titles. Also the ink version of any sprite, its paint in other colours, and its mirror image. |
| `src/client/curios/` | The other sixty things, in four files by where you would expect to find them (the shore, a village, old ruins, somebody's parlour), and `index.ts`, which has every kind's drawing. |
| `src/client/uiart.ts` | The panels and buttons as pixel-art nine-slice frames. |
| `src/client/atlas.tsx` | The world map. |
| `src/client/game.tsx`, `sheets.tsx`, `words.ts` | The play screen; the sheets (riddles, logbook and signing, hide, ranks, your own page and other players', found card); the wording of hints and statuses. |
| `src/client/splash.tsx` | The inline feed card. Its island is drawn again twelve times a second while it is on screen (`drawChart` in `map.ts`, from ground painted once), and once only under `prefers-reduced-motion`. |
| `src/client/life.ts` | Whatever moves that doesn't stand on a square: surf, the swell on the old chart, the current of each river, ripples, fish and ducks in still water, lava bubbles, butterflies, crabs, smoke, cloud shadows, birds, and each world's weather. Worked out once per view and drawn in two passes (water under the things, air over them), for the map and the card alike. Everything is placed from the seed and the time, so nothing is remembered between frames. |
| `src/client/sound.ts` | The sounds, made from oscillators and noise with no files. Nothing plays before the first tap, or at all once the player turns the sound off (kept in localStorage). |
| `src/client/decor.ts`, `src/client/fx.ts` | Each world's trees, rocks, peaks, reeds, bushes and bits, and the small drawings in several frames (birds, fish, smoke, the treasure chest). Both come from `scripts/art`. |

## Nothing is trusted, and nothing leaks

The client only ever sends "dig this cell, looking for this cache" or "hide here with this riddle". The server decides what was found. It never sends a cache's position until that player has found it (or hid it), and it never sends ground the player hasn't uncovered: fogged land arrives as `#`, a thing the chart leaves out is not sent until that player uncovers it, and neither is the paint on a thing the chart does show. What a cache holds is sent only to a player who has found it. That it holds something rare is sent to everyone, on purpose. The number an island is grown from is drawn on the server the first time the island is needed, and it stays in Redis, as does the number that places the Keeper's caches (`seedOf` in `engine.ts`). It used to come from the date. The code that grows an island reaches every browser in the client's source map, so anyone could have drawn an island under its fog, hidden landmarks and all, for any day. The demo and the tests are the exception: the in-memory store asks for islands by the date, so that every run gets the same ones.

Nothing a player can try for free says where a cache is. A dig the server turns away costs nothing, and it is only turned away for reasons the player already knows: no digs left, the sea, or a hole they have already dug (or already dug for that cache). Hiding is refused only for the player's own reasons too (fog, the daily limit, a full island, their own cache on that cell). Two caches can lie on one cell.

Two finders at the same moment can't both be first: first is whoever's increment of the cache's find count returns 1.

## Posts and flair

- The daily post gets the flair "Daily" and is pinned. "Daily" is a post flair of the community's own, which the app adds (for mods only) the first time it posts, so it is in the community's flair list.
- A cache's post is submitted as the player (`runAs: 'USER'`, with the riddle as the user-generated content). If Reddit hasn't granted that, the app posts it with the player's name in the title.
- A cache's post flair starts as "Not found yet" and becomes "Found · first: u/name", then "Found by N · first: u/name", and after its tenth finder "Dug up · found by 10 · first: u/name". The stars its riddle has been given are added ("Found by 4 · ★ 2 · first: u/name"), and a riddle of the day says so on gold.
- A player's user flair is the title they wear (see How a day works). It is checked against what was last set (`flair:ours`) before Reddit is asked, so most digs cost no call to Reddit.
- A signature goes under a cache's post as a comment only when the player presses the button for it (`/api/sign-post`), always from the player's own account. The comment is tied to the line (`notepost:{comment id}`), and if it is deleted or removed on Reddit the line comes out of the logbook (`/internal/triggers/on-comment-delete`).
- A cache's post is made from the player's own account too. If Reddit refuses it, the cache has no post: the app never posts what a player wrote in its own name.
- Flair is set by text and colour, so the subreddit needs no flair templates.

## Devvit Journeys

`src/server/core/journey.ts` and `src/client/journey.ts`. App.Ready when the map is interactive, Journey.Start on the first dig of a visit to one of the Keeper's islands, Journey.Progress after each dig the server has checked, Journey.Interaction for dragging the map, picking a riddle, hide, riddles, ranks, logbook, the world map, share and follow, and Journey.End when the island's own three digs are used (score = points earned on the island). A journey is one island's three digs: spare digs and visits to players' islands are beside it. Progress and End are sent by the server.

## Look

An old chart on a green baize table, which turns to colour where you have dug.

- **Two looks on one sheet** (`src/client/chart.ts`). Uncharted ground is the chart in ink: the coastline, lines of water following it out to sea, hatching over the unknown land, a dotted grid, and the paper itself in three close tones with darker edges. The sea has a thin blue-green wash over the paper, so the land stands out from it before anything is charted. Charted ground is full colour: surf that runs up the shore and slides back, shallows, deep water, a rim of beach, then grass, woods, sand or rocky ground. Where the colour stops it dries a little darker, like the edge of a wash.
- **No squares.** The rules work in cells, but the cell grid is smoothed into a coastline (straight shores stay put, corners round off, stair-steps become slopes) with a slight wobble, and everything is painted from each pixel's distance to the shore. Borders between kinds of ground are nudged about the same way.
- **A window onto a bigger sheet** (`src/client/map.ts`). The island is 36 x 40 cells and the window shows about 10 x 11, so the player drags the map. The ruled border slides with it. Inside the border, a margin along the top carries the column letters and one down the left the row numbers, and the selected cell's letter and number turn red. A small chart in the bottom right corner shows the whole island at two pixels a cell, with a red box round the part in view; tapping it jumps there, and it dots everything the player can see standing on the island. A first visit starts wherever the window takes in the most of what the chart shows.
- **The grid is still readable.** Columns are lettered A to Z without I and O (as on real map grids, so O6 can't be read as 06) and rows numbered 1 to 28, the hint line gives the selected cell's reference (for example "F7 · Old well"), and neighbouring cells of grass or sand differ by one shade.
- **Uncharted land isn't blank.** The hatching comes and goes in patches, and the old chart's guesses are scattered over it: a hill here, a tuft there. They are placed by the island's seed and say nothing about what is really there.
- **Sprites** (`src/client/sprites.ts`, `src/client/curios/`): each of the 72 things, and every tree, rock, chest and marker, is drawn by hand as rows of palette letters, with a ramp per material, light from the top-left and one dark plum outline. The mill's sails turn, the fire flickers, the lighthouse sweeps, the open chest glints, and four more things have a second drawing shown turn about (the flag, the fountain, the cauldron, the flying saucer). A thing that comes in colours is drawn once in red, and the other paints are made by swapping its three reds. Under the fog a thing is drawn the way an old chart would have it: an ink outline filled with a wash of its own colours, faded (`CHARTED` in `sprites.ts`), with any paint left in ink so the chart never says which colour it is. The pen drawings out at sea (the compass rose, the ships, the sea serpent) are plain ink: each sprite has an ink version, its colours mapped to four inks by brightness. `node scripts/curios.mjs <file>` draws one file's sprites enlarged, without a browser, and checks them.
- **A dig is shown happening** (`drawMap`). The colour spreads out from the hole over about 0.7 seconds, the marker drops in once it has passed, and only then does a card come up for what the dig found. Motion was added here and nowhere else: it answers a tap, and nothing new runs while a riddle is being read. With `prefers-reduced-motion` it all appears at once.
- **Markers.** A dig leaves a mound with a board planted in it. The board shows the steps to one of the Keeper's caches, red for 1, orange for 2 and yellow for 3, or a grey dash when none is within 3 steps. A small red cross on a slip of paper marks a hole where the player looked in vain for the cache they are digging for.
- **UI** (`src/client/uiart.ts`): panels and buttons are 12 x 12 pixel sprites used as nine-slice border images. Parchment panels carry the same ruled double border as the map. The only red thing on screen is the button that digs.
- **Scale.** One art pixel is a whole number of the screen's own pixels, so the hatching and dither stay even. If that would shrink the map by more than a sixth, it fills the space instead.
- **Type**: Jersey 15 (SIL OFL), bundled through `@fontsource`.

## The preview in the feed

`src/client/splash.tsx` is the post as it shows in the feed, before anyone opens it, and it decides whether they do. Reddit gives it up to 512 pixels of height (`"height": "tall"` in `devvit.json`).

- **The island is the picture.** The whole island, with everything the chart shows standing on it, at two screen pixels to an art pixel (less if the space is short, always a whole number of the screen's own pixels). A ship from the old chart crosses the sea north of it.
- **One riddle**, written out as you watch, once. It can already be worked out from the picture.
- **One button**, with the digs left and how many players are digging there.
- On a phone that is all: the post's own title, above the card in the feed, already says the game's name and the island's. On a wide screen the island is on the left, with the name, the riddle and the button beside it.
- It is one fetch and one small canvas, and it doesn't load the game's sheets.

## One thing at a time

The game has grown several things to keep track of (points, royalties, titles, keepsakes, logbooks), and they are not all shown at once. A screen says what just happened, and the rest is one tap away.

- **A find** shows the chest, the points and what was inside. A title is named if the find earned one. Signing the logbook is a button on the card, and happens in the logbook.
- **A star** is asked for on the card for a find of a player's cache, in the place where one of the Keeper's caches shows its keepsake. It is one button, and it is not there once today's star is spent.
- **The strip above the map** carries the riddle and one status tag. The stars a riddle has are on the list of riddles, where a riddle is picked.
- **Writing a riddle** is one line of what to do, what stands near the spot, the box, and one line of what it earns.
- **The end of an island's three digs** has its own short card: how it went, the next title in reach, when a spare dig works there and when the next island opens, a row of buttons for where there is more to dig (the Keeper's islands and players' islands), and a row to post the result and follow.
- **A player's page** is the title they wear, one line of numbers and three tabs (titles, keepsakes, caches). A ladder is one row with the rung held, the next one and a bar, and opens to show every rung. The title to wear is picked from one list, behind "Change".
- **In lists** (the boards, logbooks) the tag beside a name is the title alone. The number that earned it is on the player's page and on their flair.
- **Explanations** are one line, where a screen needs one at all.

## First play

There are no tutorial screens. The first riddle is on screen above the map from the start, and it can be solved with one dig. One line of hint text under the map changes with what is selected (on a first visit it says to drag the map), and the dig button says what it will do, including which cache it is digging for.

## Balance

```sh
npm run balance          # how the bots do under the rules as they are
npm run balance -- all   # also other ranges for the numbers, and the old rules
```

The game has to stay hard for a player who doesn't read the riddles, or the riddles are decoration. `src/shared/bots.ts` has two such players: one follows the numbers on its holes as well as they can be followed, one digs at random. Over 600 islands, with the rules as they are:

| | A find on the first day | First find after | All three of the Keeper's caches |
| --- | --- | --- | --- |
| Follows the numbers, never reads | 50% | 5.6 digs | 15 digs (a week, with every spare dig) |
| Digs at random | 9% | 50 digs | 91 digs |
| Reads the first riddle | 100% | 1 dig | |

Neither bot can find a cache hidden by a player at all. Guessing at one is 1 in 224 a dig.

A third player doesn't read either, but knows that most of the Keeper's caches lie under a thing (2.5 of an island's 3, under one of about 35 things the chart shows), and that a dig on any square of a thing turns up what is under it. It taps the things one after another, a dig each (`tapMonth`). How digs are handed out decides whether that pays. Over 30 days with a new island each day, 90 caches in all:

| How digs are handed out | Caches found without reading | Digs used |
| --- | --- | --- |
| The rules as they are: 3 on each island for good, 2 spare a day | 11.5 | 148 |
| 3 a day in all (the rule until 0.0.37) | 6.5 | 90 |
| 3 on each island for good, and no going back | 6.5 | 90 |
| 3 a day on every island | 61.5 | 977 |

Somebody who reads and gets two digs in three right finds about 60 of the 90. So if an island's digs came back every day, tapping would do as well as reading. That is why they don't, and why going back comes out of one small count for the whole archipelago and not out of a count for each island. `balance.test.ts` fails if tapping finds more than 18% of a month's caches under the rules as they are.

The first version had an 11 x 12 island (59 cells of land), a number on every hole giving the steps to the nearest cache of any kind from any distance, and caches found by anyone who dug on them. Under those rules the number-following bot found a cache on 95% of days and had all three of the Keeper's caches after 6.5 digs, and on an island full of player caches digging at random found one on 79% of days. Making the island bigger without changing the rules made it worse (3.7 finds a day with 30 player caches), because every cache was one more thing to home in on. `src/shared/balance.test.ts` fails if a change brings that back.

The same goes for the boards. `src/shared/ring.ts` plays a week in which one player and their accomplices each bury a cache every day, tell each other where it is, and give each other's riddles their stars:

| What the one player makes in a week | First scoring rules | Now |
| --- | --- | --- |
| With 1 accomplice | 245 points | 70 points and 2 royalties |
| With 5 accomplices | 1,085 points | 70 points and 10 royalties |
| With 10 accomplices | 1,260 points | 70 points and 20 royalties |
| Nobody's accomplice: two of the Keeper's riddles and one player's riddle a day | 210 points | 210 points |

The first scoring rules paid 25 for any first find, 5 for burying a cache and 5 to the hider for every find, all on one board, so an account with accomplices made five times what an honest player could. Now the 70 points are what anyone gets for solving one player's riddle a day, however many accounts feed them, and the royalties are on a separate board and need a different account each. What is left: someone with many accounts can still collect two royalties per account per week, one for the find and one for the star. (Before stars it was one.) The same accounts could also make one of their riddles the riddle of the day, on a day when honest players gave fewer stars than they have accounts. Logbooks are public, so the same names finding the same hider's caches every week is there for anyone to see.

No rule closes that, because the app only ever knows a username. So a moderator can take a player off the boards (**Undercache: take a player off the boards**). `bar` in `engine.ts` only records the name. The player keeps playing and scoring, and is left out wherever a board or a place on one is shown, so putting them back loses nothing.

What isn't done, and why: counting a royalty only from a Reddit account of some age (the app can read an account's age and karma) would make each extra account cost more, but it would also mean a find by somebody who joined Reddit to play pays the hider nothing. Giving every player different cache positions would stop players telling each other where a cache is, and the comments under a riddle are the point of the game.

## Run it

Requires **Node 24+**.

```sh
npm install
npm run login     # devvit login
npm run dev       # devvit playtest
```

After changing code, `npx devvit upload` stores a new version but doesn't update the subreddit. Follow it with `npx devvit install <subreddit>`.

**Keep every `@devvit/*` package on one version.** `package.json` pins them all to 0.15.3, with `overrides` for the ones that are only pulled in indirectly. If two versions of `@devvit/server` are installed, Redis and Reddit calls fail at runtime with "No context found", even though everything builds and passes locally. Check with `npm ls @devvit/server`.

```sh
npm run deploy    # type-check + lint + tests + devvit upload  (hackathon: upload only, don't publish)
```

## Tests

```sh
npm run test:unit
```

`src/shared/engine.test.ts` runs the real rules on the in-memory store: a year of islands all generate at the right size with a ring of sea, 28 things (one kind in several colours, six left off the chart) and three Keeper's caches, and every kind of thing turns up somewhere; a new player is sent no positions, no uncovered ground, no paint and nothing the chart leaves out, and uncovering a thing shows it to that player alone; every island in the bank has an easy, a tricky and a hard riddle on free land, none over 100 letters; digs uncover, and a hole only gives a number near the Keeper's easy cache; first and later finds score correctly; an island's own three digs, the day's spare digs for going back (one count for all islands), holes from before digs belonged to islands, the board for today counting only the day's island, and the streak; hiding; a player's cache turning up only for someone digging for it; its ten finders and its being dug up for good; one find of a player's cache scoring each day and a finder earning a hider one royalty a week; the two boards; the limit on caches per island; deleting a player; a moderator taking a player off the boards and putting them back; every island being one of the bank's, taken in turn; which title is worn and what the next goal is; a title's tier, and its flair saying so; titles being announced once and chosen by the player; a star (one a day, only for a riddle solved, a royalty to its writer, once a week to the same hider) and the riddle of the day crowned once, with the riddles board; the feats (a cleared island, Hat Trick, Cold Case, Last Word, Full Logbook); signing a logbook, the hider's shelf never giving away a position, and a moderator removing what a player wrote; what the Keeper's caches hold (three different things an island, every keepsake turning up somewhere, rare ones at the odds for each riddle); a find turning up its keepsake, the same for everybody, counted once and not told to anyone who hasn't found it; the world map marking islands that hold something rare; the riddle check; the world map showing only what a player has charted, and islands never overlapping on it. `src/shared/balance.test.ts` keeps the game hard for a player who doesn't read, and the boards closed to players who bury caches for each other (see Balance). `src/client/sprites.test.ts` checks that every sprite is a rectangle drawn with known colours, and `src/client/curios/curios.test.ts` that every kind of thing has a drawing that fits on a cell.

## Recordings (review without Reddit)

```sh
npm run record          # build the demo and record a whole day: recordings/index.html
node scripts/review.mjs # the same recording as one page with notes: recordings/review.html
node scripts/look.mjs   # quick stills of each scenario and screen size (after npm run demo)
node scripts/sheet.mjs  # every sprite, enlarged: recordings/look/sprites.png
node scripts/look-scenes.mjs # each island's scene with the riddle about it, fog lifted: recordings/scenes
node scripts/look-digs.mjs   # films and stills of how digs are counted (an island's three, a spare dig a day later): recordings/digs
node scripts/fit.mjs    # every screen at phone and desktop sizes; reports cut-off text and overlaps: recordings/fit
node scripts/brand.mjs  # the community's icon and banner (demo/icon.ts and demo/brand.ts): docs/brand
node marketing/render.mjs  # the app catalog's stills: marketing/icon.png (also assets/icon.png, named in devvit.json), featuring.png, tile.png
node marketing/video.mjs   # the app catalog's video, recorded from the demo game: marketing/featuring.mp4 (needs ffmpeg)
node scripts/curios.mjs src/client/curios/shore.ts   # one file of things, enlarged, no browser needed
```

The demo build also has `sprites.html?things` (every thing with its name) and `flair.html` (every title by tier, beside the flair it becomes on Reddit). The recorder films the second, because the upper tiers move.

The demo builds the real client against the real engine running in memory (`demo/mock.ts`). Other players and their caches are made up. Needs Chrome or Edge; the video needs Playwright's ffmpeg (`npx playwright-core install ffmpeg`).
