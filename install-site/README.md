# Eren install site + Telegram install bot

Two processes, zero dependencies, no build step. Neither one imports the WhatsApp
bot, opens its socket, or waits on it, so both keep working while the bot is down.

    node install-site/server.js     # the site
    node telegram/index.js   # the Telegram bot

## Port

`PORT`, else `INSTALL_PORT`, else `SITE_PORT`, else an `installPort` key in the
settings file, else the first free port from 3500 up. Binds `0.0.0.0`, and if the
chosen port is busy it tries the next one, up to 20 times. No host and no port is
baked into the code.

On boot it prints the address it actually bound (`listening on 0.0.0.0:<port>
(port from PORT)`), the detected public IP with that port, and, when the host
provides one, the public URL from `PUBLIC_URL` / `RENDER_EXTERNAL_URL` /
`RAILWAY_PUBLIC_DOMAIN` / `VERCEL_URL` / `SITE_URL` / `BASE_URL` /
`FLY_APP_NAME` / `HEROKU_APP_NAME` as the address to open.

## Where the name comes from

`settings.js` reads the bot's settings file on every request (`Johan_Settings.js`,
`global.botname`, with `settings.js`/`config.js`/`eren-*` as fallbacks) and never
caches it in the page. A missing file or key falls back to the project name.

If the name contains styled Unicode letters that browsers cannot draw, the page
shows the project's plain name instead; the exact string is still used by the bot.

## Files

    server.js      HTTP server, routes, rate limits, pairing spawn
    pair.js        standalone pairing for one number (its own Baileys socket)
    settings.js    settings reader: name, token, commands, process state
    data/install.json    install steps shown on the page
    data/commands.json   command sections, generated from plugins/ق1.js through plugins/ق13.js
    data/telegram.json   channel to gate on, public site URL, bot identity

## Telegram

Token comes from `TELEGRAM_TOKEN`, else `data/telegram.json`, else the settings
file. The channel in `data/telegram.json` is a hard gate: every update calls
getChatMember, cached three minutes, with a join button. The bot must be an admin
in that channel or the check cannot run.

One token, one poller: if another process polls the same token, Telegram answers
409 and this bot backs off. Give it its own bot from @BotFather.

## Pairing

`pair.js` creates `<bot>/jadibts/<number>`, asks WhatsApp for a pairing code, prints
`PAIR_RESULT {...}` for the parent, and keeps the socket open until the session is
registered. The bot's own sub-bot sweep picks the session up afterwards.
