# Price Monitor

Finds the best bank card offer for the cards you carry in Sri Lanka, tells you the best day to use it, and reminds you. It also tracks product prices on shop pages.

MongoDB, Express, React and Node.js.

## What it does

**Card offers**

- Reads offers from 8 banks every morning (list below).
- **Best card:** pick a shop and a bill amount. Every card you carry is ranked by what it saves, after minimum bills and caps, with the best day for each.
- **Calendar:** offers that only run on certain days, and the last day of offers.
- **Reminders** by email, SMS or WhatsApp, on the day or up to a week before. Any offer can also be added to a phone calendar.
- **Email summary** of new offers for your cards, daily or on Mondays.
- **Savings log** with a monthly chart.
- Search, filters, saved offers and sharing.

**Shop prices**

- Track a shop page by keyword and target price, with price history and drop alerts.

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

## Run it

You need Node.js 22 or later, and MongoDB.

```bash
# API, on http://localhost:4000
cd price-monitor-BE
npm ci
cp .env.example .env        # set MONGODB_URI
npm run set-jwt-secret      # writes JWT_SECRET to .env
npm run create-admin -- you@example.com "a long password" "Your name"
npm run dev

# Website, on http://localhost:5173 (second terminal)
cd price-monitor-FE
npm ci
cp .env.example .env
npm run dev
```

An empty database is filled on first start. That takes about five minutes.

With Docker, both parts and MongoDB run from one command:

```bash
cp .env.example .env        # set JWT_SECRET to 32 characters or more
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
- [Reminders](docs/NOTIFICATIONS.md): setting up email, SMS and WhatsApp
- [Bank sources](docs/BANK_SOURCES.md): how reading works, and how to add a bank
- [Architecture](docs/ARCHITECTURE.md)
- [API](price-monitor-BE/README.md) and [website](price-monitor-FE/README.md)
- [Behance package](docs/behance/README.md)
