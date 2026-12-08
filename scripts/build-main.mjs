// Bundle the server and the verification harness into self-contained CommonJS
// files. The server graph never imports electron; only the verify harness does
// (Electron is a dev-only test browser there).
import { build } from 'esbuild'

const common = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  legalComments: 'none',
  logLevel: 'warning',
}

await Promise.all([
  build({ ...common, entryPoints: ['src/main/serve.ts'], outfile: 'dist/server/index.cjs' }),
  build({ ...common, external: ['electron'], entryPoints: ['src/main/verify.ts'], outfile: 'dist/verify/index.cjs' }),
])
console.log('server and verify bundles built')
