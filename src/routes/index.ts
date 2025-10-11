import { Router } from 'express';
import authRoutes from './auth.routes';
import learningPathRoutes from './learningPath.routes';
import { HttpResponse } from '../utils/http';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
    return HttpResponse.success(res, {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

// API routes
router.use('/auth', authRoutes);
router.use('/learning-paths', learningPathRoutes);

export default router;

