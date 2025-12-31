import express from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import { connectDatabase } from "./config/database";
import { errorHandler } from "./middleware/errorHandler";
import { setupSwagger } from "./config/swagger";
import authRoutes from "./features/auth/routes";
import propertiesRoutes from "./features/properties/routes";
import unitsRoutes from "./features/units/routes";
import unitTenantRoutes from "./features/units/tenantRoutes";
import tenantsRoutes from "./features/tenants/routes";
import creditsRoutes from "./features/credits/routes";
import valuationRoutes from "./features/valuation/routes";
import { valuationWorker } from "./config/queue";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// HTTP request logger
if (process.env.NODE_ENV === "production") {
  app.use(morgan("combined")); // Apache combined log format for production
} else {
  app.use(morgan("dev")); // Colored, concise output for development
}

// Swagger documentation (before routes)
setupSwagger(app);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/auth", authRoutes);
app.use("/properties", propertiesRoutes);
app.use("/properties/:id/units", unitsRoutes);
app.use("/units", unitTenantRoutes);
app.use("/tenants", tenantsRoutes);
app.use("/tenants", creditsRoutes);
app.use("/", valuationRoutes);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`API Documentation: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully...");
  if (valuationWorker) {
    await valuationWorker.close();
  }
  process.exit(0);
});
