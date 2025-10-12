# Learning Path API - Quick Reference

## 🚀 Endpoints Summary

### 1️⃣ Get All Learning Paths
```
GET /api/learning-paths
```
**Returns:** All learning paths with title, description, progress, schedule  
**Use for:** Dashboard, learning path selection page, browse all paths

---

### 2️⃣ Get All Days (Serial List)
```
GET /api/learning-paths/:pathId/days
```
**Returns:** All days in order with title, description, status  
**Use for:** Timeline views, progress tracking, navigation lists

---

### 3️⃣ Get Detailed Day
```
GET /api/learning-paths/:pathId/days/:weekNumber/:dayNumber
```
**Returns:** Complete day object with content, assessment, quiz  
**Use for:** Day detail pages, learning content display

---

### 4️⃣ Get Overview
```
GET /api/learning-paths/:pathId/overview
```
**Returns:** Learning path summary with all weeks (no day details)  
**Use for:** Dashboard, course outline, week navigation

---

## 📤 What to Send from Frontend

### All Endpoints Require:
- **Authorization Header:** `Bearer <token>`
- **Content-Type:** `application/json`

### URL Parameters:

| Endpoint | Required Parameters | Example |
|----------|-------------------|---------|
| Get All Learning Paths | None (uses authenticated user) | - |
| Get All Days | `pathId` | `507f1f77bcf86cd799439011` |
| Get Detailed Day | `pathId`, `weekNumber`, `dayNumber` | `507f1f77bcf86cd799439011`, `1`, `2` |
| Get Overview | `pathId` | `507f1f77bcf86cd799439011` |

---

## 📥 What You Get Back

### 1. Get All Learning Paths Response
```javascript
{
  count: 3,
  learningPaths: [
    {
      pathId: "507f1f77bcf86cd799439011",
      title: "Full-Stack Web Development",
      description: "Comprehensive path...",
      goals: ["Master HTML", "Build apps"],
      skills: ["HTML", "CSS", "JavaScript", "React", "Node.js"],
      schedule: {
        totalWeeks: 6,
        daysPerWeek: 5,
        hoursPerDay: 2,
        startDate: "2025-10-01",
        timezone: "Indian/Kolkata"
      },
      progress: {
        completionPercent: 25,
        lastActivityId: "W2.D1",
        totalDays: 30,
        completedDays: 8,
        inProgressDays: 1,
        notStartedDays: 21
      },
      generationInput: {
        currentSkillLevel: "beginner",
        learningDepth: "deep",
        language: "en"
      },
      createdAt: "2025-10-01T00:00:00.000Z",
      updatedAt: "2025-10-12T10:30:00.000Z",
      version: 1
    },
    // ... more paths
  ]
}
```

### 2. Get All Days Response
```javascript
{
  pathId: "...",
  pathTitle: "...",
  totalDays: 42,
  days: [
    {
      serialDay: 1,      // Overall day number (1 to totalDays)
      weekNumber: 1,     // Which week this day belongs to
      dayInWeek: 1,      // Day number within that week
      title: "...",
      description: "...",
      status: "not-started" | "in-progress" | "completed",
      dateISO: "2025-10-01"
    },
    // ... more days
  ]
}
```

### 3. Get Detailed Day Response
```javascript
{
  pathId: "...",
  pathTitle: "...",
  weekNumber: 1,
  weekTitle: "...",
  weekDescription: "...",
  serialDay: 2,
  day: {
    day: 2,
    title: "...",
    description: "...",
    status: "in-progress",
    mainContent: "# Markdown content here...",
    assessment: "## Project description...",
    quiz: [
      {
        question: "...",
        options: [{optionId: "A", text: "..."}],
        correctOptionIds: ["A"],
        explanationMarkdown: "...",
        difficulty: "beginner",
        skills: ["HTML"]
      }
    ],
    capacityMinutes: 120,
    dateISO: "2025-10-02"
  }
}
```

### 4. Get Overview Response
```javascript
{
  pathId: "...",
  title: "...",
  description: "...",
  goals: ["...", "..."],
  skills: ["...", "..."],
  schedule: {
    totalWeeks: 6,
    daysPerWeek: 5,
    hoursPerDay: 2,
    startDate: "2025-10-01",
    timezone: "Indian/Kolkata"
  },
  progress: {
    completionPercent: 15,
    lastActivityId: "W1.D3",
    totalDays: 30,
    completedDays: 5
  },
  weeks: [
    {
      number: 1,
      title: "...",
      description: "...",
      numberOfDays: 5,
      daysCompleted: 2
    },
    // ... more weeks
  ],
  createdAt: "...",
  updatedAt: "..."
}
```

---

## 💡 Common Use Cases

### Display All Learning Paths
```javascript
const { learningPaths } = await fetch('/api/learning-paths');
learningPaths.map(path => <PathCard key={path.pathId} {...path} />);
```

### Display All Days in a List
```javascript
const { days } = await fetch(`/api/learning-paths/${pathId}/days`);
days.map(day => <DayCard key={day.serialDay} {...day} />);
```

### Show Day Content
```javascript
const { day } = await fetch(
  `/api/learning-paths/${pathId}/days/${weekNum}/${dayNum}`
);
return <ReactMarkdown>{day.mainContent}</ReactMarkdown>;
```

### Show Course Overview
```javascript
const overview = await fetch(`/api/learning-paths/${pathId}/overview`);
overview.weeks.map(week => <WeekCard {...week} />);
```

---

## ⚠️ Important Notes

1. **Authentication Required:** All endpoints need JWT token
2. **Week/Day Numbers:** Start from 1 (not 0)
3. **PathId Format:** Must be valid MongoDB ObjectId
4. **Status Values:** `"not-started"`, `"in-progress"`, `"completed"`
5. **Content Format:** `mainContent` and `assessment` are in Markdown format

---

## 🔗 Route Priority

The routes are ordered correctly to avoid conflicts:
1. `/api/learning-paths/` - Get all paths (GET)
2. `/api/learning-paths/generate` - Generate new path (POST)
3. `/api/learning-paths/:pathId/overview` - Specific path
4. `/api/learning-paths/:pathId/days/:weekNumber/:dayNumber` - Most specific
5. `/api/learning-paths/:pathId/days` - Less specific

---

## 🎯 Quick Test Commands

```bash
# Get all learning paths
curl -X GET "http://localhost:3000/api/learning-paths" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get all days
curl -X GET "http://localhost:3000/api/learning-paths/507f1f77bcf86cd799439011/days" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get detailed day
curl -X GET "http://localhost:3000/api/learning-paths/507f1f77bcf86cd799439011/days/1/2" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get overview
curl -X GET "http://localhost:3000/api/learning-paths/507f1f77bcf86cd799439011/overview" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

**Need more details?** Check `/src/docs/LEARNING_PATH_API.md` for full documentation with examples.

