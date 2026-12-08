// Imported first by main.tsx: build the HTTP API before the store (which reads
// progress at import) loads.
import { createWebApi } from './webApi'

window.prep = createWebApi()
