# Price Monitor API

Node.js 22, Express and MongoDB. See the [main README](../README.md) for what the project does and how to run it.

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Start, and restart on changes |
| `npm start` | Start |
| `npm test` | Run the tests |
| `npm run scrape` | Read every bank now. Add ids to read some: `npm run scrape -- boc hnb` |
| `npm run create-admin -- email password [name]` | Create an admin, or make an existing user one |
| `npm run migrate` | Move version 1 data to the version 2 layout |
| `npm run set-jwt-secret` | Write a new `JWT_SECRET` to `.env`. This signs everyone out. |
| `npm run postman` | Rebuild the Postman collection |

Tests need a MongoDB server and create their own temporary database on it:

```bash
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test
```

Without `TEST_MONGODB_URI`, a private MongoDB is downloaded for the run.

## Settings

All of them are listed with comments in [.env.example](.env.example).

## Addresses

The full list is in the app under **API** (admins), in [endpoints.js](src/data/endpoints.js), and as a [Postman collection](postman/price-monitor.postman_collection.json). A test fails if a route is missing from the list.

Sign in with `POST /api/auth/login`, then send `Authorization: Bearer <token>`. Answers look like `{ "ok": true, "data": ... }` or `{ "ok": false, "error": "..." }`.

`POST /api/admin/users/reset`, which deletes every user, is refused unless `ALLOW_USER_RESET=true`.
