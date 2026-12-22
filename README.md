# Profile Card for Discord: free, open-source bio link page

**Open Profile Card** is a free, self-hosted profile card for your Discord profile, your link in bio or your own domain,
with a full no-code dashboard to customize it: animated 3D frames, effects, music with synced lyrics and 24 templates.
An open-source alternative to hosted bio link pages, with no ads, no tracking and no subscription.
No framework, no build step. It runs on Cloudflare's free plan, or locally with Node.js.

[![Licence: GPL-3.0](https://img.shields.io/github/license/adrien654/profile-card-discord)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/adrien654/profile-card-discord)](https://github.com/adrien654/profile-card-discord/releases/latest)
[![Stars](https://img.shields.io/github/stars/adrien654/profile-card-discord?style=social)](https://github.com/adrien654/profile-card-discord/stargazers)

*[Version française](README.fr.md)*

![Discord profile card dashboard with live preview](docs/dashboard.jpg)

| | | |
|---|---|---|
| ![Purple Discord profile card with a starry animated frame](docs/card-1.jpg) | ![Pink profile card with sakura frames](docs/card-2.jpg) | ![Terminal-style bio link card](docs/card-3.jpg) |

## Create your Discord profile card (no coding, about 10 minutes)

You need two free accounts: [GitHub](https://github.com/signup) and [Cloudflare](https://dash.cloudflare.com/sign-up). Nothing to install.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/adrien654/profile-card-discord)

1. Click the button above and sign in to Cloudflare.

   <img src="docs/install-1.jpg" width="560" alt="The Deploy to Cloudflare button in this page">

2. Connect your GitHub account when asked. Cloudflare puts a copy of this project in it.
3. Give your site a short name: it becomes part of its address.
4. In `OWNER_PASSWORD`, choose a password of **10 characters or more** and keep it somewhere safe. Leave the rest as suggested.
5. Start the deployment and wait for it to finish, then open the address ending in `.workers.dev`.
6. Type the password you chose. There is no default one.

   <img src="docs/install-2.jpg" width="560" alt="Sign-in page asking for the password">

7. Customize your card: choices are on the left, the live preview on the right. Everything is saved as you go.

   <img src="docs/install-3.jpg" width="560" alt="Dashboard, Identity page, with the live preview">

8. Click **Open the card**: it is online.

   <img src="docs/install-4.jpg" width="560" alt="The finished card">

Your card is at your site's address, ready to share. To edit it later, add `/admin` at the end of that address.

**If something goes wrong**

| Problem | What to do |
|---|---|
| "Access not set up" | The password is missing or shorter than 10 characters. Set it as explained below. |
| Forgotten password, or password to change | In Cloudflare, open your Worker, then its settings, find the `OWNER_PASSWORD` secret under variables and secrets, and give it a new value. |
| The page says it cannot be found | Wait a few minutes: a new address is not always ready at once. |
| I want my own domain name | Add the domain to Cloudflare, then add it as a custom domain in your Worker's settings. |

Pictures can be 5 MB, sounds 12 MB and videos 20 MB, with 60 MB in total. Large photos are reduced automatically.

## Try it on your computer first

1. Install [Node.js](https://nodejs.org) (22.13 or later).
2. Download the zip of the [latest release](https://github.com/adrien654/profile-card-discord/releases/latest) and extract it.
3. Windows: double-click `start-windows.cmd`. Mac or Linux: run `sh start-mac-linux.sh`.
4. Choose a password. Your browser opens the dashboard.

A card started this way is only visible on your computer. To share it, put it online with the button above.

## Frames

46 picture frames and 22 card frames, modelled in 3D and animated, each with its own light and particles. They stop on slow devices and for visitors who ask for less motion.

![The 46 animated profile picture frames](docs/frames.jpg)

![The 22 animated card frames](docs/card-frames.jpg)

## The dashboard

| Templates | Card style |
|---|---|
| ![Templates page](docs/crm-templates.jpg) | ![Card style page](docs/crm-style.jpg) |
| **Effects** | **Background and particles** |
| ![Effects page](docs/crm-effects.jpg) | ![Background page](docs/crm-background.jpg) |

## What you can change

- **Identity**: picture, name, bio, badges, pronouns, location, local time, Discord-style status
- **Frames**: 46 animated 3D picture frames, 22 card frames, 11 picture shapes, or your own frame image
- **Card**: size, corners, spacing, fonts (25), colours, border, shadow, banner, liquid glass and other materials
- **Animations**: entrance, movement, name and bio effects, welcome screen, browser tab
- **Effects**: moving border, reflections, ambience, particles (including any emoji), click and cursor effects
- **Background**: gradients, image, video, patterns
- **Music**: your own tracks with synced lyrics, or a Spotify playlist with covers
- **Long page**: about, gallery, skills, projects, FAQ, contact, polls, quizzes
- **Tools**: 24 templates, automatic backups, undo/redo, live preview, search, custom CSS, JSON export and import

Visitors who ask for less motion get a still card, and slow devices automatically get a lighter one.

## Languages

The dashboard is available in 15 languages: English, Français, Español, Deutsch, Italiano, Português, Nederlands,
Polski, Türkçe, Русский, العربية, हिन्दी, 简体中文, 日本語, 한국어. The fixed texts of the card follow the visitor's language, or the one you choose.

The translations have not all been checked by native speakers: corrections are welcome (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## For developers

### Run it on your computer

You need [Node.js](https://nodejs.org) 22.13 or later.

```sh
cp .dev.vars.example .dev.vars
npm run dev
```

Write a password of 10 characters or more in `.dev.vars` first, then open <http://localhost:8787/admin>. Data stays in `.dev-data/`.

### Put it online from a terminal

```sh
npm run setup
```

The script signs you in to Cloudflare, creates the database, asks for a domain (optional) and a password, then publishes the
site. It can be run again safely. Later updates: `npm run deploy`.

It writes your database ID and domain in `wrangler.toml`. If you publish your own copy of this repository, leave that file out
of your commits.

### Optional: bigger files with R2

By default, files are kept in the database. With Cloudflare R2, sounds can be 15 MB and videos 30 MB. R2 is free up to 10 GB, but
Cloudflare asks for a payment method on file. Turn it on in the Cloudflare dashboard, uncomment the `r2_buckets` block in
`wrangler.toml` and deploy. Files sent before stay available.

### Optional: forgotten password by e-mail

Turn on Email Routing for your domain in Cloudflare, uncomment the `send_email` and `MAIL_FROM` lines in `wrangler.toml`,
then run `npx wrangler secret put CONFIRM_EMAILS` with your verified address, and deploy.

### Optional: Spotify

Paste a playlist, album or track link in **Music**. The list with covers works without a key: titles come from the preview
tags of Spotify's public pages, 30 tracks at most. With an app from the
[Spotify dashboard](https://developer.spotify.com/dashboard), add its keys to read up to 50 tracks through the official API,
when Spotify allows it:

```sh
npx wrangler secret put SPOTIFY_CLIENT_ID
npx wrangler secret put SPOTIFY_CLIENT_SECRET
```

If neither works, the card shows Spotify's official player.

## How it is built

| Path | Role |
|---|---|
| `src/worker.js` | Server: sign-in, saving, uploads, views, polls, Spotify |
| `public/js/schema.js` | Every option, its default value and its validation, shared by server and browser |
| `public/js/render.js` | Draws the card |
| `public/frames/` | The frames: looping WebP images, plus a still version of each |
| `tools/frames/` | The 3D scenes and the script that renders them (`node tools/frames/build.mjs`, needs Edge or Chrome) |
| `public/js/effects.js`, `extras.js`, `particles.js`, `frames.js`, `aura.js`, `liquid.js` | Animations, effects and frames |
| `public/js/dashboard.js` | The dashboard |
| `public/js/i18n.js`, `public/i18n/` | Translations |
| `dev/server.mjs` | Local server without dependencies |
| `migrations/` | Database tables |

## Privacy and security

- One owner, one password. Passwords changed from the dashboard are stored as a PBKDF2 hash.
- Views are counted with a salted hash that is deleted after two days. No cookies for visitors.
- A strict Content Security Policy limits what the page can load. Fonts come from Google Fonts, and covers from Spotify.

To report a vulnerability, use the repository's private **Security › Report a vulnerability** form rather than a public issue.

## Licence

[GPL-3.0](LICENSE). Not affiliated with Discord, Spotify or Cloudflare.
