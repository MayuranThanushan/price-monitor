// npm run setup : gets this computer ready to run Price Monitor. Safe to run again after an update.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import net from 'node:net'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), api = join(root, 'price-monitor-BE'), web = join(root, 'price-monitor-FE'), env = join(api, '.env')
const stop = m => { console.error(`\n${m}`); process.exit(1) }
const run = (what, cwd, command, extra = {}) => {
  console.log(`\n${what}...`)
  if (spawnSync(command, { cwd, shell: true, stdio: 'inherit', env: { ...process.env, ...extra } }).status !== 0) stop(`${what} failed. The message above says why.`)
}

if (Number(process.versions.node.split('.')[0]) < 22) stop(`Node 22 or newer is needed. This is ${process.version}. Get it from https://nodejs.org`)

run('Installing the server', api, 'npm install --no-fund --no-audit')
run('Installing the website', web, 'npm install --no-fund --no-audit')

if (existsSync(env)) console.log('\nKeeping your settings in price-monitor-BE/.env')
else {
  copyFileSync(join(api, '.env.example'), env)
  writeFileSync(env, readFileSync(env, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`).replace(/^APP_URL=.*$/m, 'APP_URL=http://localhost:4000'))
  console.log('\nMade price-monitor-BE/.env with a private key of its own')
}

run('Building the website', web, 'npx vite build --outDir ../price-monitor-BE/public --emptyOutDir', { VITE_API_BASE_URL: '' })

const read = k => (readFileSync(env, 'utf8').match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] || '').trim()
const uri = read('MONGODB_URI'), port = read('PORT') || 4000, local = /^mongodb:\/\/(127\.0\.0\.1|localhost)(?::(\d+))?\//.exec(uri)
const reachable = !local || await new Promise(done => { const s = net.connect({ host: '127.0.0.1', port: +(local[2] || 27017), timeout: 3000 }); s.on('connect', () => { s.destroy(); done(true) }); for (const e of ['error', 'timeout']) s.on(e, () => { s.destroy(); done(false) }) })
if (!reachable) console.log('\nMongoDB is not running on this computer yet. Install it from https://www.mongodb.com/try/download/community\nor put a MongoDB Atlas address in price-monitor-BE/.env as MONGODB_URI.')
console.log(`\nReady. Run "npm start", then open http://localhost:${port}`)
