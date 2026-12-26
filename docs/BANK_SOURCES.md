# Bank sources

## How reading works

1. Every morning at 06:00 each bank's public offer pages are fetched, three banks at a time and one page at a time per bank.
2. An adapter picks out the shop, the offer text, the dates and the cards.
3. The parser turns text such as "25% off on Thursdays until 31st December" into fields that can be compared.
4. New offers are added, changed ones updated, and ones the bank removed are hidden.

If a page suddenly shows fewer than 40% of its usual offers, its layout has probably changed. Nothing is removed, and **Bank sources** shows "Check the layout". If a site refuses the visit, the last good offers stay until they expire.

HNB and Nations Trust keep some limits on a separate page for each offer. Those are read when an offer is opened, compared, or about to be shown among the best offers for today.

## Being a good visitor

The reader identifies itself, waits between pages, and does not get around blocks or challenges. If you run this in public, set `SCRAPER_USER_AGENT` to include a contact address, and check each bank's terms of use. Asking a bank for a feed or for permission is better still.

## Adding a bank

1. Add it to `BANKS` and `SOURCES` in [banks.js](../price-monitor-BE/src/offers/banks.js).
2. Add an adapter in [adapters.js](../price-monitor-BE/src/offers/adapters.js). It returns a list of items with `key`, `merchant`, `title`, `validityText`, `cardText`, `url` and, where the page has them, `description`, `image`, `categoryHint` and `location`.
3. Save a trimmed copy of the page in `test/fixtures` and add a test in `test/adapters.test.js`.
4. Try it: `npm run scrape -- bank-id`.

`key` must stay the same from day to day, because saved offers and reminders point to it.

## Fixing a misread offer

Add the bank's exact wording to `test/parse.test.js` with the result you expect, then change [parse.js](../price-monitor-BE/src/offers/parse.js) until every test passes. The next refresh corrects the stored offers.

## Banks that cannot be read

An admin can add their offers under **Bank sources > Add offer**. People can also add a page of their own under **Settings > Extra offer pages**. Results from those pages are a best guess, and only that person sees them.
