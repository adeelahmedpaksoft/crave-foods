import { Settings } from './models.js';
import { settings as defaults } from './seedData.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** Saved values win; anything a newer version adds falls back to its default. */
export function merge(base, saved) {
  if (!isObj(base)) return saved === undefined ? base : saved;
  const out = { ...base };
  if (isObj(saved)) for (const k of Object.keys(saved)) if (k !== '__proto__') out[k] = merge(base[k], saved[k]);
  return out;
}
export async function getSettings() {
  const doc = await Settings.findOne({ key: 'site' }).lean();
  return merge(defaults, doc?.data);
}
