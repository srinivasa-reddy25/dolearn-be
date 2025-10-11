import { Router } from 'express';
import authRoutes from './auth.routes';
import planRoutes from './plan.routes';
import progressRoutes from './progress.routes';
import assessmentRoutes from './assessment.routes';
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
router.use('/plans', planRoutes);
router.use('/progress', progressRoutes);
router.use('/assessments', assessmentRoutes);

export default router;

