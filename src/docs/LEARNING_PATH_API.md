# Learning Path API Documentation

This document describes the Learning Path endpoints for retrieving learning paths, days, and overview information.

## Base URL
```
/api/learning-paths
```

## Authentication
All endpoints require authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 1. Get All Learning Paths

Returns all learning paths created by the authenticated user with essential information for displaying in a list or card view.

### Endpoint
```http
GET /api/learning-paths
```

### URL Parameters
None - returns all learning paths for the authenticated user

### Frontend Request Example
```javascript
const response = await fetch('/api/learning-paths', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### Response Structure
```json
{
  "success": true,
  "message": "Learning paths retrieved successfully",
  "data": {
    "count": 3,
    "learningPaths": [
      {
        "pathId": "507f1f77bcf86cd799439011",
        "title": "Full-Stack Web Development Mastery",
        "description": "Comprehensive path to becoming a full-stack developer",
        "goals": [
          "Master HTML, CSS, and JavaScript",
          "Build full-stack applications"
        ],
        "skills": ["HTML", "CSS", "JavaScript", "React", "Node.js"],
        "schedule": {
          "totalWeeks": 6,
          "daysPerWeek": 5,
          "hoursPerDay": 2,
          "startDate": "2025-10-01",
          "timezone": "Indian/Kolkata"
        },
        "progress": {
          "completionPercent": 25,
          "lastActivityId": "W2.D1",
          "totalDays": 30,
          "completedDays": 8,
          "inProgressDays": 1,
          "notStartedDays": 21
        },
        "generationInput": {
          "currentSkillLevel": "beginner",
          "learningDepth": "deep",
          "language": "en"
        },
        "createdAt": "2025-10-01T00:00:00.000Z",
        "updatedAt": "2025-10-12T10:30:00.000Z",
        "version": 1
      },
      {
        "pathId": "507f1f77bcf86cd799439012",
        "title": "Python Data Science",
        "description": "Learn data science with Python",
        "goals": ["Master pandas and numpy", "Build ML models"],
        "skills": ["Python", "Pandas", "NumPy"],
        "schedule": {
          "totalWeeks": 4,
          "daysPerWeek": 4,
          "hoursPerDay": 3,
          "startDate": "2025-09-15",
          "timezone": "Indian/Kolkata"
        },
        "progress": {
          "completionPercent": 0,
          "totalDays": 16,
          "completedDays": 0,
          "inProgressDays": 0,
          "notStartedDays": 16
        },
        "generationInput": {
          "currentSkillLevel": "intermediate",
          "learningDepth": "moderate",
          "language": "en"
        },
        "createdAt": "2025-09-15T00:00:00.000Z",
        "updatedAt": "2025-09-15T00:00:00.000Z",
        "version": 1
      }
    ]
  }
}
```

### Use Case
Perfect for:
- Dashboard showing all learning paths
- Learning path selection/browsing page
- Progress overview across multiple paths
- Learning path cards/list items

---

## 2. Get All Days (Serial Order)

Returns all days from day 1 to the last day across all weeks in serial order. Only includes essential information: title, description, and status.

### Endpoint
```http
GET /api/learning-paths/:pathId/days
```

### URL Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pathId` | string | Yes | The MongoDB ObjectId of the learning path |

### Frontend Request Example
```javascript
const pathId = "507f1f77bcf86cd799439011"; // Your learning path ID

const response = await fetch(`/api/learning-paths/${pathId}/days`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### Response Structure
```json
{
  "success": true,
  "message": "All days retrieved successfully",
  "data": {
    "pathId": "507f1f77bcf86cd799439011",
    "pathTitle": "Full-Stack Web Development Mastery",
    "totalDays": 42,
    "days": [
      {
        "serialDay": 1,
        "weekNumber": 1,
        "dayInWeek": 1,
        "title": "Day 1: Introduction to HTML",
        "description": "Learn the basics of HTML structure",
        "status": "completed",
        "dateISO": "2025-10-01"
      },
      {
        "serialDay": 2,
        "weekNumber": 1,
        "dayInWeek": 2,
        "title": "Day 2: HTML Forms and Semantic Tags",
        "description": "Deep dive into forms and semantic HTML",
        "status": "in-progress",
        "dateISO": "2025-10-02"
      },
      {
        "serialDay": 3,
        "weekNumber": 1,
        "dayInWeek": 3,
        "title": "Day 3: CSS Fundamentals",
        "description": "Introduction to styling with CSS",
        "status": "not-started",
        "dateISO": "2025-10-03"
      }
      // ... more days
    ]
  }
}
```

### Use Case
Perfect for:
- Displaying a list/timeline view of all days
- Progress tracking dashboards
- Quick navigation between days
- Calendar views

---

## 3. Get Detailed Day

Returns complete information for a specific day including mainContent, assessment, quiz questions, and all other details.

### Endpoint
```http
GET /api/learning-paths/:pathId/days/:weekNumber/:dayNumber
```

### URL Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pathId` | string | Yes | The MongoDB ObjectId of the learning path |
| `weekNumber` | number | Yes | Week number (1-based) |
| `dayNumber` | number | Yes | Day number within the week (1-based) |

