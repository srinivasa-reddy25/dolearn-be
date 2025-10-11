# Firebase Authentication Migration Guide

## Overview

The backend has been migrated from manual JWT authentication to Firebase Authentication. This provides better security, easier client integration, and built-in features like social login, email verification, and more.

## What Changed

### 1. Dependencies
- ✅ **Removed**: `jsonwebtoken`, `@types/jsonwebtoken`
- ✅ **Added**: `firebase-admin`

### 2. Environment Variables
Replace JWT configuration with Firebase credentials in your `.env`:

**OLD:**
```env
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=30d
COOKIE_SECRET=your-cookie-secret
```

**NEW:**
```env
# Get these from Firebase Console > Project Settings > Service Accounts > Generate New Private Key
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYourPrivateKeyHere\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com

# Cookie secret is now optional
COOKIE_SECRET=optional-cookie-secret
```

### 3. User Model Changes
- ✅ **Added**: `firebaseUid` field (required, unique, indexed)
- ✅ **Modified**: `password` field (now optional)
- ✅ **Removed**: `refreshTokens` array

### 4. Authentication Flow Changes

#### OLD Flow (JWT):
```
Client → POST /auth/register → Server creates user + JWT tokens
Client → POST /auth/login → Server verifies password + returns JWT tokens
Client → Uses JWT token in Authorization header
```

#### NEW Flow (Firebase):
```
Client → Firebase SDK (register/login) → Gets Firebase ID token
Client → POST /auth/verify (with ID token) → Server verifies + creates/gets user
Client → Uses Firebase ID token in Authorization header
```

### 5. API Endpoint Changes

#### Removed Endpoints:
- ❌ `POST /api/v1/auth/register` (use Firebase client SDK)
- ❌ `POST /api/v1/auth/login` (use Firebase client SDK)
- ❌ `POST /api/v1/auth/refresh` (Firebase handles token refresh)

#### New Endpoints:
- ✅ `POST /api/v1/auth/verify` - Verify Firebase token and sync user
- ✅ `DELETE /api/v1/auth/account` - Delete account (both Firebase & MongoDB)
- ✅ `POST /api/v1/auth/claims` - Set custom user claims (admin only)
- ✅ `GET /api/v1/auth/user/:firebaseUid` - Get user by Firebase UID (admin only)

#### Unchanged Endpoints:
- ✅ `GET /api/v1/auth/profile` - Get user profile
- ✅ `PATCH /api/v1/auth/profile` - Update profile
- ✅ `POST /api/v1/auth/logout` - Logout (now revokes Firebase refresh tokens)

### 6. Client Integration

#### Step 1: Set up Firebase in your frontend

```bash
npm install firebase
```

```typescript
// firebase.config.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  // ... other config
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

#### Step 2: Register/Login with Firebase

```typescript
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase.config';

// Register
async function register(email: string, password: string) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const idToken = await userCredential.user.getIdToken();
  
  // Sync with your backend
  const response = await fetch('/api/v1/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  
  return await response.json();
}

// Login
async function login(email: string, password: string) {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const idToken = await userCredential.user.getIdToken();
  
  // Sync with your backend
  const response = await fetch('/api/v1/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  
  return await response.json();
}
```

#### Step 3: Use Firebase token for API calls

```typescript
import { auth } from './firebase.config';

async function makeAuthenticatedRequest(url: string, options = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  
  const idToken = await user.getIdToken();
  
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${idToken}`,
    },
  });
}

// Example: Get learning paths
const response = await makeAuthenticatedRequest('/api/v1/plans');
const data = await response.json();
```

#### Step 4: Handle token refresh automatically

```typescript
import { onAuthStateChanged } from 'firebase/auth';

// Firebase automatically refreshes tokens
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User is signed in, get fresh token
    const idToken = await user.getIdToken();
    // Store token or update state
  } else {
    // User is signed out
  }
});
```

## Setup Instructions

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing one
3. Enable Authentication → Sign-in methods → Email/Password

### 2. Get Service Account Credentials

1. Go to Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Download the JSON file
4. Extract values for `.env`:
   ```env
   FIREBASE_PROJECT_ID=<project_id from JSON>
   FIREBASE_PRIVATE_KEY="<private_key from JSON>"
   FIREBASE_CLIENT_EMAIL=<client_email from JSON>
   ```

### 3. Update Your .env File

```env
NODE_ENV=development
PORT=3000
API_PREFIX=/api/v1

MONGO_URI=mongodb://localhost:27017/learning-path-db

# Firebase credentials from step 2
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com

CORS_ORIGIN=http://localhost:3000,http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
LOG_LEVEL=info
AI_MODEL=gpt-4
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Build and Run

```bash
npm run build
npm run dev
```

## Benefits of Firebase Authentication

✅ **Security**: Industry-standard authentication with automatic security updates
✅ **Token Management**: Automatic token refresh, no manual handling needed
✅ **Social Login**: Easy integration with Google, Facebook, Twitter, etc.
✅ **Email Verification**: Built-in email verification flows
✅ **Password Reset**: Built-in password reset flows
✅ **Multi-factor Auth**: Easy to add 2FA/MFA
✅ **Analytics**: Built-in authentication analytics
✅ **No Password Storage**: No need to store password hashes
✅ **Rate Limiting**: Built-in brute force protection
✅ **Custom Claims**: Set custom user roles and permissions

## Migration Checklist

- [ ] Update `.env` with Firebase credentials
- [ ] Install dependencies (`npm install`)
- [ ] Update frontend to use Firebase SDK
- [ ] Replace `/auth/register` calls with Firebase `createUserWithEmailAndPassword`
- [ ] Replace `/auth/login` calls with Firebase `signInWithEmailAndPassword`
- [ ] Add `/auth/verify` call after Firebase authentication
- [ ] Update API calls to use Firebase ID token
- [ ] Test authentication flow end-to-end
- [ ] Update existing users (if any) - add migration script if needed

## Testing

The backend will auto-create users in MongoDB when they authenticate with Firebase for the first time. The middleware will:

1. Verify the Firebase token
2. Check if user exists in MongoDB (by `firebaseUid`)
3. If not, create a new user with Firebase data
4. If yes, update last login time
5. Attach user to request for subsequent middleware/controllers

## Troubleshooting

### "Failed to initialize Firebase Admin SDK"
- Check your Firebase credentials in `.env`
- Ensure `FIREBASE_PRIVATE_KEY` includes the full key with `\n` line breaks
- Verify the service account has the correct permissions

### "Invalid Firebase token"
- Ensure the token is fresh (Firebase tokens expire after 1 hour)
- Verify the frontend is using the same Firebase project
- Check that the token is being sent in the Authorization header

### "User not found"
- Call `/auth/verify` endpoint first to sync the user
- Check MongoDB connection
- Verify the user was created in the database

## Additional Resources

- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
- [Firebase Authentication Documentation](https://firebase.google.com/docs/auth)
- [Firebase Console](https://console.firebase.google.com/)

