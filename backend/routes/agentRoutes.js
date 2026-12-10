import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { chat, execute, getHistory, removeHistory } from '../controllers/agentController.js';

// Max 20 agent runs per minute from one IP address.
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please wait a minute.' },
});

const router = Router();
router.post('/chat', limiter, chat);
router.post('/execute', limiter, execute);
router.get('/history', getHistory);
router.delete('/history', removeHistory);
export default router;
