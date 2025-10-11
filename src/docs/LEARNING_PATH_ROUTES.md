# Learning Path API Routes Documentation

This document describes the four API routes for learning path generation and retrieval.

## Base URL
All routes are prefixed with `/api/learning-paths`

---

## 1. Generate Roadmap

**Endpoint:** `POST /api/learning-paths/generate`

**Authentication:** Required (Bearer Token)

**Description:** Generates a personalized learning roadmap based on user preferences and requirements.

### Request Body

```json
{
  "field": "Python Programming",
  "currentSkillLevel": "beginner",
  "currentLevel": "I know basic programming concepts",
  "learningDepth": "moderate",
  "language": "en",
  "totalWeeks": 6,
  "hoursPerDay": 2,
  "daysPerWeek": 5,
  "resourcePreferences": [
    "youtube-videos",
    "tutorials",
    "online-courses",
    "hands-on-projects",
    "documentation"
  ],
  "startDate": "2025-01-01",
  "timezone": "America/New_York",
  "goals": [
    "Build web applications",
    "Understand data structures",
    "Master Python fundamentals"
  ]
}
```

### Field Descriptions

| Field | Type | Required | Allowed Values | Description |
|-------|------|----------|----------------|-------------|
| `field` | string | Yes | 2-200 chars | The subject/field to learn (e.g., "Python Programming", "Web Development") |
| `currentSkillLevel` | string | Yes | "beginner", "intermediate", "advanced" | Current skill level in the field |
| `currentLevel` | string | No | 2-500 chars | Detailed description of current knowledge |
| `learningDepth` | string | No (default: "moderate") | "surface", "moderate", "deep" | How deep to go into the topic |
| `language` | string | No (default: "en") | 2-char ISO code | Preferred language for content |
| `totalWeeks` | number | Yes | 1-12 | Total duration in months |
| `hoursPerDay` | number | Yes | 0.5-12 | Hours available per day |
| `daysPerWeek` | number | Yes | 1-7 | Days available per week |
| `resourcePreferences` | array | Yes | 1-11 items | Preferred types of learning resources |
| `startDate` | string | No | YYYY-MM-DD | When to start the learning path |
| `timezone` | string | No (default: "UTC") | Valid timezone | User timezone for scheduling |
| `goals` | array | No | Max 10 strings | Specific learning goals |

### Resource Preference Options

- `youtube-videos`
- `tutorials`
- `online-courses`
- `books`
- `documentation`
- `interactive-coding`
- `podcasts`
- `mentorship`
- `community-forums`
- `lectures`
- `hands-on-projects`

### Response

**Status Code:** `201 Created`

```json
{
  "status": "success",
  "message": "Learning roadmap generated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "userId": "507f191e810c19729de860ea",
    "title": "Python Programming Learning Path",
    "description": "A comprehensive 6-month learning path for Python Programming tailored to beginner level",
    "plan": [
      {
        "number": 1,
        "title": "Week 1: Python Basics",
        "description": "Introduction to Python fundamentals",
        "daysPlan": [
          {
            "day": 1,
            "title": "Day 1: Getting Started with Python",
            "status": "not-started",
            "description": "Install Python and setup environment",
            "mainContent": "...",
            "assessment": "...",
            "quiz": [],
            "capacityMinutes": 120
          }
        ]
      }
    ],
    "schedule": {
      "totalWeeks": 6,
      "daysPerWeek": 5,
      "hoursPerDay": 2,
      "startDate": "2025-01-01",
      "timezone": "America/New_York"
    },
    "goals": ["Build web applications", "Understand data structures"],
    "skills": ["Python", "Programming", "Problem Solving"],
    "createdAt": "2025-10-11T10:00:00.000Z",
    "updatedAt": "2025-10-11T10:00:00.000Z"
  }
}
```

**Note:** The AI implementation will generate the actual plan content. Currently, a placeholder is returned.

---

## 2. Get All Days

**Endpoint:** `GET /api/learning-paths/:id/days`

**Authentication:** Required (Bearer Token)

**Description:** Retrieves all days from a learning path with title, description, and status.

### URL Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | MongoDB ObjectId of the learning path |

### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `status` | string | No | - | Filter by status: "not-started", "in-progress", "completed" |
| `page` | number | No | 1 | Page number for pagination |
| `limit` | number | No | 50 | Items per page (max 100) |

### Example Request

```
GET /api/learning-paths/507f1f77bcf86cd799439011/days?status=not-started&page=1&limit=20
```

### Response

**Status Code:** `200 OK`

```json
{
  "status": "success",
  "data": [
    {
      "weekNumber": 1,
      "weekTitle": "Week 1: Python Basics",
      "day": 1,
      "title": "Day 1: Getting Started with Python",
      "description": "Install Python and setup environment",
      "status": "not-started",
      "dateISO": "2025-01-01",
      "capacityMinutes": 120
    },
    {
      "weekNumber": 1,
      "weekTitle": "Week 1: Python Basics",
      "day": 2,
      "title": "Day 2: Variables and Data Types",
      "description": "Learn about Python variables and basic data types",
      "status": "not-started",
      "dateISO": "2025-01-02",
      "capacityMinutes": 120
    }
  ],
  "pagination": {
    "total": 120,
    "page": 1,
    "limit": 20,
    "totalPages": 6
  }
}
```

