# Authentication API - Quick Reference

## Base URL
`/api/v1/auth`

---

## 📋 All 6 Endpoints at a Glance

| # | Method | Endpoint | Auth | Headers | Body | Response |
|---|--------|----------|------|---------|------|----------|
| 1 | POST | `/register` | 🔓 Token | `Authorization: Bearer <token>`<br>`Content-Type: application/json` | `{ name?, userType? }` | 201: User data |
| 2 | POST | `/login` | ✅ Yes | `Authorization: Bearer <token>` | None | 200: User data |
| 3 | POST | `/google` | 🔓 Token | `Authorization: Bearer <token>`<br>`Content-Type: application/json` | `{ name? }` | 200: User data + `isNewUser` |
| 4 | GET | `/user` | ✅ Yes | `Authorization: Bearer <token>` | None | 200: User data |
| 5 | PATCH | `/user` | ✅ Yes | `Authorization: Bearer <token>`<br>`Content-Type: application/json` | `{ name?, timezone?, profile?, preferences? }` | 200: Updated user data |
| 6 | DELETE | `/user` | ✅ Yes | `Authorization: Bearer <token>` | None | 200: Success message |

**Legend:**
- 🔓 Token = Firebase ID token required in header (manual verification)
- ✅ Yes = Firebase ID token + authenticate middleware

---

## 📝 Request Body Schemas

### 1. Register (`POST /register`)
```json
{
  "name": "John Doe",        // Optional, string (min 1 char)
  "userType": "student"      // Optional, "student" | "admin", default: "student"
}
```

### 2. Login (`POST /login`)
```json
// No body required (or empty object)
{}
```

### 3. Google Auth (`POST /google`)
```json
{
  "name": "John Doe"         // Optional, string (min 2 chars), default: "User"
}
```

### 4. Get User (`GET /user`)
```
No body required
```

### 5. Update User (`PATCH /user`)
```json
{
  "name": "John Updated",              // Optional, string (2-100 chars)
  "timezone": "America/New_York",      // Optional, IANA timezone
  "profile": {                         // Optional
    "bio": "Software developer",       // Optional, max 500 chars
    "avatar": "https://..."            // Optional, valid URL
  },
  "preferences": {                     // Optional
    "language": "en",                  // Optional
    "resourcePreferences": ["video"],  // Optional, array
    "learningStyle": "visual",         // Optional
    "dailyGoalMinutes": 60,           // Optional, positive number
    "preferredStudyTime": "morning",   // Optional
    "notificationsEnabled": true,      // Optional, boolean
    "weeklyGoalDays": 5               // Optional, 1-7
  }
}
```

### 6. Delete User (`DELETE /user`)
```
No body required
```

---

## 📤 Response Formats

### Standard User Data Response
```json
{
  "success": true,
  "message": "...",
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

### Google Auth Response (includes `isNewUser`)
```json
{
  "success": true,
  "message": "User logged in successfully",
  "data": { /* user data */ },
  "isNewUser": false    // true for new user, false for existing
}
```

### Delete Response
```json
{
  "success": true,
  "message": "User account deleted successfully"
}
```

---

## ⚠️ Error Responses

| Status | Error Type | Example |
|--------|-----------|---------|
| 400 | Bad Request | `{ "success": false, "message": "Validation error", "errors": [...] }` |
| 401 | Unauthorized | `{ "success": false, "message": "Token is missing" }` |
| 404 | Not Found | `{ "success": false, "message": "User not found" }` |
| 409 | Conflict | `{ "success": false, "message": "User already exists" }` |
| 500 | Server Error | `{ "success": false, "message": "Failed to create user" }` |

---

## 🔄 Authentication Flow Diagrams

### Email/Password Flow
```
Registration:
Frontend → Firebase Auth.signUp() → Get ID Token → POST /auth/register → User Created

Login:
Frontend → Firebase Auth.signIn() → Get ID Token → POST /auth/login → User Data
```

### Google OAuth Flow
```
Frontend → Firebase Auth.signInWithGoogle() → Get ID Token → POST /auth/google
                                                                       ↓
                                              Check if user exists ← Backend
                                                       ↓
                              New User? → Create User (isNewUser: true)
                                       ↓
                           Existing User? → Update Login (isNewUser: false)
                                                       ↓
                                              Return User Data
