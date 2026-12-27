# Ezo

![Alpine town](docs/alpine.jpg)

A living watercolour town for a second screen or projector. *Ezo* (ეზო) is Georgian for a shared courtyard, where neighbours see each other's windows. Friends join by an invite link; each gets a window in the town, and the light, the figure and the name tag show who is working, on a tea break, away or offline.

There are two towns to choose from in the bar: a snowy Alpine town, and Old Tbilisi, whose picture slowly drifts from watercolour to late Van Gogh brushwork and back. Everyone picks their own view; the windows are shared. Old Tbilisi is drawn by the graphics card when the browser has one (the GPU button switches this off); the frame rate is shown at the end of the bar.

In the Alpine town the camera slowly rises to the rooftops and back. Hold the arrow keys to look around yourself: up and down move the camera, left and right follow the street when it does not fit the screen. **C** switches between street and rooftops, and the bar has fixed views and the automatic one. On an upright (portrait) screen the camera steps back, so more of the town, the mountains and the sky fit in; dragging sideways works too.

![Old Tbilisi](docs/tbilisi.jpg)

## Requirements

Node.js 22 or newer. No packages to install.

## Run

```sh
npm start          # http://127.0.0.1:4180
```

Open the page, create a town, then send friends the link from **Copy invite link**. On this address only your own computer can reach it; friends need a public deployment.

Settings are environment variables, listed in `.env.example`. To load them from a file: `node --env-file=.env server.js`. Data is one file, `data/town.json`.

## How it works for friends

- A window lights up while the page is open and goes dark about 20 seconds after it closes.
- Status (Working, Tea break, Away) is one click in the bar at the bottom; click your own window to change name, task or look.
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
