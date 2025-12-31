# SparcTheWorld - Property Management API

A Node.js + Express REST API for property management with ownership credits ledger system.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB (Atlas-compatible)
- **Validation**: Zod
- **Queue**: BullMQ with Redis
- **Testing**: Jest

## Features

- Multi-tenant organization scoping
- Role-based access control (Tenant, Landlord, Admin)
- Property and unit management
- Tenant profiles
- Ownership credits ledger (append-only)
- Async job processing for valuation snapshots
- Comprehensive input validation
- Standardized error handling

## Setup

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas connection string)
- Redis (for BullMQ job queue)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd SparcTheWorld
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

4. Configure environment variables:

```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/sparctheworld
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=admin
JWT_SECRET=your-secret-key-change-in-production
```

**Note:** If your Redis instance requires authentication, set the `REDIS_PASSWORD` environment variable. You can also include the password in the `REDIS_URL` like: `redis://:password@localhost:6379`

5. Build the project:

```bash
npm run build
```

6. Start the server:

```bash
npm start
```

For development with hot reload:

```bash
npm run dev
```

## Authentication

The API uses a lightweight authentication middleware that reads user information from HTTP headers:

- `x-user-id`: User identifier
- `x-org-id`: Organization identifier (enforces multi-tenancy)
- `x-role`: User role (`tenant`, `landlord`, or `admin`)

**Example request:**

```bash
curl -H "x-user-id: user-123" \
     -H "x-org-id: org-456" \
     -H "x-role: landlord" \
     http://localhost:3000/properties
```

In production, this would be replaced with JWT token validation or integration with Clerk/Auth0.

## API Documentation (Swagger)

Interactive API documentation is available via Swagger UI:

1. **Start the server:**

   ```bash
   npm run dev
   # or
   npm start
   ```

2. **Open Swagger UI in your browser:**

   ```
   http://localhost:3000/api-docs
   ```

3. **Additional endpoints:**
   - **OpenAPI JSON:** `http://localhost:3000/api-docs.json`
   - **OpenAPI YAML:** `http://localhost:3000/api-docs.yaml`

### Using Swagger UI

- **Try It Out**: Click "Try it out" on any endpoint to test it directly from the browser
- **Authentication**:
  1. Click the **"Authorize"** button (top right, lock icon)
  2. In the `headerAuth` field, enter your credentials in this format:
     ```
     userId|orgId|role
     ```
  3. **Example values:**
     - Tenant: `user-tenant-001|org-001|tenant`
     - Landlord: `landlord-001|org-001|landlord`
     - Admin: `admin-001|org-001|admin`
  4. Click **"Authorize"** to save
  5. The headers will be automatically added to all requests
- **Filter**: Use the search box to filter endpoints
- **View Schemas**: Click on schema definitions to see request/response models

**Note**: If you see a 401 error, make sure you've authorized with all three values (userId, orgId, role) in the pipe-separated format.

## API Endpoints

### Authentication

- `POST /auth/signup` - Register a new user
- `POST /auth/login` - Login and get JWT token
- `GET /auth/me` - Get current user information (requires auth)

### Properties

- `POST /properties` - Create property (landlord/admin)
- `GET /properties` - List properties with pagination and filters (landlord/admin)
  - Query params: `page`, `limit`, `city`, `state`
- `GET /properties/:id` - Get property by ID (scoped to org)

### Units

- `POST /properties/:id/units` - Create unit (landlord/admin)
- `GET /properties/:id/units` - Get units for property (landlord/admin)
- `POST /properties/:propertyId/units/:id/tenants` - Create tenant (landlord/admin)

### Tenants

- `GET /tenants/me` - Get own tenant profile (tenant)

### Ownership Credits

- `POST /tenants/:id/credits/earn` - Earn credits (landlord/admin)
- `POST /tenants/:id/credits/redeem` - Redeem credits (tenant for self, landlord/admin for any)
- `GET /tenants/:id/credits/ledger` - Get ledger with pagination
- `GET /tenants/:id/credits/balance` - Get computed balance

### Valuation (Bonus)

- `POST /properties/:id/valuation/snapshot` - Enqueue valuation snapshot job (landlord/admin)

