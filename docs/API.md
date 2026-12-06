# PerformIQ API Reference

> **Backend Base URL:** `http://localhost:5000/api`  
> **ML Service Base URL:** `http://localhost:8000`  
> **Authentication:** Protected endpoints require `Authorization: Bearer <token>`.  
> **Standard Response Envelope:** `{ "success": true|false, "data": { ... }, "message": "..." }` (except CSV downloads, which stream `text/csv`).

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Rate Limited | Description |
|--------|----------|------|--------------|-------------|
| `POST` | `/auth/register` | Public | Yes | Register a new user (always `role: "teacher"`) |
| `POST` | `/auth/login` | Public | Yes | Authenticate and receive a JWT |
| `GET` | `/auth/me` | Required | No | Return the authenticated user (no `passwordHash`) |

### `POST /auth/register`
Creates a teacher account (any `role` passed in the body is ignored).

**Request body:**
```json
{
  "name": "Jane Teacher",
  "email": "jane@performiq.ai",
  "password": "Password123!"
}
```
Validation: `name` required, `email` valid email, `password` minimum 6 characters.

**Response `201`:**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "_id": "665f...",
      "name": "Jane Teacher",
      "email": "jane@performiq.ai",
      "role": "teacher"
    }
  }
}
```

### `POST /auth/login`
Returns the same `401` message (`"Invalid email or password"`) for both unknown email and wrong password.

**Request body:**
```json
{
  "email": "admin@performiq.ai",
  "password": "<password>"
}
```

**Response `200`:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "_id": "665f...",
      "name": "System Administrator",
      "email": "admin@performiq.ai",
      "role": "admin"
    }
  }
}
```

### `GET /auth/me`
**Response `200`:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "665f...",
      "name": "System Administrator",
      "email": "admin@performiq.ai",
      "role": "admin"
    }
  }
}
```

---

## 2. Students (`/api/students`)

> **Teacher scoping:** Teachers can only view, create, update, import, and export their own assigned students (`assignedTeacher = req.user._id`). Admins can access all students and optionally filter or assign by `assignedTeacher`.

| Method | Endpoint | Auth / Role | Description |
|--------|----------|-------------|-------------|
| `GET` | `/students` | Required | Paginated student list with search, risk filter, and sorting |
| `POST` | `/students` | Required | Create a student (`studentId` and `name` required) |
| `POST` | `/students/import` | Required | Bulk import students from a `.csv` file (Multer memory storage, 2 MB max) |
| `GET` | `/students/export` | Required | Stream filtered, teacher-scoped student list as CSV |
| `GET` | `/students/:id` | Required | Get one student by MongoDB `_id` |
| `PUT` | `/students/:id` | Required | Partial or full update of student fields |
| `DELETE` | `/students/:id` | **Admin only** | Permanently delete a student by MongoDB `_id` |

### `GET /students` — query parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Page number (`>= 1`) |
| `limit` | integer | `10` | Items per page (`1–100`) |
| `search` | string | — | MongoDB `$text` search on `name` and `studentId` |
| `riskLevel` | `High \| Medium \| Low` | — | Filter by cached `latestRiskLevel` |
| `sortBy` | string | `latestPredictedScore` | One of: `latestPredictedScore`, `name`, `studentId`, `attendance_percentage`, `previous_exam_score`, `latestRiskLevel`, `createdAt`, `updatedAt` |
| `order` / `sortOrder` | `asc \| desc` | `asc` (for `latestPredictedScore`), else `desc` | Sort direction |
| `assignedTeacher` | ObjectId | — | Admin only: filter by teacher ID |

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "students": [
      {
        "_id": "665f...",
        "studentId": "STU_000123",
        "name": "Aarav Sharma",
        "latestPredictedScore": 61.42,
        "latestRiskLevel": "Low",
        "assignedTeacher": { "_id": "...", "name": "Dr. Sarah Jenkins", "email": "teacher1@performiq.ai" }
      }
    ],
    "pagination": {
      "total": 5000,
      "page": 1,
      "limit": 10,
      "totalPages": 500
    }
  }
}
```

### `POST /students`
**Request body (minimum required + sample Module 1 fields):**
```json
{
  "studentId": "STU_NEW_001",
  "name": "Jane Doe",
  "age": 20,
  "gender": "Female",
  "education_level": "Undergraduate",
  "school_type": "Public",
  "previous_exam_score": 65,
  "previous_gpa": 3.0,
  "attendance_percentage": 80,
  "assignment_completion_rate": 85,
  "class_participation": "Medium",
  "study_hours_per_day": 3,
  "study_consistency": "Medium",
  "revision_frequency": "Weekly",
  "practice_tests_completed": 5,
  "sleep_hours": 7,
  "stress_level": 5,
  "device_availability": "Dedicated",
  "time_management_score": 72,
  "exam_anxiety_level": 4.5
}
```
All 37 Module 1 fields are optional on create/update and validated by `backend/src/utils/studentValidator.js`.

