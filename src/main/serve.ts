import { startServer } from './server'

// `npm run serve` (and UI Hub's service command): Career's server, in plain Node.
// PREP_USER_DATA points it at another data folder (default: ~/Library/Application Support/Prep).

startServer({ userData: process.env.PREP_USER_DATA || undefined }).then(
  (s) => {
    console.log(`Career is listening on 127.0.0.1:${s.web.port} (data: ${s.dataDir})`)
    const stop = () => void s.close().then(() => process.exit(0))
    process.once('SIGTERM', stop)
    process.once('SIGINT', stop)
  },
  (e: unknown) => {
    console.error('Career could not start:', e instanceof Error ? e.message : e)
    process.exit(1)
  },
)