### Frontend Request Example
```javascript
const pathId = "507f1f77bcf86cd799439011";
const weekNumber = 1;
const dayNumber = 2;

const response = await fetch(
  `/api/learning-paths/${pathId}/days/${weekNumber}/${dayNumber}`,
  {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }
);

const data = await response.json();
```

### Response Structure
```json
{
  "success": true,
  "message": "Day details retrieved successfully",
  "data": {
    "pathId": "507f1f77bcf86cd799439011",
    "pathTitle": "Full-Stack Web Development Mastery",
    "weekNumber": 1,
    "weekTitle": "Week 1: HTML & CSS Foundations",
    "weekDescription": "Build a strong foundation in HTML and CSS",
    "serialDay": 2,
    "day": {
      "day": 2,
      "title": "Day 2: HTML Forms and Semantic Tags",
      "description": "Deep dive into forms and semantic HTML",
      "status": "in-progress",
      "mainContent": "# HTML Forms and Semantic Tags\n\n## Introduction\n...",
      "assessment": "## Project: Build a Contact Form\n\nCreate a fully functional contact form...",
      "quiz": [
        {
          "question": "What is the purpose of the <form> tag?",
          "options": [
            {
              "optionId": "A",
              "text": "To create a form for user input"
            },
            {
              "optionId": "B",
              "text": "To style forms"
            },
            {
              "optionId": "C",
              "text": "To validate data"
            },
            {
              "optionId": "D",
              "text": "To submit data to a database"
            }
          ],
          "correctOptionIds": ["A"],
          "explanationMarkdown": "The <form> tag is used to create an HTML form for user input...",
          "difficulty": "beginner",
          "skills": ["HTML", "Forms"]
        }
      ],
      "capacityMinutes": 120,
      "dateISO": "2025-10-02"
    }
  }
}
```

### Use Case
Perfect for:
- Displaying detailed day content to users
- Showing learning materials (mainContent as markdown)
- Displaying assessments/projects
- Showing quiz questions for practice
- Detailed day view pages

---

## 4. Get Learning Path Overview

Returns an overview of the entire learning path with all weeks, their titles, descriptions, and summary statistics. Does not include individual day details.

### Endpoint
```http
GET /api/learning-paths/:pathId/overview
```

### URL Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pathId` | string | Yes | The MongoDB ObjectId of the learning path |

### Frontend Request Example
```javascript
const pathId = "507f1f77bcf86cd799439011";

const response = await fetch(`/api/learning-paths/${pathId}/overview`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
```

### Response Structure
```json
{
  "success": true,
  "message": "Overview retrieved successfully",
  "data": {
    "pathId": "507f1f77bcf86cd799439011",
    "title": "Full-Stack Web Development Mastery",
    "description": "Comprehensive path to becoming a full-stack developer",
    "goals": [
      "Master HTML, CSS, and JavaScript",
      "Build full-stack applications",
      "Deploy production-ready apps"
    ],
    "skills": [
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "Node.js",
      "MongoDB"
    ],
    "schedule": {
      "totalWeeks": 6,
      "daysPerWeek": 5,
      "hoursPerDay": 2,
      "startDate": "2025-10-01",
      "timezone": "Indian/Kolkata"
    },
    "progress": {
      "completionPercent": 15,
      "lastActivityId": "W1.D3",
      "totalDays": 30,
      "completedDays": 5
    },
    "weeks": [
      {
        "number": 1,
        "title": "Week 1: HTML & CSS Foundations",
        "description": "Build a strong foundation in HTML and CSS",
        "numberOfDays": 5,
        "daysCompleted": 2
      },
      {
        "number": 2,
        "title": "Week 2: JavaScript Basics",
        "description": "Learn JavaScript fundamentals",
        "numberOfDays": 5,
        "daysCompleted": 0
      },
      {
        "number": 3,
        "title": "Week 3: Advanced JavaScript",
        "description": "Dive deep into advanced JavaScript concepts",
        "numberOfDays": 5,
        "daysCompleted": 0
      }
      // ... more weeks
    ],
    "createdAt": "2025-10-01T00:00:00.000Z",
    "updatedAt": "2025-10-11T10:30:00.000Z"
  }
}
```

### Use Case
Perfect for:
- Dashboard overview page
- Learning path summary cards
- Progress visualization
- Week navigation menu
- Course outline view

---

## Error Responses

All endpoints follow the same error response structure:

### 400 Bad Request
```json
{
  "success": false,
  "message": "Invalid learning path ID"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "User not authenticated"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Learning path not found"
}
```

### 500 Server Error
```json
{
  "success": false,
  "message": "Failed to retrieve days"
}
```

---

## Frontend Integration Examples

### React/TypeScript Example

