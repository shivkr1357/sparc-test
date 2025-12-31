import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../../models/User";
import { AppError } from "../../middleware/errorHandler";
import { signupSchema, loginSchema } from "./validators";
import { UserRole } from "../../types/auth";

export class AuthController {
  async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = signupSchema.parse(req.body);

      // Check if user already exists
      const existingUser = await User.findOne({ email: validated.email });
      if (existingUser) {
        throw new AppError("User with this email already exists", 409);
      }

      // Generate unique userId
      const userId = `user-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      // Create user
      const user = new User({
        ...validated,
        userId,
      });

      await user.save();

      // Generate JWT token
      const token = this.generateToken(
        user.userId,
        user.orgId,
        user.role as UserRole
      );

      res.status(201).json({
        message: "User created successfully",
        data: {
          user: {
            userId: user.userId,
            email: user.email,
            name: user.name,
            orgId: user.orgId,
            role: user.role,
          },
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = loginSchema.parse(req.body);

      // Find user and include password for comparison
      const user = await User.findOne({ email: validated.email }).select(
        "+password"
      );
      if (!user) {
        throw new AppError("Invalid email or password", 401);
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(validated.password);
      if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
      }

      // Generate JWT token
      const token = this.generateToken(
        user.userId,
        user.orgId,
        user.role as UserRole
      );

      res.json({
        message: "Login successful",
        data: {
          user: {
            userId: user.userId,
            email: user.email,
            name: user.name,
            orgId: user.orgId,
            role: user.role,
          },
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;

      const user = await User.findOne({ userId });
      if (!user) {
        throw new AppError("User not found", 404);
      }

      res.json({
        data: {
          userId: user.userId,
          email: user.email,
          name: user.name,
          orgId: user.orgId,
          role: user.role,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  private generateToken(userId: string, orgId: string, role: UserRole): string {
    const secret =
      process.env.JWT_SECRET || "your-secret-key-change-in-production";
    return jwt.sign(
      {
        userId,
        orgId,
        role,
      },
      secret,
      {
        expiresIn: "7d", // Token expires in 7 days
      }
    );
  }
}