## Business Rules

1. **Append-only Ledger**: Credit transactions cannot be updated or deleted. Corrections are made via `ADJUST` transactions.

2. **Redeem Validation**: Tenants can only redeem up to their computed balance. The balance is calculated on-the-fly from the ledger.

3. **Org Scoping**: Every query is scoped to the authenticated user's organization. No data leakage between orgs.

4. **Role-based Access**:
   - Tenants can only view/modify their own data
   - Landlords and admins can manage properties, units, and tenants in their org

## Seeding Database

To populate the database with initial test data:

```bash
npm run seed
```

This will create:

- 3 properties across 2 organizations
- 6 units
- 4 tenant profiles
- 8 credit transactions
- 3 valuation snapshots

**Test Users:**

- **Organization 1 (org-001):**
  - Landlord/Admin: `x-user-id=any`, `x-org-id=org-001`, `x-role=landlord`
  - Tenant 1: `x-user-id=user-tenant-001`, `x-org-id=org-001`, `x-role=tenant`
  - Tenant 2: `x-user-id=user-tenant-002`, `x-org-id=org-001`, `x-role=tenant`
  - Tenant 3: `x-user-id=user-tenant-003`, `x-org-id=org-001`, `x-role=tenant`
- **Organization 2 (org-002):**
  - Landlord/Admin: `x-user-id=any`, `x-org-id=org-002`, `x-role=landlord`
  - Tenant 4: `x-user-id=user-tenant-004`, `x-org-id=org-002`, `x-role=tenant`

## Testing

Run tests:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

The test suite includes:

- Auth scoping tests
- Redeem rule validation tests
- Balance derivation tests

## Project Structure

```
src/
├── config/          # Database, queue configuration
├── features/        # Feature-based modules
│   ├── properties/
│   ├── units/
│   ├── tenants/
│   ├── credits/
│   └── valuation/
├── middleware/      # Auth, error handling
├── models/          # Mongoose schemas
├── types/           # TypeScript types
└── __tests__/       # Test files
```

## Tradeoffs & Design Decisions

### Authentication

- **Current**: Header-based auth for simplicity and testability
- **Production**: Would integrate JWT validation or Clerk/Auth0
- **Tradeoff**: Faster development, but requires header management in clients

### Balance Calculation

- **Current**: Computed on-the-fly from ledger
- **Alternative**: Cached balance field (faster reads, but requires careful updates)
- **Tradeoff**: Chose append-only ledger for auditability and correctness

### Database Indexing

- **Strategy**: Compound indexes on frequently queried fields (orgId, tenantId, etc.)
- **See**: `INDEX_STRATEGY.md` for detailed index documentation

### Error Handling

- **Standardized**: All errors follow consistent shape: `{ error, message, details? }`
- **Validation**: Zod schemas provide detailed validation errors

### Queue System

- **BullMQ**: Chosen for Redis-backed job processing
- **Use case**: Valuation snapshots (async, non-blocking)
- **Alternative**: Could use MongoDB change streams for simpler setup

## If I Had More Time...

1. **Enhanced Authentication**:

   - JWT token generation and validation
   - Refresh token mechanism
   - Rate limiting per user/org

2. **Performance Optimizations**:

   - Redis caching for frequently accessed data
   - Database connection pooling tuning
   - Query optimization with explain plans

3. **Additional Features**:

   - Webhook system for credit events
   - Email notifications for transactions
   - Admin dashboard endpoints
   - Bulk operations API

4. **Testing**:

   - Integration tests for full request flows
   - Load testing with realistic data volumes
   - E2E tests with test database

5. **Documentation**:

   - Interactive API documentation (Swagger UI)
   - Postman collection with examples
   - Architecture diagrams

6. **Monitoring & Observability**:

   - Structured logging (Winston/Pino)
   - Metrics collection (Prometheus)
   - Distributed tracing

7. **Security Enhancements**:

   - Input sanitization
   - SQL injection prevention (though using MongoDB)
   - CORS configuration
   - API versioning

8. **Data Migration**:
   - Migration scripts for schema changes
   - Seed data scripts for development

## License

ISC
