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
// The clips of how the names are said (site/say/*.mp3 there) go up the same way, as
// evidence/say/<name>.
//
// Only what has changed since the last push goes up. The bucket keeps a record of that push
// (MANIFEST: each key and the SHA-256 of its file), read first and written last, so it is true of
// that bucket whichever machine pushes. Add --all to upload everything whatever the record says
// (`pnpm content:push:remote --all`), for instance after deleting objects from the bucket by hand.
//
// Only uploads. A file deleted from the research folder stays in the bucket until removed with
// `wrangler r2 object delete`; the page cannot reach it unless family.json still names it.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join, resolve } from 'node:path'
import { DATA_VERSION, dataVersionOf } from '../shared/utils/dataVersion.ts'

const BUCKET = 'family-klonow-ski-content'
// Outside evidence/ and not family.json, so no route serves it.
const MANIFEST = 'push-manifest.json'
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
const SOUND = 'audio/mpeg'

const mode = process.argv.includes('--remote') ? '--remote' : process.argv.includes('--local') ? '--local' : null
if (!mode) {
  console.error('Say where: --local or --remote')
  process.exit(1)
}
const all = process.argv.includes('--all')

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

const family = JSON.parse(readFileSync(dataFile, 'utf8'))

// The site checks the file's version when it loads it (shared/utils/dataVersion.ts) and shows
// nothing from one it does not read. A file this checkout could not read is not pushed.
const version = dataVersionOf(family)
if (version !== DATA_VERSION) {
  console.error(`${dataFile} is version ${version ?? 'unknown'}, and this checkout of the site reads version ${DATA_VERSION}.\n${
    version !== null && version > DATA_VERSION
      ? 'The site is behind the research folder: update this repository first.'
      : `The file is behind the site: run \`node site/build.mjs\` in ${source} again (its DATA_VERSION should say ${DATA_VERSION}).`}`)
  process.exit(1)
}

/** The images family.json names: nothing else in the evidence folder is uploaded. */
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
// A clip that is made again keeps its name, so its address carries a piece of its hash: a reader's
// browser then never plays the old one from its cache.
for (const word of Object.values(family.say ?? {})) {
  for (const [who, src] of Object.entries(word.clips)) {
    const file = join(source, src)
    if (!existsSync(file)) {
      missing.push(src)
      continue
    }
    const key = `evidence/say/${basename(src)}`
    images.push({ key, file, type: SOUND })
    word.clips[who] = `${key}?v=${createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8)}`
  }
}
if (missing.length) {
  console.error(`family.json names files that are missing or of the wrong kind:\n  ${missing.join('\n  ')}`)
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

const r2 = (...args) => spawnSync(process.execPath, [wrangler, 'r2', 'object', ...args, mode], { encoding: 'utf8' })
const tail = run => (run.stderr || run.stdout || '').trim().split('\n').slice(-6).join('\n')

/** What the last push left in the bucket, key → hash. Empty when there is no record, or with --all. */
function lastPush() {
  if (all) return {}
  const file = join(temp, 'last-push.json')
  if (r2('get', `${BUCKET}/${MANIFEST}`, '--file', file).status !== 0 || !existsSync(file)) return {}
  try {
    return JSON.parse(readFileSync(file, 'utf8')).files ?? {}
  }
  catch {
    return {}
  }
}

const previous = lastPush()
const known = Object.keys(previous).length > 0
if (!known) console.log(all ? 'Uploading everything (--all).\n' : 'No record of an earlier push in the bucket: uploading everything.\n')

for (const upload of uploads) upload.hash = createHash('sha256').update(readFileSync(upload.file)).digest('hex')
const changed = uploads.filter(u => previous[u.key] !== u.hash)

// The record names only what this push covers: a key family.json no longer names is dropped, so
// it is uploaded again if it ever comes back.
const record = {}
for (const { key } of uploads) if (previous[key]) record[key] = previous[key]

let bytes = 0
let failed = 0
let unrecorded = false
const width = String(changed.length).length
for (const [i, { key, file, type, hash }] of changed.entries()) {
  const size = statSync(file).size
  const run = r2('put', `${BUCKET}/${key}`, '--file', file, '--content-type', type)
  const ok = run.status === 0
  if (ok) {
    bytes += size
    record[key] = hash
  }
  else {
    failed++
  }
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(i + 1).padStart(width)}/${changed.length}  ${(size / 1024).toFixed(0).padStart(6)} KB  ${key}`)
  if (!ok) console.error(tail(run))
}

// Written after the uploads, with only what succeeded: a file that failed goes up again next time.
if (JSON.stringify(record) !== JSON.stringify(previous)) {
  const recordFile = join(temp, MANIFEST)
  writeFileSync(recordFile, JSON.stringify({ version: 1, files: record }))
  const run = r2('put', `${BUCKET}/${MANIFEST}`, '--file', recordFile, '--content-type', 'application/json; charset=utf-8')
  if (run.status !== 0) {
    unrecorded = true
    console.error(`The record of this push could not be saved, so the next one will upload these again.\n${tail(run)}`)
  }
}

rmSync(temp, { recursive: true, force: true })

const unchanged = uploads.length - changed.length
if (!changed.length) console.log(`Nothing has changed since the last push: ${uploads.length} files already in ${BUCKET} ${mode}, from ${source}`)
else console.log(`\n${changed.length - failed} of ${changed.length} uploaded (${(bytes / 1048576).toFixed(1)} MB) to ${BUCKET} ${mode}, ${unchanged} unchanged, from ${source}`)
// Not uploaded on purpose: anything in the evidence folder that family.json does not name.
const extra = existsSync(join(source, 'evidence')) ? readdirSync(join(source, 'evidence'), { recursive: true }).filter(f => TYPES[extname(String(f)).toLowerCase()]).length - (images.filter(i => i.type !== SOUND).length - thumbNames.size) : 0
if (extra > 0) console.log(`${extra} image(s) in evidence/ are not named by family.json and were left out.`)
process.exit(failed || unrecorded ? 1 : 0)
