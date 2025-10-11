# Refactored Authentication Endpoints Documentation

## Overview
This document describes the **6 simplified authentication endpoints** for the application.

## Base URL
All endpoints are prefixed with: `/api/v1/auth`

---

## 🔑 Authentication Endpoints Summary

| # | Method | Endpoint | Auth Required | Description |
|---|--------|----------|---------------|-------------|
| 1 | POST | `/auth/register` | 🔓 No (Firebase token in header) | Register new user |
| 2 | POST | `/auth/login` | ✅ Yes | Login existing user |
| 3 | POST | `/auth/google` | 🔓 No (Firebase token in header) | Google OAuth (login/signup) |
| 4 | GET | `/auth/user` | ✅ Yes | Get user details |
| 5 | PATCH | `/auth/user` | ✅ Yes | Update user details |
| 6 | DELETE | `/auth/user` | ✅ Yes | Delete user account |

---

## Detailed Endpoint Documentation

### 1. Register New User

**Endpoint:** `POST /api/v1/auth/register`

**Description:** Register a new user account using Firebase authentication token.

**Authentication:** Firebase ID token required in Authorization header (but not authenticated via middleware)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "John Doe",          // Optional, string (min 1 character)
  "userType": "student"        // Optional, enum: "student" | "admin", default: "student"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john@example.com",
    "name": "John Doe",
    "userType": "student",
    "firebaseUid": "firebase_uid_here",
    "lastLogin": "2024-10-11T10:30:00.000Z",
    "createdAt": "2024-10-11T10:30:00.000Z",
    "updatedAt": "2024-10-11T10:30:00.000Z"
  }
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Token is missing"
  }
  ```

- **409 Conflict:**
  ```json
  {
    "success": false,
    "message": "User with email john@example.com already exists. Please login instead."
  }
  ```

---

### 2. Login Existing User

**Endpoint:** `POST /api/v1/auth/login`

**Description:** Login an existing user. Requires user to be registered.

**Authentication:** Firebase ID token required in Authorization header + authenticate middleware

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

**Request Body:** None (or empty object)

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User logged in successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john@example.com",
    "name": "John Doe",
    "userType": "student",
    "firebaseUid": "firebase_uid_here",
    "lastLogin": "2024-10-11T10:35:00.000Z",
    "createdAt": "2024-10-11T10:30:00.000Z",
    "updatedAt": "2024-10-11T10:35:00.000Z"
  }
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Authentication required"
  }
  ```

- **404 Not Found:**
  ```json
  {
    "success": false,
    "message": "User account does not exist. Please register first."
  }
  ```

---

### 3. Google Authentication

**Endpoint:** `POST /api/v1/auth/google`

**Description:** Authenticate with Google. This endpoint handles both new user registration and existing user login in one call.

**Authentication:** Firebase ID token required in Authorization header

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "John Doe"    // Optional, string (min 2 characters), default: "User"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User logged in successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john@example.com",
    "name": "John Doe",
    "userType": "student",
    "firebaseUid": "firebase_uid_here",
    "lastLogin": "2024-10-11T10:35:00.000Z",
    "createdAt": "2024-10-11T10:30:00.000Z",
    "updatedAt": "2024-10-11T10:35:00.000Z"
  },
  "isNewUser": false    // true if this is a new registration, false if existing user login
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Token is missing"
  }
  ```

- **500 Internal Server Error:**
  ```json
  {
    "success": false,
    "message": "Failed to create new user"
  }
  ```

**Notes:**
- If user doesn't exist, creates new user automatically
- If user exists, updates last login timestamp
- Returns `isNewUser: true` for new registrations, `isNewUser: false` for existing users

---

### 4. Get User Details

**Endpoint:** `GET /api/v1/auth/user`

**Description:** Get authenticated user's details.

**Authentication:** ✅ Required (Firebase ID token)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:** None

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User details retrieved successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john@example.com",
    "name": "John Doe",
    "userType": "student",
    "firebaseUid": "firebase_uid_here",
    "lastLogin": "2024-10-11T10:35:00.000Z",
    "createdAt": "2024-10-11T10:30:00.000Z",
    "updatedAt": "2024-10-11T10:35:00.000Z"
  }
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Unauthorized"
  }
  ```

- **404 Not Found:**
  ```json
  {
    "success": false,
    "message": "User not found"
  }
  ```

---

### 5. Update User Details

**Endpoint:** `PATCH /api/v1/auth/user`

**Description:** Update authenticated user's profile information.

**Authentication:** ✅ Required (Firebase ID token)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

**Request Body (all fields optional):**
```json
{
  "name": "John Updated",           // Optional, string (2-100 characters)
  "timezone": "America/New_York",   // Optional, valid IANA timezone
  "profile": {                      // Optional
    "bio": "Software developer",    // Optional, string (max 500 characters)
    "avatar": "https://..."         // Optional, valid URL
  },
  "preferences": {                  // Optional
    "language": "en",               // Optional, string
    "resourcePreferences": [        // Optional, array of strings
      "video",
      "article"
    ],
    "learningStyle": "visual",      // Optional, string
    "dailyGoalMinutes": 60,         // Optional, positive number
    "preferredStudyTime": "morning", // Optional, string
    "notificationsEnabled": true,   // Optional, boolean
    "weeklyGoalDays": 5             // Optional, number (1-7)
  }
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User details updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "john@example.com",
    "name": "John Updated",
    "userType": "student",
    "firebaseUid": "firebase_uid_here",
    "lastLogin": "2024-10-11T10:35:00.000Z",
    "createdAt": "2024-10-11T10:30:00.000Z",
    "updatedAt": "2024-10-11T10:40:00.000Z"
  }
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Unauthorized"
  }
  ```

