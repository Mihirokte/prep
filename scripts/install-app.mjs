// Install out/Career-darwin-<arch>/Career.app into /Applications and remove the
// pre-rename /Applications/Prep.app. Replaces or removes an app only if
// it is this app (same bundle id); anything else with that name is left alone.
import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const BUNDLE_ID = 'info.mihirokte.prep'
const src = join(ROOT, 'out', `Career-darwin-${process.arch}`, 'Career.app')
const dst = '/Applications/Career.app'

if (!existsSync(src)) throw new Error(`${src} not found; run npm run package first`)

const bundleId = (app) =>
  execFileSync('/usr/bin/defaults', ['read', join(app, 'Contents', 'Info'), 'CFBundleIdentifier'], {
    encoding: 'utf8',
  }).trim()

if (existsSync(dst)) {
  const id = bundleId(dst)
  if (id !== BUNDLE_ID) throw new Error(`${dst} belongs to another app (${id}); not replacing it`)
  rmSync(dst, { recursive: true, force: true })
}
execFileSync('/usr/bin/ditto', [src, dst])
console.log(`installed ${dst}`)

const old = '/Applications/Prep.app'
if (existsSync(old) && bundleId(old) === BUNDLE_ID) {
  rmSync(old, { recursive: true, force: true })
  console.log(`removed ${old} (renamed to Career)`)
}
