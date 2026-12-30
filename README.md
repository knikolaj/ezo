# Ezo

**Your friends' windows light up while they work.** A painted town for your second screen or projector: no calls, no avatars to steer.

### [Open the live demo →](https://knikolaj.github.io/ezo/)

[![Friends come one by one and their windows light up, a train crosses the viaduct, a tram leaves its stop](docs/town.webp)](https://knikolaj.github.io/ezo/)

*Ezo* (ეზო) is Georgian for a shared courtyard, where neighbours see each other's windows. Send friends a link, each takes a window, and the town shows who is working, on a tea break or away. You feel the company without having to talk.

## What you get

- **Work side by side, quietly.** Open the page and your light goes on for everyone. Close it and the window goes dark. Up to fifteen friends in one town.
- **A focus timer that friends can see.** Click a lit window to see what your friend is working on and how much of the session is left. **Focus together** starts yours to end at the same moment.
- **Three towns that live by themselves.** An Alpine town, Old Tbilisi and a winter castle above a lake. Everyone picks their own view, the windows are shared. Trams, trains, coaches, bakers and cats go about their day; once in a while there is a fox, a falling star or sky lanterns over the water.
- **Places to listen from.** Sit in the café, by the fire, in a wine cellar or in a church. The recordings are real, and every sound has its own slider. The castle has a winter radio: an hour of quiet music.
- **Made for a screen across the room.** Wide or upright, day to deep night, or following your local time. Phones work too.
- **Nothing to install, nothing to win.** Friends need only a browser and a name: no accounts, points or levels.

## A walk around

| | |
|---|---|
| ![The invite page over the town](docs/join.jpg)<br>The free windows glow: click one, and it is yours | ![A friend's card with the time left](docs/friend.jpg)<br>Sonya is sketching, with 18 minutes to go |
| ![The Alpine town from the rooftops](docs/alpine.jpg)<br>The camera slowly rises to the rooftops and back | ![Old Tbilisi in thick swirling brushwork](docs/tbilisi.jpg)<br>[Old Tbilisi](https://knikolaj.github.io/ezo/?town=tbilisi) drifts from watercolour to late Van Gogh |
| ![The winter castle and its village](docs/castle.jpg)<br>[The winter castle](https://knikolaj.github.io/ezo/?town=castle): friends live round the market place | ![The castle above the lake](docs/lake.jpg)<br>Now and then the camera wanders over the roofs to the lake |
| ![Northern lights over the sleeping town](docs/aurora.jpg)<br>Northern lights, late at night and only if you are lucky | ![The Alpine town by day](docs/day.jpg)<br>By day the light is soft and the hills are clear |

Keys, sounds, cameras, phones and projectors: see the [guide](docs/guide.md).

## Your own town

You need Node.js 22 or newer. There are no packages to install.

```sh
git clone https://github.com/knikolaj/ezo.git && cd ezo
npm start          # http://127.0.0.1:4180
```

Open the page, create a town, then send friends the link copied by the share icon in the bar. On this address only your own computer can reach it; friends need a public server.

**Public server.** The `Dockerfile` runs it as it is. It needs `HOST_KEY` (the password for creating towns), a persistent volume at `/data`, one replica, and `HOST=0.0.0.0` (automatic on Railway). Health check: `/healthz`. All settings are environment variables, listed in `.env.example`; to load them from a file: `node --env-file=.env server.js`. The data is one file, `data/town.json`.

Anyone with the invite link can see names, tasks and statuses. The host, who is the first person to join, can remove people and replace the link.

## How it's made

```mermaid
flowchart LR
  A[Your browser<br>paints the town] -- status, task, timer --> S[One Node.js process<br>no dependencies]
  B[Friends' browsers] -- status, task, timer --> S
  S -- live state --> A
  S -- live state --> B
  S --- D[(town.json)]
```

There are no libraries. In the Alpine town and Old Tbilisi every house, person and snowflake is drawn by code on a canvas; Old Tbilisi uses the graphics card for its brushwork. The winter castle was modelled in Blender and rendered once; the light of the hour, the water, the snow and everybody's steps are made in the browser.

**Light on your machine**

- The first visit loads about 160 KB plus two fonts (the castle: about 10 MB of pictures, kept by the browser); recordings are fetched only when you listen.
- Still things are painted once and only moving ones are drawn again. A hidden tab is not drawn at all.
- A slow computer gets a softer picture instead of a slow one, and **Smoothness** can be set to 30 fps to save power.
- The server sends something only when somebody's state changes, apart from a tiny ping every 25 seconds.

## Development

```sh
npm test             # server tests
npm run standalone   # one-file demo pages without a server, in dist/
npm run site         # the demo site, in dist/site/
```

Found a bug or miss something in the town? [Open an issue](https://github.com/knikolaj/ezo/issues).

## Credits

The recordings of the towns are in the public domain, listed with their authors: [towns](public/sounds/SOURCES.md), [castle](public/sounds/castle/SOURCES.md). The street itself is synthesised in the browser. The music of the winter radio is by Kevin MacLeod, Scott Buckley, Elyvilon, Matthew C. Wright, Rest You Sleeping Giant and RandomMind, under CC BY 4.0 and CC0: [every piece and its licence](public/radio/SOURCES.md). The castle's surfaces and skies: [pictures](public/scenes/castle/SOURCES.md). The code is under the [MIT licence](LICENSE); the music keeps its own.