```typescript
// types.ts
interface LearningPathSummary {
  pathId: string;
  title: string;
  description: string;
  goals: string[];
  skills: string[];
  schedule: {
    totalWeeks: number;
    daysPerWeek: number;
    hoursPerDay: number;
    startDate?: string;
    timezone?: string;
  };
  progress: {
    completionPercent: number;
    lastActivityId?: string;
    totalDays: number;
    completedDays: number;
    inProgressDays: number;
    notStartedDays: number;
  };
  generationInput?: {
    currentSkillLevel: string;
    learningDepth: string;
    language: string;
  };
  createdAt: string;
  updatedAt: string;
  version?: number;
}

interface Day {
  serialDay: number;
  weekNumber: number;
  dayInWeek: number;
  title: string;
  description: string;
  status: 'not-started' | 'in-progress' | 'completed';
  dateISO?: string;
}

interface DetailedDay {
  day: number;
  title: string;
  description?: string;
  status: 'not-started' | 'in-progress' | 'completed';
  mainContent: string;
  assessment?: string;
  quiz?: QuizQuestion[];
  capacityMinutes?: number;
  dateISO?: string;
}

interface Week {
  number: number;
  title: string;
  description: string;
  numberOfDays: number;
  daysCompleted: number;
}

// api.ts
export const learningPathAPI = {
  getAllLearningPaths: async (): Promise<LearningPathSummary[]> => {
    const response = await fetch('/api/learning-paths', {
      headers: {
        'Authorization': `Bearer ${getToken()}`,
      }
    });
    const data = await response.json();
    return data.data.learningPaths;
  },

  getAllDays: async (pathId: string): Promise<Day[]> => {
    const response = await fetch(`/api/learning-paths/${pathId}/days`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`,
      }
    });
    const data = await response.json();
    return data.data.days;
  },

  getDetailedDay: async (
    pathId: string, 
    weekNumber: number, 
    dayNumber: number
  ): Promise<DetailedDay> => {
    const response = await fetch(
      `/api/learning-paths/${pathId}/days/${weekNumber}/${dayNumber}`,
      {
        headers: {
          'Authorization': `Bearer ${getToken()}`,
        }
      }
    );
    const data = await response.json();
    return data.data.day;
  },

  getOverview: async (pathId: string) => {
    const response = await fetch(`/api/learning-paths/${pathId}/overview`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`,
      }
    });
    const data = await response.json();
    return data.data;
  }
};
```

### Usage in Components

```typescript
// LearningPathsList.tsx
const LearningPathsList = () => {
  const [paths, setPaths] = useState<LearningPathSummary[]>([]);

  useEffect(() => {
    learningPathAPI.getAllLearningPaths().then(setPaths);
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {paths.map(path => (
        <LearningPathCard 
          key={path.pathId} 
          path={path}
          onClick={() => navigate(`/learning-paths/${path.pathId}`)}
        />
      ))}
    </div>
  );
};

// DaysList.tsx
const DaysList = ({ pathId }: { pathId: string }) => {
  const [days, setDays] = useState<Day[]>([]);

  useEffect(() => {
    learningPathAPI.getAllDays(pathId).then(setDays);
  }, [pathId]);

  return (
    <div>
      {days.map(day => (
        <DayCard key={day.serialDay} day={day} />
      ))}
    </div>
  );
};

// DayDetail.tsx
const DayDetail = ({ pathId, weekNumber, dayNumber }) => {
  const [day, setDay] = useState<DetailedDay | null>(null);

  useEffect(() => {
    learningPathAPI
      .getDetailedDay(pathId, weekNumber, dayNumber)
      .then(setDay);
  }, [pathId, weekNumber, dayNumber]);

  if (!day) return <Loading />;

  return (
    <div>
      <h1>{day.title}</h1>
      <ReactMarkdown>{day.mainContent}</ReactMarkdown>
      {day.quiz && <QuizComponent questions={day.quiz} />}
    </div>
  );
};

// Overview.tsx
const Overview = ({ pathId }) => {
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    learningPathAPI.getOverview(pathId).then(setOverview);
  }, [pathId]);

  return (
    <div>
      <h1>{overview?.title}</h1>
      <ProgressBar percent={overview?.progress.completionPercent} />
      {overview?.weeks.map(week => (
        <WeekCard key={week.number} week={week} />
      ))}
    </div>
  );
};
```

---

## Summary

### What Frontend Needs to Send:

1. **Get All Days**
   - URL param: `pathId` (string)
   - Headers: Authorization token

2. **Get Detailed Day**
   - URL params: `pathId` (string), `weekNumber` (number), `dayNumber` (number)
   - Headers: Authorization token

3. **Get Overview**
   - URL param: `pathId` (string)
   - Headers: Authorization token

### Key Points:
- All endpoints are **GET** requests
- All require **authentication** (JWT token)
- `pathId` must be a valid MongoDB ObjectId
- Week and day numbers are **1-based** (start from 1, not 0)
- All responses follow consistent structure with `success`, `message`, and `data` fields

