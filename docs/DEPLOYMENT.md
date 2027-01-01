# Hosting

The simplest setup is one container that runs the API, the scheduled jobs and the website, plus a MongoDB database.

## Settings you must provide

| Name | Value |
| --- | --- |
| `MONGODB_URI` | Database address. MongoDB Atlas works. |
| `JWT_SECRET` | 32 random characters or more. The server will not start without it. |
| `APP_URL` | The public address, such as `https://cards.example.com`. Reminder links use it. Render and Railway fill this in themselves, unless you use your own domain. |

Everything else is optional and described in [.env.example](../.env.example). For reminders, see [NOTIFICATIONS.md](NOTIFICATIONS.md).

## Your own computer

See [Use it on your own computer](../README.md#use-it-on-your-own-computer): `npm run setup`, then `npm start`.

## Your own server

```bash
npm run setup            # makes .env; or: cp .env.example .env and set JWT_SECRET
                         # set APP_URL in .env to your public address
docker compose up -d --build
docker compose exec app node scripts/create-admin.js you@example.com "a long password" "Your name"
```

Phone notifications and installing the app need HTTPS. Put a reverse proxy with HTTPS in front (Caddy, nginx) and set `TRUST_PROXY=1`, so that rate limits see each visitor's address. Leave it at 0 when there is no proxy.

## Render

Choose **New > Blueprint** and pick this repository. [render.yaml](../render.yaml) sets it up and creates the secrets. Enter `MONGODB_URI` when asked, and your email login if you want email reminders. Atlas must allow connections from the host: under **Network Access**, add its addresses, or `0.0.0.0/0` with a strong database password.

The blueprint uses the free plan. Three things to know:

- **It sleeps after 15 minutes without a visit,** and a sleeping server sends no reminders. At [cron-job.org](https://cron-job.org) (free), add a job that opens `https://your-address/api/health` every 10 minutes. Leave `DISABLE_SCHEDULER` unset: the server then runs its own schedule. Render does not promise that this keeps working.
- **750 free hours a month for the whole workspace.** That covers one server running all month, not two.
- **Gmail cannot be used,** because ports 25, 465 and 587 are blocked. The blueprint is set for [Brevo](https://www.brevo.com) on port 2525: enter its SMTP login and key as `EMAIL_USER` and `EMAIL_PASS`, and your verified sender as `EMAIL_FROM`. Phone notifications need none of this.

For a server that stays awake by itself, change `plan: free` to `plan: starter` in [render.yaml](../render.yaml). That is paid.

## Railway

Create a project from this repository. [railway.json](../railway.json) selects the Dockerfile. Leave the root directory as the top of the repository, add `MONGODB_URI` and `JWT_SECRET`, generate a domain, then redeploy so the server learns its address.

If your existing Railway service has its root directory set to `price-monitor-BE`, either clear that to use the single container, or keep it and host the website separately as below.

## Website on Vercel, API elsewhere

1. Host the API as above.
2. In Vercel, import the repository with the root directory `price-monitor-FE`. Set `VITE_API_BASE_URL` to the API address, without `/api`.
3. On the API, set `CORS_ORIGIN` and `APP_URL` to the Vercel address.

With this split, the installed app opens offline but does not keep answers, because they come from another address. Use the single container if that matters.

`VITE_API_BASE_URL` is fixed when the website is built, so redeploy after changing it.

## Hosts that put the server to sleep

Free plans often stop a server that has no visitors, and then nothing is sent. On Render, the 10-minute visit described above is enough. Where a server cannot be kept awake, set `DISABLE_SCHEDULER=true` and a `CRON_SECRET` of 16 characters or more, then have an outside scheduler such as cron-job.org call:

| When | Request |
| --- | --- |
| Every 5 to 15 minutes | `POST /api/cron/reminders` |
| Daily, 06:00 Sri Lanka time | `POST /api/cron/scrape` |
| Daily, 08:30 Sri Lanka time | `POST /api/cron/digest` |

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-address/api/cron/reminders
```

The server also reads the banks when it starts, if the last run was more than 20 hours ago. Set `SCRAPE_ON_START=false` to stop that.

A full refresh takes about five minutes, and the host must stay awake for it.

## After it is running

- `GET /api/health` answers 200 when the database is connected and 503 when it is not.
- Open **Bank sources** as an admin and check that each bank says "Working".
- Back up the database: `mongodump --uri "$MONGODB_URI"`.
- Reminders can run on more than one server at once without sending twice. Turn the scheduler on for only one of them, or each will read the bank sites.

## Security notes

- `npm audit` lists advisories in packages that `cheerio` depends on, with no fixed cheerio release yet. They concern deeply nested pages and untrusted selectors. The app refuses deeply nested pages before parsing, and all selectors are its own. Update cheerio when a fix is out.
- Addresses that people enter are checked, including after redirects, so they cannot reach your private network.
