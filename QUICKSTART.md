# Quick Start Guide

## 🚀 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env` file in the root directory:

```bash
# Copy the example below or create manually
cat > .env << 'EOF'
# Server Configuration
NODE_ENV=development
PORT=3000
API_PREFIX=/api/v1

# Database
MONGO_URI=mongodb://localhost:27017/learning-path-db

# JWT - CHANGE THESE IN PRODUCTION!
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-minimum-32-characters
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production-minimum-32-chars
JWT_REFRESH_EXPIRES_IN=30d

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info

# AI Service (Optional - uncomment when ready)
# OPENAI_API_KEY=your-openai-api-key
AI_MODEL=gpt-4

# Cookie Settings
COOKIE_SECRET=your-cookie-secret-change-this-in-production-minimum-32-characters
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
EOF
```

### 3. Start MongoDB

Make sure MongoDB is running:

```bash
# macOS with Homebrew
brew services start mongodb-community

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or use MongoDB Atlas (cloud) - update MONGO_URI in .env
```

### 4. Run the Application

**Development mode** (with hot reload):
```bash
npm run dev
```

The server will start at `http://localhost:3000`

### 5. Test the Health Endpoint

```bash
curl http://localhost:3000/api/v1/health
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "uptime": 1.234
  }
}
```

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Watch mode (during development)
npm run test:watch

# Coverage report
npm run test:coverage
```

## 📝 Example API Requests

### Register a User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123",
    "name": "John Doe"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

### Create Learning Path (requires auth token)

```bash
curl -X POST http://localhost:3000/api/v1/plans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "title": "Learn TypeScript",
    "description": "A comprehensive TypeScript learning path",
    "topic": "TypeScript",
    "difficulty": "beginner",
    "duration": 4,
    "weeklyPlans": [{
      "week": 1,
      "topics": ["TypeScript Basics"],
      "resources": [{
        "title": "TypeScript Handbook",
        "url": "https://www.typescriptlang.org/docs/",
        "type": "documentation"
      }],
      "estimatedHours": 10
    }]
  }'
```

## 🔧 Development Commands

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Run production build
npm run lint         # Check for lint errors
npm run lint:fix     # Fix lint errors
npm run format       # Format code with Prettier
npm test             # Run tests
```

## 📚 Next Steps

1. ✅ Review the API endpoints in `README.md`
2. ✅ Explore the project structure in `src/`
3. ✅ Check out the test files in `tests/`
4. ✅ Integrate AI services (update `src/services/ai/agent.ts`)
5. ✅ Customize models and schemas as needed
6. ✅ Add additional features or endpoints

## 🐛 Troubleshooting

### MongoDB Connection Issues

- Ensure MongoDB is running: `brew services list` or `docker ps`
- Check MONGO_URI in `.env`
- Verify network connectivity

### Port Already in Use

- Change PORT in `.env`
- Or kill the process: `lsof -ti:3000 | xargs kill`

### JWT Errors

- Ensure JWT_SECRET and JWT_REFRESH_SECRET are at least 32 characters
- Clear old tokens and re-login

## 🎉 You're Ready!

The backend is now fully set up and ready for development. Happy coding!

