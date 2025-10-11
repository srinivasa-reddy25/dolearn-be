# Backend Project Structure

This document describes the organized directory structure of the backend application.

## Directory Structure

```
/src
├── /classes          # Class-based implementations
├── /configs          # Configuration files (env, firebase, logger)
├── /constants        # Application constants and enums
├── /controllers      # Route handlers (organized by domain)
│   ├── /auth         # Authentication controllers
│   │   ├── register.controller.ts
│   │   ├── login.controller.ts
│   │   ├── googleAuth.controller.ts
│   │   ├── getUserDetails.controller.ts
│   │   ├── updateUserDetails.controller.ts
│   │   ├── deleteUser.controller.ts
│   │   └── index.ts  # Barrel export
│   └── /learningPath # Learning path controllers
│       ├── generateRoadmap.controller.ts
│       └── index.ts  # Barrel export
├── /db               # Database connection and models
│   ├── connect.ts
│   └── /models
│       ├── User.ts
│       ├── LearningPath.ts
│       └── AssessmentSubmission.ts
├── /helpers          # Domain-specific helper functions
├── /lib              # Application libraries
├── /middlewares      # Express middlewares (auth, error, validate)
├── /routes           # API route definitions
├── /scripts          # Maintenance scripts, migrations, one-off tasks
├── /services         # External service integrations
│   ├── /ai           # AI service integration
│   ├── /assessment   # Assessment services
│   └── /plan         # Planning services
├── /tools            # Application-specific tools and utilities
├── /types            # TypeScript type definitions
├── /utils            # Utility functions (http, firebase, security)
├── /validators       # Input validation schemas (Zod)
└── app.ts            # Express app setup
└── server.ts         # Server entry point
```

## Structure Guidelines

### 1. Controllers (`/controllers`)
- Each domain has its own folder (e.g., `auth`, `learningPath`)
- Each endpoint is in a separate file (e.g., `register.controller.ts`)
- Each folder has an `index.ts` barrel export file
- Import pattern: `import * as authController from '../controllers/auth'`

### 2. Configs (`/configs`)
- Configuration files for environment variables, services, etc.
- Examples: `env.ts`, `firebase.ts`, `logger.ts`

### 3. Middlewares (`/middlewares`)
- Authentication middleware
- Error handling middleware
- Validation middleware

### 4. Validators (`/validators`)
- Zod schemas for input validation
- Organized by domain
- Examples: `learningPath.ts`, `assessment.ts`, `common.ts`

### 5. Services (`/services`)
- External service integrations
- Business logic that interacts with external APIs
- Organized by service type

### 6. Utils (`/utils`)
- Reusable utility functions
- Cross-cutting concerns
- Examples: HTTP response helpers, security functions

## Import Patterns

### Controllers
```typescript
// Import all controller functions from a domain
import * as authController from '../controllers/auth';

// Use in routes
router.post('/register', authController.register);
```

### Configs
```typescript
import { env } from '../configs/env';
import { logger } from '../configs/logger';
```

### Middlewares
```typescript
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
```

### Validators
```typescript
import { generateRoadmapSchema } from '../validators/learningPath';
```

## Benefits of This Structure

1. **Scalability**: Easy to add new endpoints without bloating single files
2. **Maintainability**: Each file has a single responsibility
3. **Discoverability**: Clear naming and organization
4. **Testability**: Isolated functions are easier to test
5. **Separation of Concerns**: Clear boundaries between different layers

## Adding New Features

### Adding a New Controller Endpoint

1. Create a new file in the appropriate controller folder:
   ```
   /src/controllers/auth/newEndpoint.controller.ts
   ```

2. Export the handler function:
   ```typescript
   export const newEndpoint = async (req: Request, res: Response) => {
     // Implementation
   };
   ```

3. Add to the barrel export (`index.ts`):
   ```typescript
   export { newEndpoint } from './newEndpoint.controller';
   ```

4. Use in routes:
   ```typescript
   router.post('/new-endpoint', authController.newEndpoint);
   ```

### Adding a New Domain

1. Create a new folder under `/controllers`:
   ```
   /src/controllers/newDomain/
   ```

2. Create endpoint files and an `index.ts` barrel export

3. Create corresponding route file:
   ```
   /src/routes/newDomain.routes.ts
   ```

4. Register routes in `/src/routes/index.ts`

## Migration Notes

- Old `config` → `configs`
- Old `middleware` → `middlewares`
- Old `schemas` → `validators`
- Monolithic controller files → Split into separate endpoint files