---

## 3. Get Day Details

**Endpoint:** `GET /api/learning-paths/:id/days/:weekNumber/:dayNumber`

**Authentication:** Required (Bearer Token)

**Description:** Retrieves complete details for a specific day including content, assessments, and quizzes.

### URL Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | MongoDB ObjectId of the learning path |
| `weekNumber` | number | Yes | Week number (1-52) |
| `dayNumber` | number | Yes | Day number within the week (1-7) |

### Example Request

```
GET /api/learning-paths/507f1f77bcf86cd799439011/days/1/1
```

### Response

**Status Code:** `200 OK`

```json
{
  "status": "success",
  "data": {
    "weekNumber": 1,
    "weekTitle": "Week 1: Python Basics",
    "weekDescription": "Introduction to Python fundamentals",
    "day": 1,
    "title": "Day 1: Getting Started with Python",
    "description": "Install Python and setup environment",
    "status": "not-started",
    "mainContent": "# Getting Started with Python\n\n## Installation\n\n...",
    "assessment": "## Project: Hello World\n\nCreate your first Python program...",
    "quiz": [
      {
        "question": "What is Python?",
        "options": [
          { "optionId": "A", "text": "A programming language" },
          { "optionId": "B", "text": "A snake" },
          { "optionId": "C", "text": "A framework" },
          { "optionId": "D", "text": "A database" }
        ],
        "correctOptionIds": ["A"],
        "explanationMarkdown": "Python is a high-level programming language...",
        "difficulty": "beginner",
        "skills": ["Python Basics"]
      }
    ],
    "capacityMinutes": 120,
    "dateISO": "2025-01-01"
  }
}
```

---

## 4. Get Overview

**Endpoint:** `GET /api/learning-paths/:id/overview`

**Authentication:** Required (Bearer Token)

**Description:** Retrieves an overview of the learning path with weeks grouped by months, including titles and descriptions.

### URL Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | MongoDB ObjectId of the learning path |

### Example Request

```
GET /api/learning-paths/507f1f77bcf86cd799439011/overview
```

### Response

**Status Code:** `200 OK`

```json
{
  "status": "success",
  "data": {
    "title": "Python Programming Learning Path",
    "description": "A comprehensive 6-month learning path for Python Programming",
    "schedule": {
      "totalWeeks": 6,
      "daysPerWeek": 5,
      "hoursPerDay": 2,
      "startDate": "2025-01-01",
      "timezone": "America/New_York"
    },
    "totalWeeks": 24,
    "monthsBreakdown": [
      {
        "month": 1,
        "monthName": "January",
        "weeks": [
          {
            "weekNumber": 1,
            "title": "Week 1: Python Basics",
            "description": "Introduction to Python fundamentals",
            "totalDays": 5
          },
          {
            "weekNumber": 2,
            "title": "Week 2: Control Flow",
            "description": "Learn about if statements and loops",
            "totalDays": 5
          },
          {
            "weekNumber": 3,
            "title": "Week 3: Functions",
            "description": "Master Python functions",
            "totalDays": 5
          },
          {
            "weekNumber": 4,
            "title": "Week 4: Data Structures",
            "description": "Lists, tuples, and dictionaries",
            "totalDays": 5
          }
        ]
      },
      {
        "month": 2,
        "monthName": "February",
        "weeks": [
          {
            "weekNumber": 5,
            "title": "Week 5: OOP Basics",
            "description": "Introduction to Object-Oriented Programming",
            "totalDays": 5
          }
        ]
      }
    ]
  }
}
```

---

## Error Responses

All routes return standard error responses:

### 400 Bad Request
```json
{
  "status": "error",
  "message": "Validation error",
  "errors": [
    {
      "field": "totalWeeks",
      "message": "Minimum 1 month"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "status": "error",
  "message": "User not authenticated"
}
```

### 404 Not Found
```json
{
  "status": "error",
  "message": "Learning path not found"
}
```

### 500 Internal Server Error
```json
{
  "status": "error",
  "message": "Failed to generate roadmap"
}
```

---

## Implementation Notes

### AI Integration Point

In the `generateRoadmap` controller function, there is a comment:

```typescript
// TODO: AI IMPLEMENTATION HERE
// This is where the AI will:
// 1. Take all the user inputs (field, currentSkillLevel, learningDepth, etc.)
// 2. Generate a comprehensive learning roadmap with:
//    - Weeks with appropriate titles and descriptions
//    - Daily plans with content, assessments, quizzes
//    - Proper scheduling based on totalWeeks, hoursPerDay, daysPerWeek
// 3. Format the response according to the LearningPath model schema
```

This is where you should implement the AI logic to generate the actual learning content.

### File Structure

```
backend/src/
├── controllers/
│   └── learningPath.controller.ts    # All four controller functions
├── routes/
│   ├── learningPath.routes.ts        # Route definitions
│   └── index.ts                       # Updated with learning path routes
├── schemas/
│   └── learningPath.ts                # Zod validation schemas
└── db/models/
    └── LearningPath.ts                # Existing model (not modified)
```

### Authentication

All routes require authentication using the `authenticate` middleware. Include a valid JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Validation

All routes use Zod schemas for input validation through the `validate` middleware. Invalid requests will receive a 400 Bad Request response with detailed error messages.

