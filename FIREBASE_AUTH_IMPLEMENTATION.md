# Firebase Authentication Implementation

## ✅ Status: Complete

Firebase Authentication has been implemented as the primary authentication method for the backend API.

---

## 🔥 Firebase Authentication Flow

### Client-Side (Frontend)
1. User authenticates with Firebase (email/password, Google, GitHub, etc.)
2. Firebase returns an ID token
3. Frontend sends the ID token to backend `/api/v1/auth/verify`
4. Backend verifies token and returns user data
5. Frontend stores token and uses it for subsequent requests

### Server-Side (Backend)
1. Receives Firebase ID token from client
2. Verifies token with Firebase Admin SDK
3. Creates or updates user in MongoDB
4. Returns user profile with preferences and stats
5. All protected routes require valid Firebase token in Authorization header

---

## 📦 Implementation Details

### Files Modified/Created

**Authentication Controllers:**
- `src/controllers/auth.controller.ts` - Firebase authentication endpoints
  - `verifyAndGetUser` - Verify Firebase token and sync user
  - `me` - Get current user profile
  - `getProfile` - Get user profile
  - `updateProfile` - Update user preferences/profile
  - `deleteAccount` - Delete user from Firebase & MongoDB
  - `logout` - Revoke Firebase refresh tokens
  - `setCustomClaims` - Admin: Set custom claims
  - `getUserByFirebaseUid` - Admin: Get user by Firebase UID

**Middleware:**
- `src/middleware/auth.ts` - Firebase token verification
  - `authenticate` - Verify Firebase token, auto-create user
  - `authorize` - Role-based access control
  - `optionalAuth` - Optional authentication for public routes

**Routes:**
- `src/routes/auth.routes.ts` - Authentication endpoints
  - `POST /api/v1/auth/verify` - Verify Firebase token
  - `GET /api/v1/auth/me` - Get current user
  - `GET /api/v1/auth/profile` - Get profile
  - `PATCH /api/v1/auth/profile` - Update profile
  - `POST /api/v1/auth/logout` - Logout
  - `DELETE /api/v1/auth/account` - Delete account
  - `POST /api/v1/auth/claims` (Admin) - Set custom claims
  - `GET /api/v1/auth/user/:firebaseUid` (Admin) - Get user

**Configuration:**
- `src/config/firebase.ts` - Firebase Admin SDK initialization
- `src/config/env.ts` - Environment variable validation
- `src/utils/firebase.ts` - Firebase utility functions

**Database:**
- `src/db/models/User.ts` - User model with Firebase UID
  - `firebaseUid` - Firebase user ID (unique, indexed)
  - `email` - User email
  - `name` - Display name
  - `preferences` - Learning preferences
  - `stats` - User statistics
  - `profile` - User profile (bio, avatar)

---

## 🔐 Environment Variables Required

```bash
# Firebase Configuration (Required)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

# Database
MONGO_URI=mongodb://localhost:27017/learning-path-db

# Server
NODE_ENV=development
PORT=3000
API_PREFIX=/api/v1

# CORS
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info
```

---

## 🚀 API Endpoints

### Public Endpoints

#### POST /api/v1/auth/verify
Verify Firebase ID token and get/create user in database.

**Request:**
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "firebaseUid": "firebase-uid-123",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "student",
      "timezone": "UTC",
      "preferences": {
        "language": "en",
        "learningStyle": "mixed",
        "dailyGoalMinutes": 60
      },
      "stats": {
        "streakDays": 0,
        "totalStudyMinutes": 0,
        "completedPlans": 0
      },
      "profile": {
        "avatar": "https://..."
      },
      "isEmailVerified": true
    }
  }
}
```

### Protected Endpoints (Require Firebase Token)

#### GET /api/v1/auth/me
Get current authenticated user profile.

**Headers:**
```
Authorization: Bearer <firebase-id-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "firebaseUid": "firebase-uid-123",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "student",
      "timezone": "America/New_York",
      "preferences": {...},
      "stats": {...},
      "profile": {...},
      "isEmailVerified": true,
      "isActive": true,
      "lastLoginAt": "2025-10-11T10:00:00.000Z",
      "createdAt": "2025-10-01T10:00:00.000Z",
      "updatedAt": "2025-10-11T10:00:00.000Z"
    }
  }
}
```

#### PATCH /api/v1/auth/profile
Update user profile.

**Headers:**
```
Authorization: Bearer <firebase-id-token>
```

**Request:**
```json
{
  "name": "Jane Doe",
  "timezone": "America/Los_Angeles",
  "profile": {
    "bio": "Learning enthusiast",
    "avatar": "https://example.com/avatar.jpg"
  },
  "preferences": {
    "dailyGoalMinutes": 90,
    "learningStyle": "visual",
    "notificationsEnabled": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {...}
  }
}
```

#### POST /api/v1/auth/logout
Revoke Firebase refresh tokens.

**Headers:**
```
Authorization: Bearer <firebase-id-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

