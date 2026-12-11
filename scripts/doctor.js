import { readFileSync } from 'node:fs';
import { checkManifest, formatReport } from './doctorChecks.js';

const path = new URL('../manifest.json', import.meta.url);
const results = checkManifest(JSON.parse(readFileSync(path, 'utf8')));
console.log(formatReport(results));
process.exit(results.every((r) => r.pass) ? 0 : 1);
