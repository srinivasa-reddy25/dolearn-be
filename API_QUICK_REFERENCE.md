# API Quick Reference - All Endpoints

## Base URL: `/api/v1`

## Legend
- 🔓 = No authentication required
- 🔒 = Authentication required
- 👑 = Admin role required
- ⚠️ = Optional authentication

---

## Complete Endpoints Table

| # | Method | Endpoint | Auth | Role | Description | Request Body | Query Params | Response |
|---|--------|----------|------|------|-------------|--------------|--------------|----------|
| **HEALTH CHECK** |
| 1 | GET | `/health` | 🔓 | - | Service health check | - | - | `{ status: "ok", timestamp, uptime }` |
| **AUTHENTICATION** |
| 2 | POST | `/auth/verify` | 🔓 | - | Verify Firebase token | `{ idToken: string }` | - | User + JWT token |
| 3 | GET | `/auth/me` | 🔒 | User | Get current user | - | - | User object |
| 4 | GET | `/auth/profile` | 🔒 | User | Get detailed profile | - | - | User profile |
| 5 | PATCH | `/auth/profile` | 🔒 | User | Update profile | `{ name?, timezone?, profile?, preferences? }` | - | Updated user |
| 6 | POST | `/auth/logout` | 🔒 | User | Logout & revoke tokens | - | - | Success message |
| 7 | DELETE | `/auth/account` | 🔒 | User | Delete account | - | - | Success message |
| 8 | POST | `/auth/claims` | 🔒 | 👑 Admin | Set custom claims | `{ userId: ObjectId, claims: object }` | - | Success message |
| 9 | GET | `/auth/user/:firebaseUid` | 🔒 | 👑 Admin | Get user by Firebase UID | - | - | User object |
| **LEARNING PLANS** |
| 10 | POST | `/plans/generate` | 🔒 | User | Generate AI learning plan | `{ topic, currentSkillLevel, duration, hoursPerDay, daysPerWeek, ... }` | - | Generated plan |
| 11 | POST | `/plans` | 🔒 | User | Create manual plan | `{ plan: { title, description, topic, difficulty, ... } }` | - | Created plan |
| 12 | GET | `/plans` | 🔒 | User | Get user's plans | - | `page, limit, status, topic, difficulty, tags, sort, order` | Paginated plans |
| 13 | GET | `/plans/public` | ⚠️ | - | Get public plans | - | `page, limit, status, topic, difficulty, tags, sort, order` | Paginated plans |
| 14 | GET | `/plans/:id` | 🔒 | Owner | Get plan by ID | - | - | Plan details |
| 15 | PATCH | `/plans/:id` | 🔒 | Owner | Update plan | `{ plan?: { title?, description?, ... }, status? }` | - | Updated plan |
| 16 | DELETE | `/plans/:id` | 🔒 | Owner | Delete plan | - | - | Success message |
| **PROGRESS** |
| 17 | GET | `/progress` | 🔒 | User | Get all progress | - | - | All user progress |
| 18 | GET | `/progress/:id` | 🔒 | Owner | Get plan progress | - | `dayPath?` | Plan progress |
| 19 | POST | `/progress/:id` | 🔒 | Owner | Update progress | `{ dayPath, checklist?, sectionsDone?, status?, timeSpent?, notes?, completed? }` | - | Updated progress |
| 20 | DELETE | `/progress/:id/reset` | 🔒 | Owner | Reset plan progress | - | - | Success message |
| **ASSESSMENTS** |
| 21 | POST | `/assessments` | 🔒 | User | Submit assessment | `{ planId, dayPath, type, payload }` | - | Assessment result |
| 22 | GET | `/assessments` | 🔒 | User | Get all assessments | - | `page, limit, planId, dayKey, type, minScore, passed, sort, order` | Paginated assessments |
| 23 | GET | `/assessments/:id` | 🔒 | Owner | Get assessment by ID | - | `includeCorrectAnswers?` | Assessment details |
| 24 | POST | `/assessments/:id/grade` | 🔒 | 👑 Admin | Grade assessment | `{ rubric?, aiFeedback?, manualScore? }` | - | Graded assessment |
| 25 | POST | `/assessments/:id/feedback` | 🔒 | Owner | Generate AI feedback | `{ includeCodeReview?, detailLevel? }` | - | AI feedback |
| 26 | GET | `/assessments/stats/:planId` | 🔒 | Owner | Get assessment stats | - | `groupBy?, startDate?, endDate?` | Statistics |

