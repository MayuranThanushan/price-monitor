# Architecture

```
bank sites ─> offers/adapters ─> offers/parse ─> MongoDB ─> offers/engine ─> API ─> website
                                                    │
                          jobs/scheduler ─> notify/jobs ─> phone, email, SMS, WhatsApp
```

## API (`price-monitor-BE/src`)

| Folder | Role |
| --- | --- |
| `offers/` | Bank list, fetching, one adapter per site, text parsing, and the engine that ranks cards |
| `notify/` | Delivery channels, phone notifications, reminders, news from followed shops, and the email summary |
| `jobs/` | Schedules, shared with the `/api/cron` addresses |
| `services/`, `scrapers/` | Shop price tracking and email templates |
| `controllers/`, `routes/`, `models/` | The usual Express and Mongoose parts |

## How a card is chosen

1. **Match:** the offer's bank, credit or debit, logo and level must fit the card. If the card's level is unknown, the result says "Check your card level".
2. **Best day:** the next day that satisfies the dates, weekdays and days of the month.
3. **Saving:** the percentage or amount for the bill, limited by the minimum bill, the largest bill and the largest discount.
4. **Rank:** highest saving first, then the nearest day. Without a bill amount, the size of the discount is used.

Dates are plain `YYYY-MM-DD` text in Sri Lanka time, so a server in another time zone cannot shift an offer by a day.

The two-week view runs steps 1 to 4 once for each of the next 14 days.

## Without a connection

The website is an installable app. Its service worker (`price-monitor-FE/public/sw.js`) keeps every page file, and the last answer to each request for cards, offers, reminders, savings and shops. It asks the server first and uses the kept copy only when the server cannot be reached, with a notice on screen. Signing out deletes the kept answers and removes the device from notifications.

## Choices worth knowing

- **Visitors leave no trace.** Cards tried on the front page are compared and not stored. The browser tab remembers them so they can be added after sign-up.
- **Notifications only go to known push services** (Google, Mozilla, Microsoft, Apple), so a made-up address cannot make the server call somewhere else.
- **No card numbers.** There is no field for one.
- **Private data stays private.** Every query for cards, reminders, savings, trackers and added pages includes the signed-in person.
- **Changing a password signs out every other session.** Reset links work once and expire.
- **Reminders are claimed in the database before sending**, so two servers cannot send the same one.
