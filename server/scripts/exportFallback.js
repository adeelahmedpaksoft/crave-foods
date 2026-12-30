// Writes the starter menu into the client, shown while the server is waking up.
import { writeFileSync } from 'node:fs';
import { categories, products, settings } from '../src/seedData.js';
writeFileSync(new URL('../../client/src/fallback.json', import.meta.url), JSON.stringify({ settings, categories, products }));