---

## Detailed Request Bodies

### Authentication

#### POST `/auth/verify`
```json
{
  "idToken": "firebase_id_token"  // Required
}
```

#### PATCH `/auth/profile`
```json
{
  "name": "string (2-100)",                    // Optional
  "timezone": "string (IANA timezone)",        // Optional
  "profile": {                                 // Optional
    "bio": "string (max 500)",
    "avatar": "string (URL)"
  },
  "preferences": {                             // Optional
    "language": "string (2-letter code)",
    "resourcePreferences": ["video", "article"],
    "learningStyle": "visual|auditory|reading|kinesthetic|mixed",
    "dailyGoalMinutes": 60,
    "preferredStudyTime": "string",
    "notificationsEnabled": true,
    "weeklyGoalDays": 5  // 1-7
  }
}
```

#### POST `/auth/claims` (Admin)
```json
{
  "userId": "ObjectId (24 hex chars)",         // Required
  "claims": {                                   // Required
    "role": "admin",
    "customField": "value"
  }
}
```

---

### Learning Plans

#### POST `/plans/generate`
```json
{
  "topic": "string (2-200)",                   // Required
  "language": "en",                            // Optional, default: "en"
  "currentSkillLevel": "beginner|intermediate|advanced",  // Required
  "duration": {                                // Required
    "value": 12,                               // 1-365
    "unit": "days|weeks|months"
  },
  "hoursPerDay": 2,                           // Required, 0.5-12
  "daysPerWeek": 5,                           // Required, 1-7
  "resourcePreferences": ["video", "article"], // Optional, default: ["video","article","tutorial"]
  "depth": "surface|moderate|deep",           // Optional, default: "moderate"
  "learningStyle": "visual|auditory|reading|kinesthetic|mixed",  // Optional, default: "mixed"
  "assessmentPreference": {                    // Optional
    "frequency": "daily|weekly|end-of-module",
    "types": ["MCQ", "Coding"],
    "difficulty": "beginner|intermediate|advanced"
  },
  "constraints": {                             // Optional
    "avoidTopics": ["string"],
    "focusAreas": ["string"],
    "skipBasics": false,
    "includeProjects": true,
    "realWorldExamples": true
  },
  "startDate": "YYYY-MM-DD",                  // Optional
  "timezone": "UTC",                          // Optional, default: "UTC"
  "prerequisites": ["string"],                 // Optional, max 20
  "goals": ["string"],                        // Optional, max 10
  "targetRole": "string (max 100)"            // Optional
}
```

#### POST `/plans`
```json
{
  "plan": {
    "title": "string (3-200)",                 // Required
    "description": "string (10-2000)",         // Required
    "topic": "string (2-200)",                 // Required
    "difficulty": "beginner|intermediate|advanced",  // Required
    "totalDurationWeeks": 12,                  // Required, 1-52
    "estimatedHoursPerWeek": 10,              // Required, 1-60
    "prerequisites": ["string"],               // Optional
    "outcomes": ["string"],                    // Required, min 1
    "weeks": [{...}],                          // Required, min 1
    "tags": ["string"],                        // Optional, max 20
    "metadata": {}                             // Optional
  },
  "status": "Active|Archived"                  // Optional
}
```

#### PATCH `/plans/:id`
```json
{
  "plan": {                                    // Optional
    "title": "string (3-200)",                 // Optional
    "description": "string (10-2000)",         // Optional
    "difficulty": "beginner|intermediate|advanced",  // Optional
    "estimatedHoursPerWeek": 15,              // Optional, 1-60
    "tags": ["string"]                         // Optional, max 20
  },
  "status": "Active|Archived"                  // Optional
}
```

---

### Progress