#### DELETE /api/v1/auth/account
Delete user account from both Firebase and MongoDB.

**Headers:**
```
Authorization: Bearer <firebase-id-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Account deleted successfully"
  }
}
```

---

## 🛡️ Security Features

1. **Firebase Token Verification**
   - All tokens verified with Firebase Admin SDK
   - Expired tokens automatically rejected
   - Invalid tokens return 401 Unauthorized

2. **Auto User Creation**
   - Users automatically created in MongoDB on first auth
   - User data synced from Firebase profile
   - Last login timestamp updated

3. **Role-Based Access Control**
   - Admin routes protected with `authorize('admin')` middleware
   - Student/admin roles supported
   - Custom claims can be set via Firebase

4. **Account Management**
   - Users can update their profile
   - Users can delete their account
   - Firebase and MongoDB kept in sync

5. **Token Revocation**
   - Logout revokes Firebase refresh tokens
   - Forces re-authentication

---

## 🔄 Authentication Flow Diagram

```
┌─────────────┐
│   Client    │
│  (Frontend) │
└──────┬──────┘
       │
       │ 1. Authenticate with Firebase
       │    (Email/Password, Google, etc.)
       ▼
┌─────────────┐
│  Firebase   │
│    Auth     │
└──────┬──────┘
       │
       │ 2. Returns ID Token
       ▼
┌─────────────┐
│   Client    │
│  (Frontend) │
└──────┬──────┘
       │
       │ 3. POST /api/v1/auth/verify
       │    { idToken: "..." }
       ▼
┌─────────────┐
│   Backend   │
│     API     │
└──────┬──────┘
       │
       │ 4. Verify Token with Firebase Admin SDK
       ▼
┌─────────────┐
│  Firebase   │
│   Admin     │
└──────┬──────┘
       │
       │ 5. Token Valid
       ▼
┌─────────────┐
│   MongoDB   │
└──────┬──────┘
       │
       │ 6. Create/Update User
       ▼
┌─────────────┐
│   Backend   │
│     API     │
└──────┬──────┘
       │
       │ 7. Return User Profile
       ▼
┌─────────────┐
│   Client    │
│  (Frontend) │
└──────┬──────┘
       │
       │ 8. Store Token
       │    Use for subsequent requests
       │    (Authorization: Bearer <token>)
       ▼
    [Protected Routes]
```

---

## 🧪 Testing

To test Firebase authentication, you'll need:

1. **Firebase Project Setup:**
   - Create a Firebase project
   - Enable Authentication methods (Email/Password, Google, etc.)
   - Download service account key
   - Set environment variables

2. **Frontend Integration:**
   ```javascript
   import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
   
   // Authenticate with Firebase
   const auth = getAuth();
   const userCredential = await signInWithEmailAndPassword(auth, email, password);
   const idToken = await userCredential.user.getIdToken();
   
   // Verify with backend
   const response = await fetch('/api/v1/auth/verify', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ idToken })
   });
   
   const { user } = await response.json();
   
   // Use token for protected routes
   const profileResponse = await fetch('/api/v1/auth/me', {
     headers: { 'Authorization': `Bearer ${idToken}` }
   });
   ```

3. **Manual Testing with cURL:**
   ```bash
   # Get Firebase ID token from your Firebase project
   # Then test the endpoint
   curl -X POST http://localhost:3000/api/v1/auth/verify \
     -H "Content-Type: application/json" \
     -d '{"idToken": "your-firebase-token-here"}'
   
   # Use returned token for protected routes
   curl -X GET http://localhost:3000/api/v1/auth/me \
     -H "Authorization: Bearer your-firebase-token-here"
   ```

---

## ✅ Features Implemented

- ✅ Firebase token verification
- ✅ Auto user creation/update
- ✅ User profile management
- ✅ Role-based access control
- ✅ Token revocation on logout
- ✅ Account deletion
- ✅ Custom claims support (admin)
- ✅ Last login tracking
- ✅ User preferences & stats
- ✅ Profile customization
- ✅ Error handling & logging
- ✅ TypeScript type safety
- ✅ Zod request validation
- ✅ Environment variable validation

---

## 📖 Next Steps

1. **Frontend Integration:**
   - Implement Firebase SDK in frontend
   - Create login/signup UI
   - Handle token storage
   - Implement token refresh

2. **Additional Features:**
   - Email verification flow
   - Password reset flow
   - Social auth providers (Google, GitHub, etc.)
   - Two-factor authentication
   - Session management

3. **Testing:**
   - Unit tests for auth controller
   - Integration tests for auth flow
   - E2E tests with real Firebase

4. **Documentation:**
   - API documentation (Swagger/OpenAPI)
   - Frontend integration guide
   - Deployment guide

---

## 🎉 Summary

Firebase Authentication is now fully implemented and ready to use! The backend can:
- Verify Firebase ID tokens
- Auto-create users from Firebase data
- Manage user profiles and preferences
- Track user statistics
- Handle account deletion
- Support role-based access control

All protected routes require a valid Firebase ID token in the Authorization header.

