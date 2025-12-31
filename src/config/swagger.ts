import { Express } from "express";
import swaggerUi from "swagger-ui-express";
import path from "path";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const YAML = require("yamljs");

export const setupSwagger = (app: Express): void => {
  try {
    // Load the OpenAPI spec file
    const swaggerDocument = YAML.load(
      path.join(__dirname, "../../openapi.yaml")
    );

    // Swagger UI options
    const swaggerOptions = {
      customCss: `
        .swagger-ui .topbar { display: none }
        .swagger-ui .info { margin: 20px 0; }
        .swagger-ui .scheme-container { 
          margin: 20px 0; 
          padding: 15px; 
          background: #f0f7ff; 
          border-left: 4px solid #0066cc; 
          border-radius: 4px; 
        }
        .swagger-ui .btn.authorize { 
          background-color: #0066cc; 
          border-color: #0066cc; 
        }
        .swagger-ui .btn.authorize:hover { 
          background-color: #0052a3; 
        }
      `,
      customSiteTitle: "SparcTheWorld API Documentation",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        tryItOutEnabled: true,
        supportedSubmitMethods: ["get", "post", "put", "delete", "patch"],
        requestInterceptor: (request: any) => {
          // Handle JWT token from bearerAuth
          // Swagger UI automatically adds Bearer token to Authorization header
          // But we need to ensure it's properly formatted
          if (
            request.headers["Authorization"] &&
            typeof request.headers["Authorization"] === "string"
          ) {
            // Ensure it starts with "Bearer "
            if (!request.headers["Authorization"].startsWith("Bearer ")) {
              request.headers[
                "Authorization"
              ] = `Bearer ${request.headers["Authorization"]}`;
            }
          }

          // Handle header-based auth (legacy support)
          const authValue = request.headers["x-user-id"];
          if (authValue && typeof authValue === "string") {
            // Check if it's in the pipe-separated format
            if (authValue.includes("|")) {
              const parts = authValue.split("|").map((p: string) => p.trim());
              if (parts.length === 3) {
                request.headers["x-user-id"] = parts[0];
                request.headers["x-org-id"] = parts[1];
                request.headers["x-role"] = parts[2];
              }
            }
          }

          return request;
        },
      },
    };

    // Serve Swagger UI
    app.use("/api-docs", swaggerUi.serve);
    app.get("/api-docs", swaggerUi.setup(swaggerDocument, swaggerOptions));

    // Serve raw OpenAPI spec
    app.get("/api-docs.json", (req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.send(swaggerDocument);
    });

    // Serve raw OpenAPI spec as YAML
    app.get("/api-docs.yaml", (req, res) => {
      res.setHeader("Content-Type", "text/yaml");
      res.sendFile(path.join(__dirname, "../../openapi.yaml"));
    });

    const port = process.env.PORT || 3000;
    console.log(`📚 Swagger UI available at http://localhost:${port}/api-docs`);
    console.log(`\n🔐 Authentication Options:`);
    console.log(`   1. JWT Token (Recommended):`);
    console.log(`      - Login via POST /auth/login to get a token`);
    console.log(`      - Click "Authorize" button → Select "bearerAuth"`);
    console.log(`      - Enter your token (without "Bearer " prefix)`);
    console.log(`   2. Header-based (Alternative):`);
    console.log(`      - Click "Authorize" → Select "headerAuth"`);
    console.log(`      - Enter: userId|orgId|role`);
    console.log(`      - Example: user-tenant-001|org-001|tenant`);
  } catch (error) {
    console.warn("⚠️  Swagger setup failed:", (error as Error).message);
    console.warn("   API documentation will not be available");
  }
};