```

---

## 🧪 cURL Examples

### Register
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Authorization: Bearer <FIREBASE_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","userType":"student"}'
```

### Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Authorization: Bearer <FIREBASE_TOKEN>"
```

### Google Auth
```bash
curl -X POST http://localhost:3000/api/v1/auth/google \
  -H "Authorization: Bearer <FIREBASE_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe"}'
```

### Get User
```bash
curl -X GET http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer <FIREBASE_TOKEN>"
```

### Update User
```bash
curl -X PATCH http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer <FIREBASE_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"John Updated","timezone":"America/New_York"}'
```

### Delete User
```bash
curl -X DELETE http://localhost:3000/api/v1/auth/user \
  -H "Authorization: Bearer <FIREBASE_TOKEN>"
```

---

## 🎯 Quick Decision Tree

**Need to create a new user?**
- With Google? → Use `POST /auth/google` (handles both)
- With Email/Password? → Use `POST /auth/register`

**User already exists and wants to login?**
- With Google? → Use `POST /auth/google` (handles both)
- With Email/Password? → Use `POST /auth/login`

**Need user information?**
- Use `GET /auth/user`

**Need to update user info?**
- Use `PATCH /auth/user`

**User wants to delete account?**
- Use `DELETE /auth/user`

---

## 📊 Status Code Summary

| Code | When | Endpoints |
|------|------|-----------|
| 200 | Success | login, google, get user, update user, delete user |
| 201 | Created | register |
| 400 | Validation error | All endpoints with body validation |
| 401 | Auth error | All endpoints (missing/invalid token) |
| 404 | User not found | login, get user, update user, delete user |
| 409 | User exists | register |
| 500 | Server error | All endpoints (on server failure) |

---

## 🔑 Firebase Token Requirements

### How to include Firebase token:
```javascript
// JavaScript/TypeScript
const token = await user.getIdToken();
fetch('/api/v1/auth/register', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

### Token placement:
- Always in `Authorization` header
- Format: `Bearer <token>`
- Get from Firebase Auth after user signs in/up

---

## 💡 Common Patterns

### Check if user is new (Google Auth):
```javascript
const response = await fetch('/api/v1/auth/google', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${firebaseToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ name: displayName })
});

const data = await response.json();
if (data.isNewUser) {
  // Show onboarding for new users
} else {
  // Redirect to dashboard for returning users
}
```

### Update specific user fields:
```javascript
// Only update the fields you want to change
await fetch('/api/v1/auth/user', {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'New Name'
    // Other fields remain unchanged
  })
});
```

---

## 🔒 Security Notes

1. **Firebase Token**: Required for all endpoints
2. **Token Expiration**: Tokens expire after 1 hour (refresh on client)
3. **HTTPS Only**: Always use HTTPS in production
4. **Rate Limiting**: Applied to all auth endpoints
5. **Account Deletion**: Irreversible - removes from both Firebase and MongoDB

---

## 📈 Comparison: Old vs New

| Feature | Old System | New System |
|---------|-----------|------------|
| Total Auth Endpoints | 8 | **6** |
| Registration | `/verify` (generic) | `/register` (dedicated) |
| Login | `/verify` (generic) | `/login` (dedicated) |
| Google Auth | `/verify` (generic) | `/google` (dedicated) |
| Get User | `/me` + `/profile` | `/user` (single) |
| Update User | `/profile` | `/user` (same endpoint) |
| Delete User | `/account` | `/user` (same endpoint) |
| Admin Endpoints | 2 (claims, getByUid) | 0 (removed) |
| Logout Endpoint | Yes | No (client-side) |

**Benefits:**
- ✅ Simpler API surface
- ✅ Clearer endpoint purposes
- ✅ RESTful resource routing (`/user`)
- ✅ Consistent response formats
- ✅ Easier to document and test

---

**Last Updated:** October 2024  
**Version:** 2.0 (Refactored)

