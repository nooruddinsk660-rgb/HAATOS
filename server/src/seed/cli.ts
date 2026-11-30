import fs from 'node:fs'; import path from 'node:path'; import { createSeed } from './index'; import { config } from '../config';
fs.mkdirSync(path.dirname(config.dataFile), { recursive: true }); fs.writeFileSync(config.dataFile, JSON.stringify(createSeed(new Date()))); console.log('Seeded', config.dataFile);
