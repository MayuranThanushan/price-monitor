# Price Monitor website

React 18, TypeScript, Vite and Tailwind CSS. See the [main README](../README.md) for what the project does and how to run it.

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Start on http://localhost:5173 |
| `npm run typecheck` | Check types |
| `npm run build` | Check types and build to `dist/` |
| `npm run preview` | Serve the build locally |

## Settings

`VITE_API_BASE_URL` is the API address without `/api`. Leave it empty when the API serves the website. Details: [SWITCH_BACKEND.md](docs/SWITCH_BACKEND.md).

## Screens

Five sections: **Today**, **Offers**, **Plan** (calendar, reminders), **Wallet** (cards, savings) and **Prices** (watched pages, price drops). On phones the first four are bottom tabs around the "Which card" button, and Prices is in the account menu. `/` is the public front page, and `/welcome` is the first-time setup.

## Layout

| Folder | Holds |
| --- | --- |
| `src/pages` | One folder per screen |
| `src/components/layout` | The page frame, menu and section tabs |
| `src/components/ui` | Buttons, dialogs, card face, shop logo, fields, and loading, empty and error states |
| `src/components/offers` | The answer panel, two-week strip, question dialog, offer tile, offer panel, shop search and bank picker |
| `src/api` | Every API call, with types |
| `src/hooks/useData.ts` | Shared queries, and `useAction` for saving with messages |
| `src/context` | Sign-in state and messages |
| `src/utils/device.ts` | Install button, phone notifications, and clearing a device at sign-out |
| `public/sw.js` | Offline copies and incoming notifications. The build fills in the file list. |

The offline copy works in the built site only (`npm run build`), not with `npm run dev`. Answers are kept for offline use only when the API and website share one address.

## Style

Black, green and Montserrat, which is bundled so no request goes to Google. Colours are roles set in `src/index.css` for light and dark: `page`, `surface`, `sunk`, `ink`, `muted`, `line`, `accent` (green text), `fill` (green buttons), `soft`, `warn` and `bad`. Use these names, never a fixed colour, so both themes work. `night` (`#0E0E0E`) and `leaf` (`#22C55E`) stay the same in both and are for the black panels.

Shared classes: `.panel`, `.field`, `.chip`, `.link`, `.display` (big headings) and `.rail` (sideways scrolling rows).
