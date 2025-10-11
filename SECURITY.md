# Security Implementation Guide

This document outlines the security measures implemented in the backend API.

## Table of Contents

1. [Overview](#overview)
2. [Security Headers (Helmet)](#security-headers-helmet)
3. [CORS Configuration](#cors-configuration)
4. [Rate Limiting](#rate-limiting)
5. [URL Sanitization](#url-sanitization)
6. [MCQ Answer Protection](#mcq-answer-protection)
7. [Authentication & JWT Cookies](#authentication--jwt-cookies)
8. [Code Submission Validation](#code-submission-validation)
9. [Environment Variables](#environment-variables)
10. [Testing](#testing)

---

## Overview

The backend implements multiple layers of security:

- **Helmet.js** for secure HTTP headers
- **Strict CORS** with frontend origin whitelist
- **Rate limiting** (general + aggressive for AI endpoints)
- **URL sanitization** to prevent malicious links
- **Answer redaction** to prevent client-side answer exposure
- **JWT cookie support** with httpOnly and secure flags
- **Code submission validation** with size limits and binary detection

---

## Security Headers (Helmet)

Helmet is configured with strict defaults:

```typescript
helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
})
```

**Features:**
- Content Security Policy (CSP)
- HTTP Strict Transport Security (HSTS)
- X-Frame-Options
- X-Content-Type-Options
- X-DNS-Prefetch-Control

---

## CORS Configuration

CORS is strictly configured to only allow requests from the frontend origin:

```typescript
cors({
  origin: (origin, callback) => {
    if (!origin && env.isDevelopment) {
      return callback(null, true); // Allow no-origin requests in dev
    }
    
    if (origin === env.FRONTEND_ORIGIN || env.CORS_ORIGINS.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
})
```

**Environment Variables:**
- `FRONTEND_ORIGIN` - Primary frontend URL (required)
- `CORS_ORIGIN` - Comma-separated list of additional allowed origins

---

## Rate Limiting

Two-tier rate limiting is implemented:

### General API Rate Limit
- **Window:** 15 minutes (configurable via `RATE_LIMIT_WINDOW_MS`)
- **Max Requests:** 100 per window (configurable via `RATE_LIMIT_MAX_REQUESTS`)
- **Applies to:** All `/api/*` endpoints

### Aggressive AI Generation Rate Limit
- **Window:** 1 hour (configurable via `RATE_LIMIT_AI_WINDOW_MS`)
- **Max Requests:** 5 per window (configurable via `RATE_LIMIT_AI_MAX_REQUESTS`)
- **Applies to:** `/api/v1/plan/generate` endpoint only

**Configuration:**
```env
RATE_LIMIT_WINDOW_MS=900000          # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_AI_WINDOW_MS=3600000      # 1 hour
RATE_LIMIT_AI_MAX_REQUESTS=5
```

---

## URL Sanitization

All resource URLs are sanitized to prevent malicious links:

### Features

1. **Protocol Validation:** Only `http://` and `https://` protocols are allowed
2. **Tracking Parameter Removal:** Strips common tracking parameters:
   - Google Analytics: `utm_source`, `utm_medium`, `utm_campaign`, etc.
   - Facebook: `fbclid`, `fb_action_ids`, etc.
   - Google Ads: `gclid`, `dclid`
   - Microsoft: `msclkid`
   - Twitter: `twclid`
   - TikTok: `ttclid`
   - Other: `mc_cid`, `mc_eid`, `_ga`, `_gl`, `ref`, etc.

### Usage

```typescript
import { sanitizeUrl, sanitizeResourceItem } from '../utils/security';

// Sanitize single URL
const cleanUrl = sanitizeUrl('https://example.com/article?utm_source=google');
// Result: 'https://example.com/article'

// Sanitize resource item
const resource = {
  title: 'Article',
  url: 'https://example.com/page?utm_source=twitter&fbclid=123',
  type: 'article'
};
const clean = sanitizeResourceItem(resource);
// resource.url: 'https://example.com/page'
```

### Error Handling

```typescript
// Throws error for disallowed protocols
sanitizeUrl('javascript:alert(1)'); // Error: Invalid URL format
sanitizeUrl('ftp://example.com');   // Error: Disallowed URL protocol: ftp
sanitizeUrl('file:///etc/passwd');  // Error: Disallowed URL protocol: file
```

---

## MCQ Answer Protection

MCQ correct answers and hidden test cases are **never sent to the client** in GET responses.

### Redaction Functions

1. **`redactMCQAnswers()`** - Removes `correctAnswer` and `explanation` from MCQ questions
2. **`redactAssessmentAnswers()`** - Redacts answers from assessment plans
3. **`redactPlanSensitiveInfo()`** - Deep redaction of entire learning path plan

### Where Applied

All GET endpoints that return learning paths apply redaction:
- `GET /api/v1/plan` - List user's plans
- `GET /api/v1/plan/:id` - Get single plan
- `GET /api/v1/plan/public` - List public plans

### Example

**Server-side (stored in database):**
```json
{
  "question": "What is 2+2?",
  "options": ["3", "4", "5"],
  "correctAnswer": 1,
  "explanation": "The answer is 4"
}
```

**Client-side (GET response):**
```json
{
  "question": "What is 2+2?",
  "options": ["3", "4", "5"]
}
```

### Answer Validation

Answers are validated server-side when submitted via `POST /api/v1/assessment`:
- Server retrieves correct answers from stored plan
- Compares with user submission
- Returns score and correctness (but not correct answers)

---

## Authentication & JWT Cookies

Authentication supports **both Bearer tokens and httpOnly cookies**.

### Cookie Configuration

```typescript
{
  httpOnly: true,           // Cannot be accessed via JavaScript
  secure: env.isProduction, // HTTPS only in production
  sameSite: 'lax',          // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  signed: true              // Signed with COOKIE_SECRET
}
```

### Token Extraction Priority

1. **Authorization header** - `Bearer <token>`
2. **Signed cookie** - `req.signedCookies[JWT_COOKIE_NAME]`
3. **Unsigned cookie** - `req.cookies[JWT_COOKIE_NAME]` (backward compatibility)

### Usage

```typescript
import { setAuthCookie, clearAuthCookie } from '../middleware/auth';

// Set authentication cookie
setAuthCookie(res, firebaseToken);

// Clear authentication cookie (logout)
clearAuthCookie(res);
```

### Environment Variables

```env
COOKIE_SECRET=your-secret-key-here      # Required for signed cookies
COOKIE_SECURE=true                      # Set to 'true' in production
COOKIE_SAME_SITE=lax                    # Options: strict, lax, none
JWT_COOKIE_NAME=auth_token              # Cookie name
```

### Secret Rotation

To rotate secrets:
1. Set `JWT_SECRET` environment variable with new secret
2. Update application logic to try both old and new secrets during transition period
3. After grace period, remove old secret

---

## Code Submission Validation

All code submissions are validated for security:

### Validation Rules

1. **Size Limit:** Maximum 1MB (configurable via `MAX_CODE_SIZE_BYTES`)
2. **Binary Detection:** Rejects files with null bytes or high ratio of non-printable characters
3. **Pattern Detection:** Blocks dangerous patterns:
   - `require()` - Module loading
   - `import` - ES6 imports
   - `eval()` - Dynamic code execution
   - `Function()` - Dynamic function creation
   - `child_process` - System commands
   - File system access (`fs.`)
   - Process access (`process.`)
   - Global access (`global.`)

### Usage

```typescript
import { validateCodeSubmission } from '../utils/security';

try {
  validateCodeSubmission(code, env.MAX_CODE_SIZE_BYTES);
  // Code is safe to execute
} catch (error) {
  // Validation failed
  console.error(error.message);
}
```

### Binary Detection

```typescript
import { isBinaryContent } from '../utils/security';

if (isBinaryContent(code)) {
  throw new Error('Binary content not allowed');
}
```

### Execution Safety

Code is executed in an isolated VM context with:
- No access to `require`, `import`, `process`, `fs`, etc.
- Strict timeout (5 seconds default)
- No access to global scope
- Disabled console output

---

## Environment Variables

### Required Variables

```env
# Database
MONGO_URI=mongodb://localhost:27017/learning-path

# Firebase Authentication
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=firebase-admin@project.iam.gserviceaccount.com

# CORS & Security
FRONTEND_ORIGIN=https://your-frontend-app.com
CORS_ORIGIN=https://your-frontend-app.com,http://localhost:3000

# Cookies & JWT
COOKIE_SECRET=generate-a-strong-random-secret
COOKIE_SECURE=true
```

### Optional Security Variables

```env
# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000           # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_AI_WINDOW_MS=3600000       # 1 hour
RATE_LIMIT_AI_MAX_REQUESTS=5

# Code Submission
MAX_CODE_SIZE_BYTES=1048576           # 1MB

# Cookie Configuration
JWT_COOKIE_NAME=auth_token
COOKIE_SAME_SITE=lax

# JWT Secret Rotation
JWT_SECRET=optional-for-future-rotation
```

---

## Testing

### Running Security Tests

```bash
# Run all tests
npm test

# Run security tests only
npm test -- security.test.ts

# Run with coverage
npm run test:coverage
```

### Test Coverage

Security tests cover:

1. **URL Sanitization**
   - Valid/invalid protocols
   - Tracking parameter removal
   - Multiple tracking params
   - URL encoding
   - Fragment preservation

2. **Binary Detection**
   - Null byte detection
   - Non-printable character ratio
   - Unicode handling

3. **Code Validation**
   - Size limit enforcement
   - Binary content rejection
   - Pattern detection

4. **MCQ Redaction**
   - Answer removal
   - Explanation removal
   - Property preservation
   - Deep plan redaction

### Example Test

```typescript
describe('URL Sanitization', () => {
  it('should remove tracking parameters', () => {
    const url = 'https://example.com/article?utm_source=google&utm_campaign=test';
    const result = sanitizeUrl(url);
    expect(result).toBe('https://example.com/article');
  });
});
```

---

## Security Best Practices

1. **Always validate user input** before processing
2. **Never expose answers** in GET responses
3. **Use HTTPS** in production (set `COOKIE_SECURE=true`)
4. **Rotate secrets** periodically
5. **Monitor rate limits** and adjust as needed
6. **Keep dependencies updated** for security patches
7. **Review logs** for suspicious activity
8. **Use strong, random secrets** for cookies and JWT

---

## Security Incident Response

If a security issue is discovered:

1. **Immediate Actions:**
   - Rotate affected secrets
   - Review logs for exploitation
   - Deploy fix ASAP

2. **Post-Incident:**
   - Document the incident
   - Update tests to prevent regression
   - Review related code for similar issues

---

## Contact

For security concerns or to report vulnerabilities, please contact the development team.

---

**Last Updated:** October 2025