#### POST `/progress/:id`
```json
{
  "dayPath": "week-1-day-1",                  // Required, format: week-X-day-Y | YYYY-MM-DD | month-M-week-W-day-D
  "checklist": [true, false, true],           // Optional
  "sectionsDone": ["intro", "basics"],        // Optional
  "status": "not-started|in-progress|completed",  // Optional
  "timeSpent": 45,                            // Optional, minutes (0-1440)
  "notes": "string (max 5000)",               // Optional
  "completed": true                            // Optional
}
```

---

### Assessments

#### POST `/assessments` - MCQ Type
```json
{
  "planId": "ObjectId",                       // Required
  "dayPath": "week-1-day-1",                  // Required
  "type": "MCQ",                              // Required
  "payload": {
    "answers": [                              // Required, 1-100
      {
        "questionId": "string",               // Required
        "answer": 0,                          // Required, number | string | number[]
        "timeSpent": 30                       // Optional, seconds
      }
    ],
    "timeSpent": 300                          // Optional, total seconds
  }
}
```

#### POST `/assessments` - Coding Type
```json
{
  "planId": "ObjectId",                       // Required
  "dayPath": "week-1-day-1",                  // Required
  "type": "Coding",                           // Required
  "payload": {
    "codeSubmissions": [                      // Required, 1-20
      {
        "taskId": "string",                   // Required
        "code": "string (1-50000)",           // Required
        "language": "string",                 // Required
        "timeSpent": 600                      // Optional, seconds
      }
    ],
    "timeSpent": 1200,                        // Optional, total seconds
    "environment": "string"                   // Optional
  }
}
```

#### POST `/assessments` - Mixed Type
```json
{
  "planId": "ObjectId",                       // Required
  "dayPath": "week-1-day-1",                  // Required
  "type": "Mixed",                            // Required
  "payload": {
    "answers": [{...}],                       // Optional (MCQ answers)
    "codeSubmissions": [{...}],               // Optional (code submissions)
    "timeSpent": 1500                         // Optional
    // Must provide at least one: answers OR codeSubmissions
  }
}
```

#### POST `/assessments/:id/grade` (Admin)
```json
{
  "rubric": [                                 // Optional
    {
      "criterion": "string",                  // Required
      "pointsAwarded": 8,                     // Required, min 0
      "maxPoints": 10,                        // Required, > 0
      "feedback": "string (max 1000)"         // Optional
    }
  ],
  "aiFeedback": {                             // Optional
    "overall": "string (10-5000)",            // Required if provided
    "strengths": ["string"],                  // Required, max 20
    "improvements": ["string"],               // Required, max 20
    "suggestions": ["string"],                // Required, max 20
    "model": "string"                         // Optional
  },
  "manualScore": {                            // Optional
    "score": 85,                              // Required, min 0
    "maxScore": 100                           // Required, > 0
  }
}
```

#### POST `/assessments/:id/feedback`
```json
{
  "includeCodeReview": false,                 // Optional, default: false
  "detailLevel": "brief|detailed|comprehensive"  // Optional, default: "detailed"
}
```

---

## Query Parameters Reference

### Plans & Public Plans
| Parameter | Type | Default | Options/Description |
|-----------|------|---------|-------------------|
| `page` | string | "1" | Page number (1-10000) |
| `limit` | string | "10" | Items per page (1-100) |
| `status` | string | - | `Active` \| `Archived` |
| `topic` | string | - | Filter by topic |
| `difficulty` | string | - | `beginner` \| `intermediate` \| `advanced` |
| `tags` | string | - | Comma-separated tags |
| `sort` | string | "createdAt" | `createdAt` \| `updatedAt` \| `title` |
| `order` | string | "desc" | `asc` \| `desc` |

### Progress
| Parameter | Type | Description |
|-----------|------|-------------|
| `dayPath` | string | Optional specific day path |

### Assessments List
| Parameter | Type | Default | Options/Description |
|-----------|------|---------|-------------------|
| `page` | string | "1" | Page number |
| `limit` | string | "10" | Items per page (1-100) |
| `planId` | string | - | Filter by plan ObjectId |
| `dayKey` | string | - | Filter by day path |
| `type` | string | - | `MCQ` \| `Coding` \| `Mixed` |
| `minScore` | string | - | Minimum score (0-100) |
| `passed` | string | - | `"true"` \| `"false"` |
| `sort` | string | "submittedAt" | `submittedAt` \| `gradedAt` \| `score` |
| `order` | string | "desc" | `asc` \| `desc` |

