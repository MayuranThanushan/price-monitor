# One image: the API, the scheduled jobs and the website.
FROM node:22-slim AS web
WORKDIR /web
COPY price-monitor-FE/package*.json ./
RUN npm ci --no-audit --no-fund
COPY price-monitor-FE/ ./
# Empty address: the website calls the API on its own host.
ENV VITE_API_BASE_URL=""
RUN npm run build

FROM node:22-slim
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY price-monitor-BE/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY price-monitor-BE/src ./src
COPY price-monitor-BE/scripts ./scripts
COPY --from=web /web/dist ./public
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
