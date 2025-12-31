import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { CreditsController } from './controller';

const router = Router();
const creditsController = new CreditsController();

// All routes require authentication
router.use(authMiddleware);

// POST /tenants/:id/credits/earn - Earn credits (landlord/admin only)
router.post('/:id/credits/earn', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  creditsController.earnCredit(req, res, next)
);

// POST /tenants/:id/credits/redeem - Redeem credits (tenant can redeem for self, landlord/admin for any tenant)
router.post('/:id/credits/redeem', (req, res, next) =>
  creditsController.redeemCredit(req, res, next)
);

// GET /tenants/:id/credits/ledger - Get ledger (tenant sees self, landlord/admin sees any tenant in org)
router.get('/:id/credits/ledger', (req, res, next) =>
  creditsController.getLedger(req, res, next)
);

// GET /tenants/:id/credits/balance - Get balance (computed from ledger)
router.get('/:id/credits/balance', (req, res, next) =>
  creditsController.getBalance(req, res, next)
);

export default router;
