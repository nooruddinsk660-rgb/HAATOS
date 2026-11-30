import { Store } from './core/store';
import { createApp } from './app';
import { config } from './config';
import { loadOrSeedFile, loadOrSeedMongo } from './utils/persistence';
import { ensurePasswords } from './middleware/security';

const { db, persist } = config.mongoUri ? await loadOrSeedMongo(config.mongoUri) : loadOrSeedFile(config.dataFile);
const store = new Store(db, persist); ensurePasswords(store);
createApp(store).listen(config.port, () => console.log(`HAATOS API on http://localhost:${config.port}  (storage: ${config.mongoUri ? 'MongoDB' : config.dataFile})  demo password: ${config.demoPassword}`));
