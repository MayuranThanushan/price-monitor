# Choosing the API address

The website uses the first of these that is set, and adds `/api` itself:

1. **This browser only:** the `pm_api_host` entry in local storage. Useful for testing.

   ```js
   localStorage.setItem('pm_api_host', 'http://localhost:4000'); location.reload()
   localStorage.removeItem('pm_api_host'); location.reload()
   ```

2. **The build:** `VITE_API_BASE_URL`. `npm run dev` reads it from `.env`, and `npm run build` from `.env.production`. On Vercel, set it in the project settings and redeploy.
3. **Neither:** the address the website itself is on. This is right for the single container.

When the website and API are on different addresses, add the website's address to `CORS_ORIGIN` on the API.
