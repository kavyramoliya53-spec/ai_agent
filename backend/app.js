import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import agentRoutes from './routes/agentRoutes.js';
import toolRoutes from './routes/toolRoutes.js';
import { health } from './controllers/toolController.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
app.disable('x-powered-by');
if (env.isVercel) app.set('trust proxy', 1);

app.use(cors({ origin: env.clientOrigins }));
app.use(express.json({ limit: '50kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 200, standardHeaders: 'draft-8', legacyHeaders: false }));

app.get('/api/health', health);
app.use('/api/agent', agentRoutes);
app.use('/api/tools', toolRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
