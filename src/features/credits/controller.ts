import { Request, Response, NextFunction } from "express";
import {
  OwnershipCreditTransaction,
  CreditTransactionType,
} from "../../models/OwnershipCreditTransaction";
import { TenantProfile } from "../../models/TenantProfile";
import { AppError } from "../../middleware/errorHandler";
import {
  earnCreditSchema,
  redeemCreditSchema,
  getLedgerQuerySchema,
} from "./validators";
import { UserRole } from "../../types/auth";

export class CreditsController {
  /**
   * Calculate balance from ledger (append-only, computed on-the-fly)
   */
  private async calculateBalance(
    tenantId: string,
    orgId: string
  ): Promise<number> {
    const transactions = await OwnershipCreditTransaction.find({
      tenantId,
      orgId,
    });

    return transactions.reduce((balance, txn) => {
      if (
        txn.type === CreditTransactionType.EARN ||
        txn.type === CreditTransactionType.ADJUST
      ) {
        return balance + txn.amount;
      } else if (txn.type === CreditTransactionType.REDEEM) {
        return balance - txn.amount;
      }
      return balance;
    }, 0);
  }

  async earnCredit(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: tenantId } = req.params;
      const validated = earnCreditSchema.parse(req.body);
      const orgId = req.user!.orgId;

      // Verify tenant exists and belongs to org
      const tenant = await TenantProfile.findOne({ _id: tenantId, orgId });
      if (!tenant) {
        throw new AppError("Tenant not found", 404);
      }

      const transaction = new OwnershipCreditTransaction({
        orgId,
        tenantId,
        unitId: tenant.unitId,
        type: CreditTransactionType.EARN,
        amount: validated.amount,
        memo: validated.memo,
      });

      await transaction.save();

      res.status(201).json({
        data: transaction,
      });
    } catch (error) {
      next(error);
    }
  }

  async redeemCredit(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: tenantId } = req.params;
      const validated = redeemCreditSchema.parse(req.body);
      const userId = req.user!.userId;
      const orgId = req.user!.orgId;

      // Verify tenant exists and belongs to org
      const tenant = await TenantProfile.findOne({ _id: tenantId, orgId });
      if (!tenant) {
        throw new AppError("Tenant not found", 404);
      }

      // Business rule: Tenant can only redeem for themselves
      if (req.user!.role === UserRole.TENANT && tenant.userId !== userId) {
        throw new AppError(
          "You can only redeem credits for your own account",
          403
        );
      }

      // Business rule: Calculate balance and ensure sufficient funds
      const balance = await this.calculateBalance(tenantId, orgId);
      if (validated.amount > balance) {
        throw new AppError(
          `Insufficient balance. Available: ${balance}, Requested: ${validated.amount}`,
          400
        );
      }

      const transaction = new OwnershipCreditTransaction({
        orgId,
        tenantId,
        unitId: tenant.unitId,
        type: CreditTransactionType.REDEEM,
        amount: validated.amount,
        memo: validated.memo,
      });

      await transaction.save();

      res.status(201).json({
        data: transaction,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLedger(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: tenantId } = req.params;
      const query = getLedgerQuerySchema.parse(req.query);
      const userId = req.user!.userId;
      const orgId = req.user!.orgId;
      const role = req.user!.role;

      // Verify tenant exists and belongs to org
      const tenant = await TenantProfile.findOne({ _id: tenantId, orgId });
      if (!tenant) {
        throw new AppError("Tenant not found", 404);
      }

      // Business rule: Tenant can only see their own ledger
      if (role === UserRole.TENANT && tenant.userId !== userId) {
        throw new AppError("You can only view your own ledger", 403);
      }

      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const [transactions, total] = await Promise.all([
        OwnershipCreditTransaction.find({ tenantId, orgId })
          .populate("unitId", "unitNumber")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        OwnershipCreditTransaction.countDocuments({ tenantId, orgId }),
      ]);

      res.json({
        data: transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getBalance(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: tenantId } = req.params;
      const userId = req.user!.userId;
      const orgId = req.user!.orgId;
      const role = req.user!.role;

      // Verify tenant exists and belongs to org
      const tenant = await TenantProfile.findOne({ _id: tenantId, orgId });
      if (!tenant) {
        throw new AppError("Tenant not found", 404);
      }

      // Business rule: Tenant can only see their own balance
      if (role === UserRole.TENANT && tenant.userId !== userId) {
        throw new AppError("You can only view your own balance", 403);
      }

      const balance = await this.calculateBalance(tenantId, orgId);

      res.json({
        data: {
          tenantId,
          balance,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
