# Price Monitor

Finds the best bank card offer for the cards you carry in Sri Lanka, tells you the best day to use it, and reminds you. It also tracks product prices on shop pages.

MongoDB, Express, React and Node.js.

## What it does

**Card offers**

- Reads offers from 8 banks every morning (list below).
- **Which card?** Name a shop and a bill, from any screen (press `/` on a computer). You get one card, what it saves today, and a better day if you can wait.
- **Two weeks ahead:** the best of your cards at that shop for each of the next 14 days.
- **My shops:** follow up to 12 places and see your best card at each one every day.
- **Plan:** a calendar of offers that only run on certain days, and your reminders.
- **Reminders** by phone notification (free, nothing to set up), email, SMS or WhatsApp, on the day or up to a week before. Any offer can also be added to a phone calendar.
- **News:** a phone notification when a bank adds an offer at a shop you follow, and an email summary, daily or on Mondays.
- **Wallet:** your cards, and a log of what they saved you with a monthly chart and CSV download.
- **Works as an app:** install it on a phone or computer. The last answers stay on the device for shops with no signal.
- **Front page to try first:** visitors pick their banks and a shop and get a real answer before signing up.
- Light and dark colours, search, filters, saved offers and sharing.

**Shop prices**

- Watch a shop page by keyword and target price, with price history and drop alerts.

**Admins**

- Status of every bank, refresh on demand, add offers by hand, manage users, API list.

Card numbers are never asked for or stored: only the bank, type, logo and level.

## Banks

| Read automatically | Not automatic, and why |
| --- | --- |
| Commercial Bank | Sampath: needs a browser challenge, and its feed returns nothing |
| Hatton National Bank | DFCC: offers are drawn in the browser |
| Bank of Ceylon | Pan Asia, Union, Cargills: the sites refuse automated visitors |
| People's Bank | NSB: no card offer page found |
| Nations Trust Bank and American Express | |
| NDB, Seylan, Amana | |

People can still add cards from the banks on the right. An admin can publish their offers by hand in **Bank sources**, and they are compared like any other.

Offers are read from free text, so a detail can be wrong. The app links each offer to the bank's page and asks people to check the terms before they pay.

## Use it on your own computer

You need [Node.js 22](https://nodejs.org) or later, and [MongoDB](https://www.mongodb.com/try/download/community) running on the computer or a free MongoDB Atlas address.

```bash
npm run setup    # once, and again after an update
npm start        # then open http://localhost:4000
```

Setup installs everything, builds the website and makes the two settings files with their own private keys: `price-monitor-BE/.env` for `npm start`, and `.env` for Docker. Files that are already there are left as they are. The first start reads the banks, which takes about five minutes. If the computer was off at 6 in the morning, offers are read the next time you start.

Create your account in the browser, then make yourself an admin to see the bank status pages:

```bash
npm run make-admin -- you@example.com
```

Phone notifications work on the computer itself at `localhost`. To use the app and its notifications on your phone, it needs a secure (https) address: see [Hosting](docs/DEPLOYMENT.md).

## Work on the code

```bash
# API, on http://localhost:4000
cd price-monitor-BE
npm ci
cp .env.example .env        # for links to the dev website, set APP_URL=http://localhost:5173
npm run set-jwt-secret      # writes JWT_SECRET to .env
npm run create-admin -- you@example.com "a long password" "Your name"
npm run dev

# Website, on http://localhost:5173 (second terminal)
cd price-monitor-FE
npm ci
cp .env.example .env
npm run dev
```

With Docker, both parts and MongoDB run from one command:

```bash
npm run setup               # makes .env (or copy .env.example and set JWT_SECRET)
docker compose up -d --build   # http://localhost:4000
```

## Coming from version 1

Back up first, then run the migration. It deletes nothing and can be run twice.

```bash
mongodump --uri "$MONGODB_URI"
cd price-monitor-BE && npm run migrate
```

People need to add their cards again, because version 1 stored them as free text.

## Documentation

- [Hosting](docs/DEPLOYMENT.md): Docker, Render, Railway, or Vercel with a separate API
- [Reminders](docs/NOTIFICATIONS.md): phone notifications, email, SMS and WhatsApp
- [Bank sources](docs/BANK_SOURCES.md): how reading works, and how to add a bank
- [Architecture](docs/ARCHITECTURE.md)
- [API](price-monitor-BE/README.md) and [website](price-monitor-FE/README.md)
- [Behance package](docs/behance/README.md)
