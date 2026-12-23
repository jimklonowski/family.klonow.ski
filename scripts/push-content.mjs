// Uploads the family's data and document images to the app's private bucket (wrangler.jsonc
// `CONTENT`): family.json and evidence/**, from the research folder. The content is never in this
// repository or in the deployed files; this script is the only way it reaches the site.
//
//   pnpm content:push:local    into the local emulation under .wrangler/ (for `pnpm dev`)
//   pnpm content:push:remote   into the real bucket (the live site shows it on the next load)
//
// The research folder is FAMILY_SOURCE (.env), or ../klonowski-genealogy. Run its own build first
// (`node site/build.mjs` there): that writes site/out/family.json.
//
// The research build keeps its small copies of the images in site/thumbs/. They go to the bucket
// as evidence/thumbs/<name>, and the copy of family.json that is uploaded names them that way, so
// every picture is served by the one gated /evidence route.
//
// Only uploads. A file deleted from the research folder stays in the bucket until removed with
// `wrangler r2 object delete`; the page cannot reach it unless family.json still names it.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join, resolve } from 'node:path'

const BUCKET = 'family-klonow-ski-content'
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }

const mode = process.argv.includes('--remote') ? '--remote' : process.argv.includes('--local') ? '--local' : null
if (!mode) {
  console.error('Say where: --local or --remote')
  process.exit(1)
}

// FAMILY_SOURCE from the environment, or from .env (this script runs outside Nuxt).
function sourceDir() {
  if (process.env.FAMILY_SOURCE) return process.env.FAMILY_SOURCE
  if (existsSync('.env')) {
    const line = readFileSync('.env', 'utf8').split(/\r?\n/).find(l => /^\s*FAMILY_SOURCE\s*=/.test(l))
    const value = line?.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '')
    if (value) return value
  }
  return '../klonowski-genealogy'
}

const source = resolve(sourceDir())
const dataFile = join(source, 'site', 'out', 'family.json')
if (!existsSync(dataFile)) {
  console.error(`No ${dataFile}. Run \`node site/build.mjs\` in ${source} first.`)
  process.exit(1)
}

/** The images family.json names: nothing else in the evidence folder is uploaded. */
const family = JSON.parse(readFileSync(dataFile, 'utf8'))
const images = []
const missing = []
const thumbNames = new Set()
function add(src, key) {
  const file = join(source, src)
  const type = TYPES[extname(src).toLowerCase()]
  if (!type || !existsSync(file)) missing.push(src)
  else images.push({ key, file, type })
}
for (const artifact of family.artifacts) {
  add(artifact.src, artifact.src.replaceAll('\\', '/'))
  if (artifact.thumb) {
    const name = basename(artifact.thumb)
    if (thumbNames.has(name)) {
      console.error(`Two documents share the thumbnail name ${name}: rename one of the scans.`)
      process.exit(1)
    }
    thumbNames.add(name)
    add(artifact.thumb, `evidence/thumbs/${name}`)
    artifact.thumb = `evidence/thumbs/${name}`
  }
}
if (missing.length) {
  console.error(`family.json names files that are missing or not images:\n  ${missing.join('\n  ')}`)
  process.exit(1)
}

// The data goes up last (so a page never names a picture that is not there yet), from a temporary
// copy outside the repository that carries the thumbnail keys.
const temp = mkdtempSync(join(tmpdir(), 'family-push-'))
const dataCopy = join(temp, 'family.json')
writeFileSync(dataCopy, JSON.stringify(family))
const uploads = [...images, { key: 'family.json', file: dataCopy, type: 'application/json; charset=utf-8' }]

// wrangler is run through its own entry file with this node, not through a shell: no quoting
// rules to get wrong on Windows, and file names are passed as they are.
const wrangler = resolve('node_modules', 'wrangler', 'bin', 'wrangler.js')
if (!existsSync(wrangler)) {
  console.error('wrangler is not installed. Run `pnpm install` first.')
  process.exit(1)
}

let bytes = 0
let failed = 0
for (const [i, { key, file, type }] of uploads.entries()) {
  const size = statSync(file).size
  bytes += size
  const run = spawnSync(process.execPath, [wrangler, 'r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--content-type', type, mode], { encoding: 'utf8' })
  const ok = run.status === 0
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(i + 1).padStart(2)}/${uploads.length}  ${(size / 1024).toFixed(0).padStart(6)} KB  ${key}`)
  if (!ok) console.error((run.stderr || run.stdout || '').trim().split('\n').slice(-6).join('\n'))
}

rmSync(temp, { recursive: true, force: true })

console.log(`\n${uploads.length - failed} of ${uploads.length} uploaded (${(bytes / 1048576).toFixed(1)} MB) to ${BUCKET} ${mode}, from ${source}`)
// Not uploaded on purpose: anything in the evidence folder that family.json does not name.
const extra = existsSync(join(source, 'evidence')) ? readdirSync(join(source, 'evidence'), { recursive: true }).filter(f => TYPES[extname(String(f)).toLowerCase()]).length - (uploads.length - 1 - thumbNames.size) : 0
if (extra > 0) console.log(`${extra} image(s) in evidence/ are not named by family.json and were left out.`)
process.exit(failed ? 1 : 0)