- **404 Not Found:**
  ```json
  {
    "success": false,
    "message": "User not found"
  }
  ```

- **400 Bad Request:** (Validation error)
  ```json
  {
    "success": false,
    "message": "Validation error",
    "errors": [
      {
        "field": "name",
        "message": "Name must be between 2 and 100 characters"
      }
    ]
  }
  ```

---

### 6. Delete User Account

**Endpoint:** `DELETE /api/v1/auth/user`

**Description:** Permanently delete user account from both Firebase and MongoDB.

**Authentication:** ✅ Required (Firebase ID token)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:** None

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User account deleted successfully"
}
```

**Error Responses:**

- **401 Unauthorized:**
  ```json
  {
    "success": false,
    "message": "Unauthorized"
  }
  ```

- **404 Not Found:**
  ```json
  {
    "success": false,
    "message": "User not found"
  }
  ```

**Notes:**
- Deletes user from both Firebase Authentication and MongoDB
- If Firebase deletion fails, MongoDB deletion still proceeds
- This action is irreversible

---

## 🔄 Authentication Flow

### For Email/Password Registration and Login:

```
1. Frontend: User signs up with Firebase Auth (email/password)
   ↓
2. Frontend: Get Firebase ID token
   ↓
3. Frontend: Call POST /auth/register with token in header
   ↓
4. Backend: Verify token → Create user in MongoDB → Return user data
   ↓
5. For subsequent logins:
   - Frontend: User logs in with Firebase Auth
   - Frontend: Get Firebase ID token
   - Frontend: Call POST /auth/login with token in header
   - Backend: Verify token → Find user → Update lastLogin → Return user data
```

### For Google OAuth:

```
1. Frontend: User clicks "Sign in with Google"
   ↓
2. Frontend: Firebase handles Google OAuth → Get Firebase ID token
   ↓
3. Frontend: Call POST /auth/google with token in header
   ↓
4. Backend: Verify token → Check if user exists
   - If new user: Create in MongoDB (isNewUser: true)
   - If existing: Update lastLogin (isNewUser: false)
   ↓
5. Backend: Return user data + isNewUser flag
```

---

## 📝 Important Notes

### Firebase Token Handling

All endpoints (except `/auth/login` and authenticated routes) expect the Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase_id_token>
```

### Middleware Differences

- **`/auth/register`**: Token verified manually in controller (no authenticate middleware)
- **`/auth/google`**: Token verified manually in controller (no authenticate middleware)
- **`/auth/login`**: Uses `authenticate` middleware (verifies token and sets req.user)
- **`/auth/user` (GET, PATCH, DELETE)**: Uses `authenticate` middleware

### User Data Response Format

All endpoints return user data in this consistent format:

```json
{
  "_id": "MongoDB ObjectId",
  "email": "user@example.com",
  "name": "User Name",
  "userType": "student" | "admin",
  "firebaseUid": "Firebase UID",
  "lastLogin": "ISO 8601 datetime",
  "createdAt": "ISO 8601 datetime",
  "updatedAt": "ISO 8601 datetime"
}
```

---

## 🧪 Testing Examples

### Using cURL

#### 1. Register:
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "userType": "student"
  }'
```

#### 2. Login:
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

#### 3. Google Auth:
```bash
curl -X POST http://localhost:3000/api/v1/auth/google \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe"
  }'
```

#### 4. Get User:
```bash
curl -X GET http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

#### 5. Update User:
```bash
curl -X PATCH http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Updated",
    "timezone": "America/New_York"
  }'
```

#### 6. Delete User:
```bash
curl -X DELETE http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

---

## 🔐 Security Features

1. **Firebase Token Verification**: All endpoints verify Firebase ID tokens
2. **MongoDB Integration**: User data stored securely in MongoDB
3. **Duplicate Prevention**: Registration checks for existing users
4. **Automatic Cleanup**: Delete endpoint removes user from both Firebase and MongoDB
5. **Input Validation**: Zod schemas validate all request bodies
6. **Error Handling**: Comprehensive error responses with appropriate status codes

---

## 📊 HTTP Status Codes

| Code | Status | Usage |
|------|--------|-------|
| 200 | OK | Successful GET, PATCH, DELETE, or Google auth |
| 201 | Created | Successful registration |
| 400 | Bad Request | Validation error |
| 401 | Unauthorized | Missing or invalid Firebase token |
| 404 | Not Found | User not found (login, get, update, delete) |
| 409 | Conflict | User already exists (registration) |
| 500 | Internal Server Error | Server-side error |

---

## 🚀 Migration Notes

### Changes from Previous Implementation:

1. **Removed Endpoints:**
   - ❌ `POST /auth/verify` - Replaced by `/auth/register` and `/auth/google`
   - ❌ `GET /auth/me` - Replaced by `/auth/user`
   - ❌ `GET /auth/profile` - Replaced by `/auth/user`
   - ❌ `PATCH /auth/profile` - Replaced by `/auth/user`
   - ❌ `POST /auth/logout` - No longer needed (Firebase handles client-side)
   - ❌ `DELETE /auth/account` - Replaced by `/auth/user`
   - ❌ `POST /auth/claims` - Admin endpoint removed
   - ❌ `GET /auth/user/:firebaseUid` - Admin endpoint removed

2. **New Endpoints:**
   - ✅ `POST /auth/register` - Dedicated registration endpoint
   - ✅ `POST /auth/login` - Dedicated login endpoint
   - ✅ `POST /auth/google` - Unified Google OAuth endpoint

3. **Simplified User Response:**
   - Returns essential user data only
   - Consistent `UserData` type across all endpoints

---

**Last Updated:** October 2024  
**Total Endpoints:** 6 (simplified from 8)

