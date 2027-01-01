# Hosting Ezo for your friends

Friends can only join a town that is on the internet. Ezo is one Node.js process without dependencies; everything it remembers is one file, `town.json`.

## On Railway, step by step

[Railway](https://railway.com) builds Ezo from the `Dockerfile` in this repository. A town for a few friends uses very little: ours came to about $0.35 of resources a month. Check the [current plans](https://docs.railway.com/reference/pricing/plans) for the minimum payment.

1. **Fork** this repository on GitHub.
2. On Railway: **New Project → GitHub repo**, choose your fork.
3. Open the service, then **Variables → New Variable**: `ADMIN_KEY`, a long password of your own. Only people who know it can create courtyards.
4. **Add a volume**: right-click the project canvas, create a volume, connect it to the service and set the mount path to `/data`. Without it the town is forgotten at every update.
5. **Deploy** the changes, then **Settings → Networking → Generate Domain**.
6. Open the address, name your courtyard, enter the admin key and press **Keep it myself**. Making it for other people? Send the Keeper link to one of them instead.
7. Press the share icon in the bar: the invite link is copied. Send it to your friends.

Keep a single replica: who is here right now lives in the memory of one process.

## On any other server

You need Node.js 22 or newer, or anything that builds a `Dockerfile`, and HTTPS in front.

```sh
git clone https://github.com/knikolaj/ezo.git && cd ezo
cp .env.example .env      # then set ADMIN_KEY and TRUST_PROXY=1
node --env-file=.env server.js
```

Ezo listens on `127.0.0.1:4180`, so a web server on the same machine passes visitors on. With [Caddy](https://caddyserver.com), which also takes care of the certificate:

```
town.example.com {
  reverse_proxy 127.0.0.1:4180 {
    header_up X-Real-IP {remote_host}
  }
}
```

Set `TRUST_PROXY=1` only behind such a proxy: Ezo then believes the address and protocol it is told.

## Settings

| Variable | Meaning | Default |
|---|---|---|
| `ADMIN_KEY` | Password for creating courtyards, `/admin` and `/stats`. Without it a public server creates none. Its old name `HOST_KEY` still works | none |
| `DATA_DIR` | Folder of `town.json` | `./data`, in the Dockerfile `/data` |
| `HOST` | Address to listen on | `127.0.0.1`, on Railway `0.0.0.0` |
| `PORT` | Port | `4180` |
| `TRUST_PROXY` | `1` behind your own proxy | off, on Railway on |
| `DEMO` | `1` opens `/demo`, a town where anybody can try a window for ten minutes | off |
| `STATS` | `1` counts people by the day and the hour, see below | off |
| `TZ` | Time zone of those days and hours, for example `Europe/Berlin` | the server's, usually UTC |

Health check: `/healthz`.

## Courtyards

| | Known by | Can |
|---|---|---|
| **Admin** | `ADMIN_KEY` | create courtyards, give one a new Keeper |
| **Keeper**, one for a courtyard | the browser | rename it, replace the invite link, remove people, hand it over |
| **Resident** | the browser | have a window with a name and a status |
| **Guest** | the invite link | look around and take a free window |

`/admin` lists the courtyards of your server. If a Keeper lost their browser, make a **New Keeper link** there and send it to them: it works once, for 7 days, and the old Keeper stays until it is used. Lost the admin key itself? Set another one and restart; nothing else changes.

You run the disk, so you could read the names and tasks in `town.json`. Tell people for whom you make a courtyard.

## Visits

With `STATS=1` the server counts how many different people were in each town, by the day and by the hour, and shows the numbers at `/stats` to whoever has the admin key.

It sets no cookies and tells nobody outside. An address with the name of the browser becomes a fingerprint with a secret of the day; at midnight the secret and the fingerprints are deleted and only the numbers stay, for 400 days, in `visits.json` next to `town.json`. Somebody who changes the network or the browser counts again. If you turn it on for people you do not know, mention it where you tell them about your server.

To keep the numbers in your notes (Obsidian or any folder of Markdown), run `scripts/activity.js` once a day with `EZO_URL`, `ADMIN_KEY` and `ACTIVITY_OUT` (the folder). It makes a page with charts by week, day and hour, and a CSV file that outlives the 400 days. The text of the page is yours to change: later runs touch only its dates.

## Updating and backup

- **Update:** sync your fork on GitHub (Railway deploys it again), or `git pull` and restart. Windows and links stay.
- **Backup:** copy `town.json`. It holds names, tasks and invite links, so keep it private.
