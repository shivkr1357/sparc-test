import { Request, Response, NextFunction } from 'express';
import { Property } from '../../models/Property';
import { AppError } from '../../middleware/errorHandler';
import { valuationQueue } from '../../config/queue';

export class ValuationController {
  async createValuationSnapshot(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: propertyId } = req.params;
      const orgId = req.user!.orgId;

      // Verify property exists and belongs to org
      const property = await Property.findOne({ _id: propertyId, orgId });
      if (!property) {
        throw new AppError('Property not found', 404);
      }

      // Check if queue is available
      if (!valuationQueue) {
        throw new AppError('Queue service is not available. Redis connection required.', 503);
      }

      // Enqueue the valuation snapshot job
      await valuationQueue.add('valuation-snapshot', {
        propertyId: propertyId.toString(),
        orgId,
      });

      res.status(202).json({
        message: 'Valuation snapshot job enqueued',
        data: {
          propertyId,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
