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

## Layout

| Folder | Holds |
| --- | --- |
| `src/pages` | One folder per screen |
| `src/components/ui` | Buttons, dialogs, fields, and loading, empty and error states |
| `src/components/offers` | Offer card, offer panel and shop search |
| `src/api` | Every API call, with types |
| `src/hooks/useData.ts` | Shared queries, and `useAction` for saving with messages |
| `src/context` | Sign-in state and messages |

## Style

Black `#0E0E0E`, green `#16A34A`, white panels on `#F9FAFB`, Montserrat. Use `#15803D` (`brandGreen-text`) for green text and for buttons, because white on the brighter green is too faint to read easily. Shared classes `.panel`, `.field` and `.chip` are in `src/index.css`.