### Assessment by ID
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `includeCorrectAnswers` | string | "false" | `"true"` \| `"false"` |

### Assessment Stats
| Parameter | Type | Default | Options/Description |
|-----------|------|---------|-------------------|
| `groupBy` | string | "week" | `day` \| `week` \| `type` |
| `startDate` | string | - | YYYY-MM-DD format |
| `endDate` | string | - | YYYY-MM-DD format |

---

## Headers Required

### All Protected Endpoints
```
Authorization: Bearer <firebase_id_token>
```

### All POST/PATCH/PUT Requests
```
Content-Type: application/json
Authorization: Bearer <firebase_id_token>  // If protected
```

---

## URL Parameters

| Endpoint Pattern | Parameter | Format | Description |
|-----------------|-----------|---------|-------------|
| `/auth/user/:firebaseUid` | `firebaseUid` | String | Firebase UID |
| `/plans/:id` | `id` | ObjectId | Plan MongoDB ID (24 hex chars) |
| `/progress/:id` | `id` | ObjectId | Plan MongoDB ID |
| `/progress/:id/reset` | `id` | ObjectId | Plan MongoDB ID |
| `/assessments/:id` | `id` | ObjectId | Assessment MongoDB ID |
| `/assessments/:id/grade` | `id` | ObjectId | Assessment MongoDB ID |
| `/assessments/:id/feedback` | `id` | ObjectId | Assessment MongoDB ID |
| `/assessments/stats/:planId` | `planId` | ObjectId | Plan MongoDB ID |

---

## Common Data Formats

### MongoDB ObjectId
```
507f1f77bcf86cd799439011
```
- 24 hexadecimal characters

### Day Path Formats
```
week-1-day-1           // Week-based
2024-01-15             // Date-based (YYYY-MM-DD)
month-1-week-1-day-1   // Month-week-day format
```

### Date Format
```
2024-01-15  // YYYY-MM-DD
```

### Timezone
```
"America/New_York"
"UTC"
"Europe/London"
```
- IANA timezone identifiers

---

## Rate Limiting

| Endpoint | Limit |
|----------|-------|
| General API (`/api/*`) | Configurable (env: `RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW_MS`) |
| AI Generation (`/api/v1/plans/generate`) | Special limit (env: `RATE_LIMIT_AI_MAX_REQUESTS`, `RATE_LIMIT_AI_WINDOW_MS`) |

---

## HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| 200 | OK | Successful GET, PATCH, POST |
| 201 | Created | Successful resource creation |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Validation error, invalid input |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |

---

## Error Response Format

```json
{
  "error": "Error message",
  "statusCode": 400,
  "details": {
    "field": "validation error"
  }
}
```

---

## Quick Start Examples

### 1. Authenticate User
```bash
curl -X POST http://localhost:3000/api/v1/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"idToken": "firebase_token_here"}'
```

### 2. Generate Learning Plan
```bash
curl -X POST http://localhost:3000/api/v1/plans/generate \
  -H "Authorization: Bearer <firebase_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "React.js",
    "currentSkillLevel": "beginner",
    "duration": {"value": 8, "unit": "weeks"},
    "hoursPerDay": 2,
    "daysPerWeek": 5
  }'
```

### 3. Get User Plans
```bash
curl -X GET "http://localhost:3000/api/v1/plans?page=1&limit=10" \
  -H "Authorization: Bearer <firebase_token>"
```

### 4. Update Progress
```bash
curl -X POST http://localhost:3000/api/v1/progress/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer <firebase_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "dayPath": "week-1-day-1",
    "status": "completed",
    "timeSpent": 45,
    "completed": true
  }'
```

### 5. Submit Assessment
```bash
curl -X POST http://localhost:3000/api/v1/assessments \
  -H "Authorization: Bearer <firebase_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "planId": "507f1f77bcf86cd799439011",
    "dayPath": "week-1-day-1",
    "type": "MCQ",
    "payload": {
      "answers": [
        {"questionId": "q1", "answer": 0},
        {"questionId": "q2", "answer": 2}
      ]
    }
  }'
```

---

**Last Updated:** October 2024  
**Total Endpoints:** 26

