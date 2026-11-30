import fs from 'node:fs';
import path from 'node:path';
import type { Db, Persist } from '../core/store';
import { createSeed } from '../seed';

export function loadOrSeedFile(file: string): { db: Db; persist: Persist } {
  let db: Db;
  if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, 'utf8')); else { db = createSeed(new Date()); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(db)); }
  let timer: NodeJS.Timeout | undefined;
  const persist: Persist = (d) => { clearTimeout(timer); timer = setTimeout(() => fs.writeFile(file, JSON.stringify(d), () => {}), 300); };
  return { db, persist };
}

// Optional MongoDB persistence. Whole collections are mirrored (fine at prototype scale). Not exercised in the sandbox build: verify against your own MongoDB.
export async function loadOrSeedMongo(uri: string): Promise<{ db: Db; persist: Persist }> {
  const mongoose = (await import('mongoose')).default; const { mongoModels, metaModel } = await import('../models'); await mongoose.connect(uri);
  const cols = Object.keys(mongoModels) as (keyof typeof mongoModels)[]; const meta = await metaModel.findOne({ key: 'db' }).lean() as any;
  let db: Db;
  if (!meta) { db = createSeed(new Date()); await writeMongo(db, cols, mongoModels, metaModel, true); }
  else { db = { ...(meta.value as object) } as Db; for (const c of cols) (db as any)[c] = (await mongoModels[c].find().lean()).map(({ _id, ...r }: any) => r); }
  const last: Record<string, string> = {}; let timer: NodeJS.Timeout | undefined;
  const persist: Persist = (d) => { clearTimeout(timer); timer = setTimeout(() => { writeMongo(d, cols, mongoModels, metaModel, false, last).catch((e) => console.error('Mongo write failed', e)); }, 500); };
  return { db, persist };
}
async function writeMongo(db: Db, cols: string[], models: any, metaModel: any, force: boolean, last: Record<string, string> = {}) {
  for (const c of cols) { const json = JSON.stringify((db as any)[c]); if (!force && last[c] === json) continue; await models[c].deleteMany({}); if ((db as any)[c].length) await models[c].insertMany((db as any)[c].map((r: any) => ({ ...r, id: r.id }))); last[c] = json; }
  const rest = Object.fromEntries(Object.entries(db).filter(([k]) => !cols.includes(k))); await metaModel.findOneAndUpdate({ key: 'db' }, { key: 'db', value: rest }, { upsert: true });
}
