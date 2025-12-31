import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthUser, UserRole } from "../types/auth";

/**
 * Auth middleware that supports both JWT tokens and header-based authentication
 * Priority: JWT token (Authorization header) > Header-based auth
 */
export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let userId: string | undefined;
  let orgId: string | undefined;
  let role: UserRole | undefined;

  // Try JWT token first (from Authorization header)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim(); // Remove "Bearer " prefix and trim
    const secret = process.env.JWT_SECRET || "your-secret-key-change-in-production";

    try {
      const decoded = jwt.verify(token, secret) as {
        userId: string;
        orgId: string;
        role: UserRole;
      };

      userId = decoded.userId;
      orgId = decoded.orgId;
      role = decoded.role;
      
      // Successfully authenticated with JWT token
      req.user = {
        userId,
        orgId,
        role,
      };
      return next();
    } catch (error) {
      // Token is invalid, fall through to header-based auth
      console.warn("Invalid JWT token:", (error as Error).message);
    }
  }

  // Fall back to header-based authentication if no valid token
  if (!userId || !orgId || !role) {
    userId = req.headers["x-user-id"] as string;
    orgId = req.headers["x-org-id"] as string;
    const roleHeader = req.headers["x-role"] as string;

    if (roleHeader && Object.values(UserRole).includes(roleHeader as UserRole)) {
      role = roleHeader as UserRole;
    }
  }

  // Validate that we have all required information
  if (!userId || !orgId || !role) {
    res.status(401).json({
      error: "Unauthorized",
      message:
        "Missing authentication. Provide either: (1) Authorization: Bearer <token>, or (2) headers: x-user-id, x-org-id, x-role",
    });
    return;
  }

  // Validate role
  if (!Object.values(UserRole).includes(role)) {
    res.status(401).json({
      error: "Unauthorized",
      message: `Invalid role: ${role}. Must be one of: ${Object.values(UserRole).join(", ")}`,
    });
    return;
  }

  req.user = {
    userId,
    orgId,
    role,
  };

  next();
};

/**
 * Middleware to require specific roles
 */
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: "Forbidden",
        message: `This endpoint requires one of: ${allowedRoles.join(", ")}`,
      });
      return;
    }

    next();
  };
};
