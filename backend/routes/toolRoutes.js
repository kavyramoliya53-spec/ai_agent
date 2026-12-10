import { Router } from 'express';
import { getTools, getToolStatus } from '../controllers/toolController.js';

const router = Router();
router.get('/', getTools);
router.get('/status', getToolStatus);
export default router;
