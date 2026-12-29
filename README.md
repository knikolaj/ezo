# Ezo

![Alpine town](docs/alpine.jpg)

A living watercolour town for a second screen or projector. *Ezo* (ეზო) is Georgian for a shared courtyard, where neighbours see each other's windows. Friends join by an invite link; each gets a window in the town, and the light, the figure and the name tag show who is working, on a tea break, away or offline.

There are two towns to choose from under **Atmosphere** in the bar: a snowy Alpine town, and Old Tbilisi, whose picture slowly drifts from watercolour to late Van Gogh brushwork and back. Everyone picks their own view; the windows are shared. Old Tbilisi is drawn by the graphics card when the browser has one (the **Graphics card** switch under **Atmosphere** turns this off and shows the frame rate).

In the Alpine town the camera slowly rises to the rooftops and back. The arrow keys always work: up and down move the camera, left and right follow the street when it does not fit the screen. **C** switches between street and rooftops, and **Atmosphere** has fixed views and the automatic one. On an upright (portrait) screen the camera steps back, so more of the town, the mountains and the sky fit in; dragging sideways works too.

Both towns have sound, off at every visit until you turn it on: wind, steps in the snow, traffic, the tram and the train, shop doors, and the church clock on the hour. Use the speaker button and slider, or **M** to mute and **+** / **-** for volume. The mixer button next to the slider sets every kind of sound apart: click a name to mute it, drag its slider to make it louder or quieter (rare sounds play a short sample).

In the Alpine town, click the café (the shop with steam over its sign) to listen from inside: a murmur of voices, cups, the coffee machine now and then, and the street muffled behind the glass. Click the window with the fireplace, just above the café, for a crackling fire. More places to listen from: the stalls by the tree (a Christmas square), the music shop (three gramophone records from 1919 to 1922) and the church on the hill (Bach on a church organ).

In Old Tbilisi, click the sulphur baths behind the square, the wine cellar (Georgian table songs and clinking glasses), the bakery with its hot oven, the balcony where neighbours play old Georgian records on a gramophone, or the church on the cliff (an Orthodox choir).

All these places are real recordings in the public domain, listed in [SOURCES.md](public/sounds/SOURCES.md); the street is synthesised in the browser. **Sounds** under **Atmosphere** switches the same places. The sound goes on when the tab is in the background: the town lives on, only nobody draws it.

![Old Tbilisi](docs/tbilisi.jpg)

## Requirements

Node.js 22 or newer. No packages to install.

## Run

```sh
npm start          # http://127.0.0.1:4180
```

Open the page, create a town, then send friends the link copied by the share icon in the bar. On this address only your own computer can reach it; friends need a public deployment.

Settings are environment variables, listed in `.env.example`. To load them from a file: `node --env-file=.env server.js`. Data is one file, `data/town.json`.

## Phones and wireless projectors

The town also opens on a phone, so it can be mirrored to a projector without a cable: open the link, turn the phone sideways and start screen mirroring. On a phone the picture is painted smaller to fit the browser's memory, and the screen stays on while the page is open. On an iPhone, *Share → Add to Home Screen* opens the town without the browser bars. The icon counts as a separate browser: to see your own window there, use **Use on another device**.

## How it works for friends

- On the invite page the free windows glow: click one to choose it (your figure appears there at once), or let the town pick.
- A window lights up while the page is open and goes dark about 20 seconds after it closes. The window stays yours for two hours after that; then it is free for somebody else. When you come back, the town still knows you: you get the same window, or another free one if it is taken.
- The arrow keys move the view in both towns, and it stays where you leave it.
- Every hour the Alpine church plays a line of a hymn and then strikes, the first stroke exactly on the hour, if the sound is on (Old Tbilisi has just a quiet bell); **Atmosphere → Church clock** leaves only the bell, or nothing.
- The clock button in the bar is a focus timer: 25 minutes unless you change it. While it runs, the time left stays in a small window in the corner: point at it for the buttons, or put it away with the dash and call it back with the clock. At the end it gives two soft strokes, even when the town's sound is off. While it runs, friends who click your window see a blinking light and the time left on your card.
- The people button in the bar frames the windows of everyone who is here and shows their names.
- Status (Working, Tea break, Away) is the first menu in the bar at the bottom; click your own window to change name, task or look.
- **Use on another device** gives a personal one-time link, for example for the computer behind the projector.
- The first person to join is the host: they can remove people and replace the invite link.
- Anyone with the invite link can see names, tasks and statuses.

## Check

```sh
npm test             # server tests
npm run standalone   # one-file demo pages without a server, in dist/
```

## Deploy

The `Dockerfile` runs the server. A public server needs `HOST_KEY` (the password for creating towns), a persistent volume mounted at `/data`, one replica, and `HOST=0.0.0.0` (automatic on Railway). Health check: `/healthz`.

## License

MIT, see [LICENSE](LICENSE).
