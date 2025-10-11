# API Endpoints Documentation

## Base URL
All endpoints are prefixed with: `/api/v1`

## Authentication
Most endpoints require authentication using Firebase ID Token in the Authorization header:
```
Authorization: Bearer <firebase_id_token>
```

---

## 📋 Table of Contents
1. [Health Check](#1-health-check)
2. [Authentication Endpoints](#2-authentication-endpoints)
3. [Learning Plans Endpoints](#3-learning-plans-endpoints)
4. [Progress Endpoints](#4-progress-endpoints)
5. [Assessment Endpoints](#5-assessment-endpoints)

---

## 1. Health Check

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/health` |
| **Authentication** | ❌ Not Required |
| **Description** | Check if the API is running |
| **Headers** | None |
| **Body** | None |
| **Query Params** | None |
| **Response** | `{ status: "ok", timestamp: "...", uptime: 123 }` |

---

## 2. Authentication Endpoints

### 2.1 Verify Firebase Token

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/auth/verify` |
| **Authentication** | ❌ Not Required |
| **Description** | Verify Firebase token and get/create user in MongoDB |
| **Headers** | `Content-Type: application/json` |
| **Query Params** | None |

**Request Body:**
```json
{
  "idToken": "firebase_id_token_here"  // Required, min 1 character
}
```

**Response:**
```json
{
  "user": {
    "_id": "...",
    "firebaseUid": "...",
    "email": "...",
    "name": "...",
    "role": "user"
  },
  "token": "jwt_token"
}
```

---

### 2.2 Get Current User (Me)

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/auth/me` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Get current user profile |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |

**Response:**
```json
{
  "user": {
    "_id": "...",
    "firebaseUid": "...",
    "email": "...",
    "name": "...",
    "role": "user",
    "profile": {...},
    "preferences": {...}
  }
}
```

---

### 2.3 Get Profile

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/auth/profile` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Get detailed user profile |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |

---

### 2.4 Update Profile

| Property | Value |
|----------|-------|
| **Endpoint** | `PATCH /api/v1/auth/profile` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Update user profile |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **Query Params** | None |

**Request Body (all fields optional):**
```json
{
  "name": "John Doe",                    // Optional, 2-100 characters
  "timezone": "America/New_York",        // Optional, valid IANA timezone
  "profile": {                           // Optional
    "bio": "Software developer...",      // Max 500 characters
    "avatar": "https://..."              // Valid URL
  },
  "preferences": {                       // Optional
    "language": "en",                    // 2-letter language code
    "resourcePreferences": ["video", "article"],  // Array of resource types
    "learningStyle": "visual",           // visual|auditory|reading|kinesthetic|mixed
    "dailyGoalMinutes": 60,             // Positive number
    "preferredStudyTime": "morning",     // String
    "notificationsEnabled": true,        // Boolean
    "weeklyGoalDays": 5                  // 1-7
  }
}
```

---

### 2.5 Logout

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/auth/logout` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Logout user and revoke Firebase tokens |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |

---

### 2.6 Delete Account

| Property | Value |
|----------|-------|
| **Endpoint** | `DELETE /api/v1/auth/account` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Delete user account from Firebase and MongoDB |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |

---

### 2.7 Set Custom Claims (Admin)

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/auth/claims` |
| **Authentication** | ✅ Required |
| **Authorization** | 🔒 Admin only |
| **Description** | Set custom claims for a user in Firebase |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **Query Params** | None |

**Request Body:**
```json
{
  "userId": "507f1f77bcf86cd799439011",  // Required, MongoDB ObjectId (24 hex chars)
  "claims": {                             // Required, object with custom claims
    "role": "admin",
    "customField": "value"
  }
}
```

---

### 2.8 Get User by Firebase UID (Admin)

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/auth/user/:firebaseUid` |
| **Authentication** | ✅ Required |
| **Authorization** | 🔒 Admin only |
| **Description** | Get user details by Firebase UID |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |
| **URL Params** | `firebaseUid` - Firebase UID (min 1 character) |

---

## 3. Learning Plans Endpoints

### 3.1 Generate AI Learning Plan

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/plans/generate` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Generate AI-powered learning path |
| **Rate Limit** | Special limit applies (configurable) |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **Query Params** | None |

**Request Body:**
```json
{
  "topic": "React.js",                         // Required, 2-200 chars
  "language": "en",                            // Optional, default: "en", 2-letter code
  "currentSkillLevel": "beginner",             // Required: beginner|intermediate|advanced
  "duration": {                                // Required
    "value": 12,                               // 1-365
    "unit": "weeks"                            // days|weeks|months
  },
  "hoursPerDay": 2,                           // Required, 0.5-12
  "daysPerWeek": 5,                           // Required, 1-7
  "resourcePreferences": ["video", "article"], // Optional, default: ["video","article","tutorial"]
  "depth": "moderate",                         // Optional: surface|moderate|deep
  "learningStyle": "visual",                   // Optional: visual|auditory|reading|kinesthetic|mixed
  "assessmentPreference": {                    // Optional
    "frequency": "weekly",                     // daily|weekly|end-of-module
    "types": ["MCQ", "Coding"],               // Array of: MCQ|Coding|Mixed
    "difficulty": "intermediate"               // beginner|intermediate|advanced
  },
  "constraints": {                             // Optional
    "avoidTopics": ["topic1"],
    "focusAreas": ["area1"],
    "skipBasics": false,
    "includeProjects": true,
    "realWorldExamples": true
  },
  "startDate": "2024-01-15",                  // Optional, YYYY-MM-DD format
  "timezone": "UTC",                          // Optional, default: "UTC"
  "prerequisites": ["JavaScript basics"],      // Optional, max 20 items
  "goals": ["Build a web app"],               // Optional, max 10 items
  "targetRole": "Frontend Developer"           // Optional, max 100 chars
}
```

---

### 3.2 Create Manual Learning Plan

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/plans` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Create a manual learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **Query Params** | None |

**Request Body:**
```json
{
  "plan": {
    "title": "My Custom Plan",                 // Required, 3-200 chars
    "description": "Detailed description...",  // Required, 10-2000 chars
    "topic": "Web Development",                // Required, 2-200 chars
    "difficulty": "intermediate",              // Required: beginner|intermediate|advanced
    "totalDurationWeeks": 12,                  // Required, 1-52
    "estimatedHoursPerWeek": 10,              // Required, 1-60
    "prerequisites": ["HTML", "CSS"],          // Optional array
    "outcomes": ["Build websites"],            // Required, min 1 item
    "weeks": [                                 // Required, min 1 week
      {
        "weekNumber": 1,
        "title": "Week 1",
        "days": [...]
      }
    ],
    "tags": ["web", "frontend"],              // Optional, max 20
    "metadata": {}                             // Optional object
  },
  "status": "Active"                           // Optional: Active|Archived
}
```

---

### 3.3 Get All User Plans

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/plans` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Get all learning plans for authenticated user |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | string | "1" | Page number (1-10000) |
| `limit` | string | "10" | Items per page (1-100) |
| `status` | string | - | Filter: Active\|Archived |
| `topic` | string | - | Filter by topic |
| `difficulty` | string | - | Filter: beginner\|intermediate\|advanced |
| `tags` | string | - | Comma-separated tags |
| `sort` | string | "createdAt" | Sort by: createdAt\|updatedAt\|title |
| `order` | string | "desc" | Order: asc\|desc |

**Example:**
```
GET /api/v1/plans?page=1&limit=10&status=Active&difficulty=intermediate&sort=createdAt&order=desc
```

---

### 3.4 Get Public Plans

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/plans/public` |
| **Authentication** | ⚠️ Optional |
| **Authorization** | Any user (authenticated or not) |
| **Description** | Get publicly available learning plans |
| **Headers** | `Authorization: Bearer <firebase_id_token>` (optional) |
| **Body** | None |

**Query Parameters:** (Same as Get All User Plans)

---

### 3.5 Get Plan by ID

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/plans/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner or public plan |
| **Description** | Get detailed plan by ID |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |
| **URL Params** | `id` - MongoDB ObjectId (24 hex characters) |

**Example:**
```
GET /api/v1/plans/507f1f77bcf86cd799439011
```

---

### 3.6 Update Plan

| Property | Value |
|----------|-------|
| **Endpoint** | `PATCH /api/v1/plans/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Update learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **URL Params** | `id` - MongoDB ObjectId (24 hex characters) |
| **Query Params** | None |

**Request Body (all fields optional):**
```json
{
  "plan": {
    "title": "Updated Title",                 // Optional, 3-200 chars
    "description": "Updated description...",  // Optional, 10-2000 chars
    "difficulty": "advanced",                 // Optional: beginner|intermediate|advanced
    "estimatedHoursPerWeek": 15,             // Optional, 1-60
    "tags": ["updated", "tags"]              // Optional, max 20
  },
  "status": "Archived"                        // Optional: Active|Archived
}
```

---

### 3.7 Delete Plan

| Property | Value |
|----------|-------|
| **Endpoint** | `DELETE /api/v1/plans/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Delete learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |
| **URL Params** | `id` - MongoDB ObjectId (24 hex characters) |

---

## 4. Progress Endpoints

### 4.1 Get All Progress

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/progress` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Get progress for all user's learning plans |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |

---

### 4.2 Get Progress for Plan

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/progress/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Get progress for a specific learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **URL Params** | `id` - Plan MongoDB ObjectId (24 hex characters) |

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `dayPath` | string | Optional, specific day path to get progress for |

**Example:**
```
GET /api/v1/progress/507f1f77bcf86cd799439011?dayPath=week-1-day-1
```

---

### 4.3 Update Progress

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/progress/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Update progress for a specific day |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **URL Params** | `id` - Plan MongoDB ObjectId (24 hex characters) |
| **Query Params** | None |

**Request Body:**
```json
{
  "dayPath": "week-1-day-1",              // Required, format: week-X-day-Y or YYYY-MM-DD or month-M-week-W-day-D
  "checklist": [true, false, true],       // Optional, array of booleans
  "sectionsDone": ["intro", "basics"],    // Optional, array of section names
  "status": "in-progress",                // Optional: not-started|in-progress|completed
  "timeSpent": 45,                        // Optional, minutes (0-1440)
  "notes": "Completed the intro...",      // Optional, max 5000 chars
  "completed": true                        // Optional, boolean
}
```

---

### 4.4 Reset Progress

| Property | Value |
|----------|-------|
| **Endpoint** | `DELETE /api/v1/progress/:id/reset` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Reset all progress for a learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **Query Params** | None |
| **URL Params** | `id` - Plan MongoDB ObjectId (24 hex characters) |

---

## 5. Assessment Endpoints

### 5.1 Submit Assessment

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/assessments` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Submit an assessment for grading |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **Query Params** | None |

**Request Body:**

**For MCQ Assessment:**
```json
{
  "planId": "507f1f77bcf86cd799439011",     // Required, MongoDB ObjectId
  "dayPath": "week-1-day-1",                // Required, format: week-X-day-Y or YYYY-MM-DD or month-M-week-W-day-D
  "type": "MCQ",                            // Required: MCQ|Coding|Mixed
  "payload": {
    "answers": [                            // Required for MCQ, 1-100 answers
      {
        "questionId": "q1",                 // Required
        "answer": 0,                        // Required, can be: number (index) | string | array of numbers
        "timeSpent": 30                     // Optional, seconds
      }
    ],
    "timeSpent": 300                        // Optional, total seconds
  }
}
```

**For Coding Assessment:**
```json
{
  "planId": "507f1f77bcf86cd799439011",
  "dayPath": "week-1-day-1",
  "type": "Coding",
  "payload": {
    "codeSubmissions": [                    // Required for Coding, 1-20 submissions
      {
        "taskId": "task1",                  // Required
        "code": "console.log('hello');",    // Required, 1-50000 chars
        "language": "javascript",           // Required
        "timeSpent": 600                    // Optional, seconds
      }
    ],
    "timeSpent": 1200,                      // Optional, total seconds
    "environment": "node 18"                // Optional
  }
}
```

**For Mixed Assessment:**
```json
{
  "planId": "507f1f77bcf86cd799439011",
  "dayPath": "week-1-day-1",
  "type": "Mixed",
  "payload": {
    "answers": [...],                       // Optional, MCQ answers
    "codeSubmissions": [...],               // Optional, code submissions
    "timeSpent": 1500                       // Optional, total seconds
    // Note: Must provide at least one of answers or codeSubmissions
  }
}
```

---

### 5.2 Get All Assessments

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/assessments` |
| **Authentication** | ✅ Required |
| **Authorization** | Any authenticated user |
| **Description** | Get all assessments for authenticated user |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | string | "1" | Page number |
| `limit` | string | "10" | Items per page (1-100) |
| `planId` | string | - | Filter by plan ObjectId |
| `dayKey` | string | - | Filter by day path |
| `type` | string | - | Filter by type: MCQ\|Coding\|Mixed |
| `minScore` | string | - | Minimum score (0-100) |
| `passed` | string | - | Filter: "true"\|"false" |
| `sort` | string | "submittedAt" | Sort by: submittedAt\|gradedAt\|score |
| `order` | string | "desc" | Order: asc\|desc |

**Example:**
```
GET /api/v1/assessments?page=1&limit=10&planId=507f1f77bcf86cd799439011&type=MCQ&minScore=70&passed=true&sort=submittedAt&order=desc
```

---

### 5.3 Get Assessment by ID

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/assessments/:id` |
| **Authentication** | ✅ Required |
| **Authorization** | Assessment owner only |
| **Description** | Get detailed assessment by ID |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **URL Params** | `id` - Assessment MongoDB ObjectId (24 hex characters) |

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `includeCorrectAnswers` | string | "false" | Include correct answers: "true"\|"false" |

**Example:**
```
GET /api/v1/assessments/507f1f77bcf86cd799439011?includeCorrectAnswers=true
```

---

### 5.4 Grade Assessment (Admin)

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/assessments/:id/grade` |
| **Authentication** | ✅ Required |
| **Authorization** | 🔒 Admin only |
| **Description** | Manually grade an assessment |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **URL Params** | `id` - Assessment MongoDB ObjectId (24 hex characters) |
| **Query Params** | None |

**Request Body (all fields optional):**
```json
{
  "rubric": [                                // Optional, min 1 criterion if provided
    {
      "criterion": "Code Quality",           // Required
      "pointsAwarded": 8,                    // Required, min 0
      "maxPoints": 10,                       // Required, positive number
      "feedback": "Good structure..."        // Optional, max 1000 chars
    }
  ],
  "aiFeedback": {                            // Optional
    "overall": "Great work overall...",      // Required if provided, 10-5000 chars
    "strengths": ["Good logic"],             // Required, max 20 items
    "improvements": ["Add comments"],        // Required, max 20 items
    "suggestions": ["Try using..."],         // Required, max 20 items
    "model": "gpt-4"                         // Optional
  },
  "manualScore": {                           // Optional
    "score": 85,                             // Required if provided, min 0
    "maxScore": 100                          // Required, positive number
  }
}
```

---

### 5.5 Generate AI Feedback

| Property | Value |
|----------|-------|
| **Endpoint** | `POST /api/v1/assessments/:id/feedback` |
| **Authentication** | ✅ Required |
| **Authorization** | Assessment owner only |
| **Description** | Generate AI-powered feedback for assessment |
| **Headers** | `Authorization: Bearer <firebase_id_token>`<br>`Content-Type: application/json` |
| **URL Params** | `id` - Assessment MongoDB ObjectId (24 hex characters) |
| **Query Params** | None |

**Request Body (all fields optional):**
```json
{
  "includeCodeReview": false,               // Optional, default: false
  "detailLevel": "detailed"                 // Optional, default: "detailed": brief|detailed|comprehensive
}
```

---

### 5.6 Get Assessment Statistics

| Property | Value |
|----------|-------|
| **Endpoint** | `GET /api/v1/assessments/stats/:planId` |
| **Authentication** | ✅ Required |
| **Authorization** | Plan owner only |
| **Description** | Get statistics for assessments in a learning plan |
| **Headers** | `Authorization: Bearer <firebase_id_token>` |
| **Body** | None |
| **URL Params** | `planId` - Plan MongoDB ObjectId (24 hex characters) |

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `groupBy` | string | "week" | Group by: day\|week\|type |
| `startDate` | string | - | Filter from date (YYYY-MM-DD) |
| `endDate` | string | - | Filter to date (YYYY-MM-DD) |

**Example:**
```
GET /api/v1/assessments/stats/507f1f77bcf86cd799439011?groupBy=week&startDate=2024-01-01&endDate=2024-03-31
```

---

## 📊 Summary

| Category | Number of Endpoints |
|----------|---------------------|
| Health Check | 1 |
| Authentication | 8 |
| Learning Plans | 7 |
| Progress | 4 |
| Assessments | 6 |
| **TOTAL** | **26** |

---

## 🔐 Security Features

1. **Firebase Authentication**: All protected endpoints require valid Firebase ID token
2. **Role-Based Access Control (RBAC)**: Admin endpoints require admin role
3. **Rate Limiting**: 
   - General API: Configurable limit per IP
   - AI Generation: Special stricter limit for `/api/v1/plans/generate`
4. **CORS**: Strict origin checking
5. **Input Validation**: All inputs validated using Zod schemas
6. **Helmet**: Security headers enabled
7. **Request Size Limits**: Body size limited to 10MB

---

## 📝 Common Patterns

### MongoDB ObjectId Format
All ID parameters must be 24 hexadecimal characters:
```
507f1f77bcf86cd799439011
```

### Day Path Formats
Day paths can be in one of three formats:
- `week-X-day-Y` (e.g., `week-1-day-1`)
- `YYYY-MM-DD` (e.g., `2024-01-15`)
- `month-M-week-W-day-D` (e.g., `month-1-week-1-day-1`)

### Pagination
Most list endpoints support pagination:
- `page`: Page number (default: 1, max: 10000)
- `limit`: Items per page (default: 10, max: 100)
- `sort`: Field to sort by
- `order`: `asc` or `desc`

### Error Responses
All errors follow this format:
```json
{
  "error": "Error message",
  "statusCode": 400,
  "details": {...}  // Optional additional info
}
```

Common HTTP Status Codes:
- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Validation error
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

---

## 🚀 Example Workflow

### 1. User Authentication
```bash
# Frontend authenticates with Firebase, gets ID token
# Verify token with backend
POST /api/v1/auth/verify
Body: { "idToken": "firebase_token_here" }
```

### 2. Generate Learning Plan
```bash
POST /api/v1/plans/generate
Headers: Authorization: Bearer <firebase_token>
Body: {
  "topic": "React.js",
  "currentSkillLevel": "beginner",
  "duration": { "value": 8, "unit": "weeks" },
  "hoursPerDay": 2,
  "daysPerWeek": 5,
  "resourcePreferences": ["video", "tutorial"]
}
```

### 3. Get All Plans
```bash
GET /api/v1/plans?page=1&limit=10&status=Active
Headers: Authorization: Bearer <firebase_token>
```

### 4. Update Progress
```bash
POST /api/v1/progress/507f1f77bcf86cd799439011
Headers: Authorization: Bearer <firebase_token>
Body: {
  "dayPath": "week-1-day-1",
  "status": "completed",
  "timeSpent": 45,
  "completed": true
}
```

### 5. Submit Assessment
```bash
POST /api/v1/assessments
Headers: Authorization: Bearer <firebase_token>
Body: {
  "planId": "507f1f77bcf86cd799439011",
  "dayPath": "week-1-day-1",
  "type": "MCQ",
  "payload": {
    "answers": [
      { "questionId": "q1", "answer": 0 },
      { "questionId": "q2", "answer": 2 }
    ]
  }
}
```

### 6. Get Assessment Results
```bash
GET /api/v1/assessments/507f1f77bcf86cd799439012
Headers: Authorization: Bearer <firebase_token>
```

---

## 📞 Support

For issues or questions, please refer to the project documentation or contact the development team.

**Last Updated:** October 2024  
**API Version:** 1.0