**Response `201`:** `{ "success": true, "message": "Student created", "data": { "student": { ... } } }`

### `POST /students/import`
Upload a CSV file using `multipart/form-data` with field name `file` (`.csv` only, max 2 MB). Teachers always own imported rows; admins may optionally pass `assignedTeacher` in the form-data body.

**Response `200`:**
```json
{
  "success": true,
  "message": "Imported 4 student(s); 1 row(s) failed",
  "data": {
    "totalRows": 5,
    "importedCount": 4,
    "failedCount": 1,
    "errors": [
      {
        "row": 3,
        "field": "age",
        "message": "age must be 10–25"
      }
    ]
  }
}
```

### `GET /students/export`
Accepts the same query filters as `GET /students` (`search`, `riskLevel`, `sortBy`, `order`, `sortOrder`, `assignedTeacher`).
Streams `Content-Type: text/csv; charset=utf-8` with `Content-Disposition: attachment; filename="students-export.csv"`.

### `PUT /students/:id`
Accepts any subset of allowed Student fields. Teachers cannot reassign `assignedTeacher`; admins can.

**Response `200`:** `{ "success": true, "message": "Student updated", "data": { "student": { ... } } }`

### `DELETE /students/:id` (Admin only)
**Response `200`:** `{ "success": true, "message": "Student deleted" }`

---

## 3. Assessments (`/api/students/:studentId/assessments`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/students/:studentId/assessments` | Required (scoped) | Record an assessment for a student |
| `GET` | `/students/:studentId/assessments` | Required (scoped) | List assessments for a student (`date` ascending) |

### `POST /students/:studentId/assessments`
**Request body:**
```json
{
  "title": "Midterm Exam",
  "type": "Midterm",
  "score": 72.5,
  "maxScore": 100,
  "date": "2026-11-01"
}
```
Allowed `type` values: `"Quiz"`, `"Assignment"`, `"Midterm"`, `"Final"`, `"Practice Test"`.

**Response `201`:** `{ "success": true, "message": "Assessment created", "data": { "assessment": { ... } } }`

**Response `200` (`GET`):** `{ "success": true, "data": { "assessments": [ ... ] } }`

---

## 4. Predictions (`/api/students/:studentId/*` & `/api/predictions`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/students/:studentId/predict` | Required (scoped) | Run Module 1 ML prediction (or admin manual override) |
| `GET` | `/students/:studentId/predictions` | Required (scoped) | Prediction history for one student (newest first) |
| `GET` | `/predictions` | Required (scoped) | List predictions across scoped students |
| `GET` | `/predictions/export` | Required (scoped) | Stream scoped predictions as CSV (`predictions-export.csv`) |

### `POST /students/:studentId/predict`
Sends the student's 37 features to FastAPI `POST /predict`, clips the score to `0–100`, derives `riskLevel` (`<50` High, `50–59.99` Medium, `>=60` Low), generates up to 4 rule-based recommendations, saves a `Prediction`, and updates `latestPredictedScore` / `latestRiskLevel` on the `Student`.

**Optional body (admin only):**
```json
{ "predictedScore": 65.0 }
```
When an admin sends `predictedScore`, `source` is stored as `"manual"` instead of `"module1"`.

**Response `201`:**
```json
{
  "success": true,
  "message": "Prediction saved",
  "data": {
    "prediction": {
      "_id": "665f...",
      "student": "665f...",
      "predictedScore": 61.42,
      "riskLevel": "Low",
      "recommendations": [
        "Daily study time is under 2 hours. Aim for at least 2–3 focused hours each day to build consistent understanding."
      ],
      "source": "module1",
      "missingFieldsCount": 2,
      "createdAt": "2026-11-01T10:00:00.000Z"
    }
  }
}
```

### `GET /predictions` & `GET /predictions/export`
Optional query parameters:
- `risk` or `riskLevel`: `High | Medium | Low`
- `source`: `module1 | manual`

`GET /predictions` returns `{ "success": true, "data": { "predictions": [ ... ] } }`.  
`GET /predictions/export` streams `text/csv` with columns: `studentId,studentName,predictedScore,riskLevel,recommendations,source,missingFieldsCount,createdAt`.

---

