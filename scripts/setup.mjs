// npm run setup : gets this computer ready to run Price Monitor. Safe to run again after an update.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import net from 'node:net'
import { resolveSrv } from 'node:dns/promises'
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

// One file for npm start, one for Docker Compose.
console.log('')
for (const [name, file] of [['price-monitor-BE/.env', env], ['.env (for Docker)', join(root, '.env')]]) {
  if (existsSync(file)) { console.log(`Keeping your settings in ${name}`); continue }
  writeFileSync(file, readFileSync(`${file}.example`, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`))
  console.log(`Made ${name} with a private key of its own`)
}

run('Building the website', web, 'npx vite build --outDir ../price-monitor-BE/public --emptyOutDir', { VITE_API_BASE_URL: '' })

const read = k => (readFileSync(env, 'utf8').match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] || '').trim().replace(/^(["'])(.*)\1$/, '$2')
const uri = read('MONGODB_URI'), port = read('PORT') || 4000
const local = /^mongodb:\/\/(?:[^@/]*@)?(127\.0\.0\.1|localhost)(?::(\d+))?(?:\/|$)/.exec(uri), atlas = /^mongodb\+srv:\/\/(?:[^@/]*@)?([^/?]+)/.exec(uri)
const answers = p => new Promise(done => { const s = net.connect({ host: '127.0.0.1', port: p, timeout: 3000 }); s.on('connect', () => { s.destroy(); done(true) }); for (const e of ['error', 'timeout']) s.on(e, () => { s.destroy(); done(false) }) })
const useLocal = 'MONGODB_URI=mongodb://127.0.0.1:27017/price-monitor'
let problem = ''
if (!uri) problem = `No database is set. To use MongoDB on this computer, put this in price-monitor-BE/.env:\n  ${useLocal}`
else if (local && !await answers(+(local[2] || 27017))) problem = 'MongoDB is not running on this computer yet. Install or start it (https://www.mongodb.com/try/download/community),\nor put a MongoDB Atlas address in price-monitor-BE/.env as MONGODB_URI.'
else if (atlas) {
  const code = await resolveSrv(`_mongodb._tcp.${atlas[1]}`).then(() => '', e => e.code)
  if (['ENOTFOUND', 'ENODATA'].includes(code)) problem = `The database address in price-monitor-BE/.env does not exist. The Atlas cluster may have been deleted or paused.\nCheck it at https://cloud.mongodb.com, or use MongoDB on this computer by changing the line to:\n  ${useLocal}`
  else if (code) problem = 'The database address in price-monitor-BE/.env could not be looked up. Check your internet connection.'
}
if (problem) stop(`Installed, but not ready to start yet.\n${problem}`)
console.log(`\nReady. Run "npm start", then open http://localhost:${port}`)
