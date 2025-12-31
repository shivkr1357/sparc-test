import { Router } from 'express';
import { AuthController } from './controller';
import { authMiddleware } from '../../middleware/auth';

const router = Router();
const authController = new AuthController();

// Public routes
router.post('/signup', (req, res, next) => authController.signup(req, res, next));
router.post('/login', (req, res, next) => authController.login(req, res, next));

// Protected route - requires authentication
router.get('/me', authMiddleware, (req, res, next) => authController.getMe(req, res, next));

export default router;

