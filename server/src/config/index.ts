import path from 'node:path';
const prod = process.env.NODE_ENV === 'production';
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? (prod ? '' : 'dev-only-secret-change-me'),
  demoPassword: process.env.DEMO_PASSWORD ?? 'Haatos@Demo1',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  dataFile: process.env.DATA_FILE ?? path.resolve(process.cwd(), 'data/db.json'),
  mongoUri: process.env.MONGODB_URI ?? '',
  prod,
};
if (prod && !config.jwtSecret) throw new Error('JWT_SECRET must be set in production');
