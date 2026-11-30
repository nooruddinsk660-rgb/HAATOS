import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import type { Store } from './core/store';
import { dispatch } from './core/router';
import { routes } from './routes';
import { authenticate, signToken, verifyPassword, loginLimiter, publicWriteLimiter, generalLimiter } from './middleware/security';
import { config } from './config';

export function createApp(store: Store) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin.split(','), credentials: false }));
  app.use(express.json({ limit: '400kb' }));
  app.use('/api', generalLimiter);
  app.post('/api/auth/login', loginLimiter);
  app.post('/api/public/reports', publicWriteLimiter);
  app.post('/api/culture/bookings', publicWriteLimiter);
  app.get('/api/health', (_req, res) => { res.json({ ok: true, demo: store.db.market.settings.demoMode }); });
  const deps = { signToken, verifyPassword, now: () => new Date() };
  app.use('/api', async (req, res) => {
    const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
    const out = await dispatch(routes, { method: req.method, path: req.path, query: req.query as Record<string, string>, body: req.body, token }, store, deps, authenticate);
    res.status(out.status).json(out.body);
  });
  return app;
}
