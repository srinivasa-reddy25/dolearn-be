# Learning Path Backend

A production-ready Node.js backend built with TypeScript, Express, and MongoDB for personalized learning path management with AI-powered features.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with refresh tokens
- **Learning Path Management**: Create, manage, and track personalized learning paths
- **AI-Powered Generation**: Generate learning paths using AI (OpenAI/LLM integration ready)
- **Progress Tracking**: Monitor learning progress with detailed analytics
- **Assessment System**: Submit assessments, auto-grading, and AI-generated feedback
- **Resource Ranking**: Intelligent resource recommendations
- **RESTful API**: Clean, well-documented API endpoints
- **Input Validation**: Zod schemas for request validation
- **Security**: Helmet, CORS, rate limiting, and secure defaults
- **Logging**: Structured logging with Pino
- **Testing**: Comprehensive test suite with Jest

## 📋 Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Validation**: Zod
- **Authentication**: JWT + bcryptjs
- **Logging**: Pino & Morgan
- **Testing**: Jest + Supertest
- **Code Quality**: ESLint + Prettier

## 🛠️ Setup

### Prerequisites

- Node.js >= 18.0.0
- MongoDB (local or Atlas)
- npm/yarn/pnpm

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd learning-path-be
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
```

4. Edit `.env` with your configuration:
```env
MONGO_URI=mongodb://localhost:27017/learning-path-db
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
COOKIE_SECRET=your-cookie-secret-change-this-in-production
```

### Running the Application

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

**Testing:**
```bash
npm test              # Run tests once
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

**Linting & Formatting:**
```bash
npm run lint          # Check for lint errors
npm run lint:fix      # Fix lint errors
npm run format        # Format code
npm run format:check  # Check formatting
```

## 📁 Project Structure

```
learning-path-be/
├─ src/
│  ├─ app.ts                    # Express app setup
│  ├─ server.ts                 # Server entry point
│  ├─ config/                   # Configuration files
│  │  ├─ env.ts                # Environment variables
│  │  └─ logger.ts             # Logger setup
│  ├─ db/                       # Database layer
│  │  ├─ connect.ts            # MongoDB connection
│  │  └─ models/               # Mongoose models
│  ├─ middleware/               # Express middleware
│  │  ├─ auth.ts               # Authentication
│  │  ├─ error.ts              # Error handling
│  │  └─ validate.ts           # Request validation
│  ├─ routes/                   # API routes
│  ├─ controllers/              # Route controllers
│  ├─ services/                 # Business logic
│  │  ├─ ai/                   # AI services
│  │  ├─ plan/                 # Plan services
│  │  └─ assessment/           # Assessment services
│  ├─ schemas/                  # Zod validation schemas
│  ├─ types/                    # TypeScript types
│  └─ utils/                    # Utility functions
├─ tests/                       # Test files
├─ package.json
├─ tsconfig.json
├─ jest.config.js
└─ .eslintrc.cjs
```

## 🔌 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/profile` - Get user profile
- `PATCH /api/v1/auth/profile` - Update profile

### Learning Paths
- `POST /api/v1/plans` - Create learning path
- `POST /api/v1/plans/generate` - Generate AI-powered learning path
- `GET /api/v1/plans` - Get all user's plans
- `GET /api/v1/plans/:id` - Get plan by ID
- `PATCH /api/v1/plans/:id` - Update plan
- `DELETE /api/v1/plans/:id` - Delete plan
- `GET /api/v1/plans/public` - Get public plans

### Progress
- `GET /api/v1/progress` - Get all progress
- `GET /api/v1/progress/:id` - Get progress for a plan
- `POST /api/v1/progress/:id` - Update progress
- `DELETE /api/v1/progress/:id/reset` - Reset progress

### Assessments
- `POST /api/v1/assessments` - Submit assessment
- `GET /api/v1/assessments` - Get all assessments
- `GET /api/v1/assessments/:id` - Get assessment by ID
- `POST /api/v1/assessments/:id/feedback` - Generate AI feedback
- `POST /api/v1/assessments/:id/grade` - Grade assessment (admin)
- `GET /api/v1/assessments/stats/:learningPathId` - Get statistics

### Health Check
- `GET /api/v1/health` - Service health status

## 🔒 Security Features

- Helmet for secure HTTP headers
- CORS configuration
- Rate limiting
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Input validation with Zod
- MongoDB injection protection
- Cookie security settings

## 🧪 Testing

The project includes comprehensive tests:

- Unit tests for services
- Integration tests for API endpoints
- Authentication flow tests
- Database operations tests
- Error handling tests

Tests use MongoDB Memory Server for isolated database testing.

## 🚧 AI Integration

The AI services are ready for integration with:
- OpenAI API
- Vercel AI SDK
- Custom LLM providers

Set `OPENAI_API_KEY` in `.env` to enable AI features.

## 📝 Environment Variables

See `.env.example` for all available configuration options.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

MIT

## 🐛 Known Issues / TODOs

- AI service integration needs to be completed
- Add comprehensive API documentation (Swagger/OpenAPI)
- Implement email verification
- Add password reset functionality
- Set up CI/CD pipeline
- Add monitoring and observability

## 📞 Support

For issues and questions, please open a GitHub issue.

