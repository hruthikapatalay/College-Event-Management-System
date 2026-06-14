# CEMS REST API Documentation

Base URL: `http://localhost:5000/api/v1`

Interactive docs: `http://localhost:5000/api-docs`

## Authentication

All protected endpoints require:
```
Authorization: Bearer <access_token>
```

---

## Auth Endpoints

### POST /auth/register

Register a new student account.

**Request:**
```json
{
  "username": "john_doe",
  "email": "john@college.edu",
  "password": "Password@123",
  "firstName": "John",
  "lastName": "Doe",
  "rollNumber": "CS2024001",
  "department": "Computer Science",
  "year": 3
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "username": "john_doe", "email": "john@college.edu", "role": "student" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

### POST /auth/login

**Request:**
```json
{
  "email": "student@college.edu",
  "password": "Password@123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "role": "student", "student": { "firstName": "John" } },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

### POST /auth/refresh

**Request:** `{ "refreshToken": "eyJ..." }`

### POST /auth/forgot-password

**Request:** `{ "email": "user@college.edu" }`

### POST /auth/reset-password

**Request:** `{ "token": "reset-token", "password": "NewPassword@123" }`

---

## Events

### GET /events

Query params: `category`, `status`, `search`, `page`, `limit`

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [{ "id": "uuid", "title": "Tech Symposium", "status": "published" }],
    "total": 10,
    "page": 1,
    "totalPages": 1
  }
}
```

### POST /events

**Roles:** admin, coordinator

**Request:**
```json
{
  "title": "Tech Symposium 2026",
  "description": "Annual tech event",
  "category": "Technical",
  "venue": "Main Auditorium",
  "startDate": "2026-07-15T09:00:00Z",
  "endDate": "2026-07-15T17:00:00Z",
  "maxParticipants": 200
}
```

### PUT /events/:id

Update event fields.

### DELETE /events/:id

Delete an event.

### PATCH /events/:id/publish

Publish a draft event.

### PATCH /events/:id/cancel

Cancel an event.

---

## Registrations

### POST /registrations

**Roles:** student

**Request:** `{ "eventId": "uuid" }`

### GET /registrations/event/:eventId

**Roles:** admin, coordinator

### PATCH /registrations/:id/approve

### PATCH /registrations/:id/reject

---

## Attendance

### POST /attendance/mark

**Request:** `{ "eventId": "uuid", "studentId": "uuid" }`

### POST /attendance/qr/generate

**Request:** `{ "eventId": "uuid", "durationMinutes": 30 }`

**Response:**
```json
{
  "success": true,
  "data": {
    "session": { "token": "abc123", "expiresAt": "..." },
    "qrDataUrl": "data:image/png;base64,..."
  }
}
```

### POST /attendance/qr/scan

**Roles:** student

**Request:** `{ "eventId": "uuid", "token": "abc123" }`

---

## Certificates

### POST /certificates/generate

Generate for single student or all attendees of an event.

**Request:** `{ "studentId": "uuid", "eventId": "uuid" }` or `{ "eventId": "uuid" }`

### GET /certificates/my

**Roles:** student — List earned certificates.

---

## Dashboard

### GET /dashboard

Returns role-specific widgets and charts.

---

## Reports

### GET /reports/events
### GET /reports/attendance
### GET /reports/registrations
### GET /reports/departments
### GET /reports/certificates

Query params: `format=csv` for CSV export, plus filter params.

---

## Settings

### GET /settings — List all settings (admin)
### PUT /settings — Update setting (admin)
### GET /settings/branding — Public branding config
### PUT /settings/branding — Update branding (admin)
### GET /settings/theme — Get theme config
### PUT /settings/theme — Update theme (admin)

---

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "Invalid email" }]
  }
}
```

| Code | HTTP Status |
|------|-------------|
| UNAUTHORIZED | 401 |
| FORBIDDEN | 403 |
| NOT_FOUND | 404 |
| VALIDATION_ERROR | 400 |
| CONFLICT | 409 |
| RATE_LIMIT | 429 |
| INTERNAL_ERROR | 500 |
