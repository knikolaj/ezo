# Agent notes

Read README.md first.

- Public repository (decided 2026-12-27): README, commits, issues and comments in English. Never commit data, keys, invite links or friends' names.
- The project is called Ezo. `localStorage` keys (`cozy-town`, `cozy-tbilisi`, `town-scene`) and `town_*` cookies keep their old names, so saved settings survive.
- User-facing text is English only; no lettering on shop signs in the scenes.
- No dependencies on purpose, both server and client. State is pushed over Server-Sent Events; one replica only (presence lives in memory).
- `public/scenes/*.js` are self-contained canvas scenes that share the markup of `public/town.html`. Each has exactly ten friend windows (`seats`); the server's `SEATS` must match.
- The bridge between a scene and the room is `window.ROOM`: `net.js` sets it before the scene loads; the scene fills `ROOM.scene` (`set`, `looks`, `wake`) and calls `ROOM.click(seat, x, y)`. Without `window.ROOM` a scene runs as a demo with made-up friends. `scripts/bridge.py` adds this to a new standalone scene.
- A scene paints its still layers once at load (`bake`), then animates; day/dusk/night only re-tint them. Moving things are drawn every frame, so keep per-frame work small.
- `alpine.js` has a camera: `cam(p)` moves drawing by the sideways drift and the height for a layer of parallax `p`; use it instead of `translate(-drift*p)`, and `sink(y)` for people on the near pavement. The second street is above y 800 and shows only inside `GAP`; people there carry `up`.
- `alpine.js` on an upright screen (`size()`): the world grows by `TOP` and `BOT` units above and below 0..1080, and `tf(p)` scales far layers up by `DEEP`. Anything that fills the screen must cover `-TOP..H+BOT`. Check both 1920x1080 and 1080x1920 after a change.
- `alpine.js` tunnel: the train is clipped by `beforeArch()` to the inner near edge of the mouth; both come from `TUN`, so move them together. Windows with `live` are redrawn every third frame; small far ones (`s < .7`) stay still on purpose, slow redraws there look like twitching.
- `alpine.js` randomness: every layer starts from its own seed (`SEEDS`); wrap added painted details in `keep(n, fn)`, otherwise everything painted after them changes. Lit windows are drawn over the baked wall, so things in front of the glass (railings, wreaths) must be drawn again in `railOver`.
- Names and tasks come from other people: canvas text or `textContent` only, never HTML.
- Member secrets are HttpOnly cookies; only their SHA-256 is stored. Never send `keys` to clients or log tokens.
- Planned later: Telegram group chat inside the page as a real client (NJ's choice, not a bot mirror). It will need a CSP change and a separate security review.
- `tbilisi.js` keeps a watercolour and a brush version of every still layer and blends them over an 11-minute cycle, so it needs more memory and frame time than `alpine.js`.
- `tbilisi.js` has two renderers behind one `frame()`: WebGL2 (`GP`, big pictures, sky strokes, snow, glow) and plain 2D when there is no card or the Graphics card switch is off. People, vehicles and friends are 2D calls in both; with the card they go to strips opened by `pen(name, x0, y0, x1, y1)`, so anything drawn outside the rectangle of its strip is cut off. Inside a strip use `slide(p)`, not `translate(-drift*p)`: strips are drawn as if the scene stood still and the card shifts them, otherwise 2D edge rounding on a card makes slow things twitch against the walls. Strips and every picture drawn into them use `willReadFrequently`, so WebGL is never fed from card-backed 2D canvases. Use `img`, `dot`, `glow`, `beam` instead of additive 2D drawing. Check both renderers after a change; `?gpu=force` allows software WebGL for tests without a card.
- Almost all frame time is compositing full-screen pictures, not scene logic: `hidden()` skips rows of a layer that nearer layers always cover.
- The bar (`town.html`, `bar.js`) is shared by all scenes: settings are rows of the `#moods` menu, and a row hides itself while its control is `hidden`. Any button with `aria-controls` opens a menu; `.hold` keeps the bar visible while open.
- `public/sound.js` synthesises all sounds with Web Audio (no audio files); `alpine.js` calls it from `sounds(dt)` after each frame. Loudness lives in `LOUD` and `state()`; after a change render the sounds with an `OfflineAudioContext` and compare levels, so nothing sticks out of the winter background.
