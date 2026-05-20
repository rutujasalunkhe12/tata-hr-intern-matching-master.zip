import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

import internRoutes from './routes/interns';
import guideRoutes from './routes/guides';
import matchRoutes from './routes/match';
import dashboardRoutes from './routes/dashboard';
import importRoutes from './routes/imports';

const app = express();

dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',')
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3002'];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.use('/api/interns', internRoutes);
app.use('/api/interns/import', importRoutes);
app.use('/api/guides', guideRoutes);
app.use('/api/match', matchRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/health', (_req, res) => res.json({ ok: true }));

const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') {
      return next();
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

export default app;