## 5. Interventions (`/api/interventions` & `/api/students/:studentId/interventions`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/interventions` | Required (scoped) | Paginated intervention list |
| `POST` | `/interventions` | Required (scoped) | Create an intervention (`assignedBy` auto-set) |
| `PATCH` | `/interventions/:id` | Required (scoped) | Update `status`, `notes`, `outcome`, `description`, `type`, `startDate` |
| `GET` | `/interventions/:id/impact` | Required (scoped) | Pre vs. post assessment score impact analysis |
| `GET` | `/students/:studentId/interventions` | Required (scoped) | List interventions for one student |

### `GET /interventions` — query parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Page number |
| `limit` | integer | `10` | Items per page |
| `status` | `planned \| ongoing \| completed` | — | Filter by intervention status |
| `student` | ObjectId or `studentId` string | — | Filter by student |

**Response `200`:** `{ "success": true, "data": { "interventions": [...], "pagination": { "total", "page", "pages", "limit" } } }`

### `POST /interventions`
**Request body:**
```json
{
  "student": "<student MongoDB ObjectId>",
  "type": "Mentoring",
  "description": "Weekly one-on-one study plan review",
  "startDate": "2026-11-01",
  "status": "ongoing",
  "notes": "Initial check-in scheduled"
}
```
Allowed `type` values: `"Mentoring"`, `"Extra Practice"`, `"Attendance Monitoring"`, `"Counselling"`, `"Peer Support"`, `"Other"`.  
Allowed `status` values: `"planned"` (default), `"ongoing"`, `"completed"`.

**Response `201`:** `{ "success": true, "message": "Intervention created", "data": { "intervention": { ... } } }`

### `PATCH /interventions/:id`
**Request body (any subset of `status`, `notes`, `outcome`, `description`, `type`, `startDate`):**
```json
{
  "status": "completed",
  "outcome": "Student improved attendance to 85%"
}
```

### `GET /interventions/:id/impact`
Compares percentage scores `(score / maxScore) * 100` before `startDate` vs. on/after `startDate`.

**Response `200`:**
```json
{
  "success": true,
  "message": "Impact calculated successfully.",
  "data": {
    "interventionId": "665f...",
    "type": "Mentoring",
    "status": "completed",
    "isSimulated": false,
    "startDate": "2026-11-01T00:00:00.000Z",
    "assessmentsBefore": 3,
    "assessmentsAfter": 2,
    "before": 54.3,
    "after": 68.1,
    "delta": 13.8,
    "verdict": "improved"
  }
}
```
Possible `verdict` values: `"improved"` (`delta > 3`), `"declined"` (`delta < -3`), `"no clear change"`, `"insufficient data"`, `"not started yet"`.

---

## 6. Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/dashboard/summary` | Required (scoped) | Aggregated student risk counts, avg score, intervention counts, top 5 recommendations |
| `GET` | `/dashboard/attention` | Required (scoped) | Top 5 lowest-scoring students with short reason labels |
| `GET` | `/dashboard/followups` | Required (scoped) | 4-step workflow counts (`identify`, `understand`, `act`, `review`) & ready-to-review list |

---

## 7. OULAD Early Warning (`/api/oulad`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/oulad/at-risk` | Required | Paginated OULAD at-risk cohort (`page`, `limit`, `risk_level`, `code_module`, `search`) |
| `GET` | `/oulad/cutoff-results` | Required | ROC-AUC, Recall, Precision metrics across cutoff days |
| `GET` | `/oulad/engagement` | Required | Average weekly VLE clicks by final result |

---

## 8. Health & ML Service

### Backend Health (`GET /api/health`) — Public
```json
{
  "success": true,
  "message": "PerformIQ API is running",
  "database": "performiq",
  "dbState": "connected",
  "environment": "development"
}
```

### ML Service (`http://localhost:8000`)
- `GET /health` → `{ "status": "ok", "service": "PerformIQ ML Service", "model_loaded": true }`
- `POST /predict` → accepts 37 feature keys, returns `{ "success": true, "predicted_score": 61.42, "missing_fields_count": 2 }`
- `POST /predict-batch` → accepts a JSON array of feature objects, returns `{ "success": true, "predictions": [...] }`

---

## Error Codes

| Status | Meaning |
|--------|---------|
| `400` | Validation error, malformed CSV, non-`.csv` upload, or file > 2 MB |
| `401` | Missing, invalid, or expired JWT / wrong login credentials |
| `403` | Forbidden (teacher accessing another teacher's student or admin-only route) |
| `404` | Resource or route not found |
| `409` | Duplicate unique key (email or `studentId`) |
| `429` | Auth rate limit exceeded (`AUTH_RATE_LIMIT` per 15 min) |
| `503` | FastAPI ML service unreachable or model not loaded |
| `500` | Unexpected server error |
