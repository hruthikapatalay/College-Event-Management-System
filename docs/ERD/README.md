# Entity Relationship Diagram

## CEMS Database Schema

```mermaid
erDiagram
    USERS ||--o| STUDENTS : "has profile"
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ EVENTS : organizes

    STUDENTS ||--o{ REGISTRATIONS : makes
    STUDENTS ||--o{ ATTENDANCE : records
    STUDENTS ||--o{ CERTIFICATES : earns

    EVENTS ||--o{ REGISTRATIONS : has
    EVENTS ||--o{ ATTENDANCE : tracks
    EVENTS ||--o{ CERTIFICATES : issues
    EVENTS ||--o{ QR_SESSIONS : generates

    USERS {
        uuid user_id PK
        string username UK
        string email UK
        enum role
        string password_hash
        enum status
        boolean email_verified
        datetime created_at
    }

    STUDENTS {
        uuid student_id PK
        uuid user_id FK UK
        string roll_number UK
        string first_name
        string last_name
        string email UK
        string phone
        string department
        int year
        string profile_image
        datetime created_at
    }

    EVENTS {
        uuid event_id PK
        string title
        text description
        string category
        string venue
        string poster_url
        datetime start_date
        datetime end_date
        datetime registration_deadline
        int max_participants
        uuid organizer_id FK
        enum status
        datetime created_at
    }

    REGISTRATIONS {
        uuid registration_id PK
        uuid student_id FK
        uuid event_id FK
        datetime registration_date
        enum approval_status
        enum attendance_status
    }

    ATTENDANCE {
        uuid attendance_id PK
        uuid event_id FK
        uuid student_id FK
        datetime attendance_time
        enum attendance_method
    }

    CERTIFICATES {
        uuid certificate_id PK
        uuid student_id FK
        uuid event_id FK
        string certificate_number UK
        string certificate_template
        datetime issue_date
        string certificate_url
    }

    NOTIFICATIONS {
        uuid notification_id PK
        uuid user_id FK
        enum type
        text message
        enum status
        datetime created_at
    }

    SETTINGS {
        uuid setting_id PK
        string setting_name UK
        text setting_value
        string category
        datetime updated_at
    }

    CERTIFICATE_TEMPLATES {
        uuid id PK
        string name
        text description
        string template_url
        boolean is_default
    }

    QR_SESSIONS {
        uuid id PK
        uuid event_id FK
        string token UK
        datetime expires_at
        boolean is_active
    }
```

## Relationships

| Relationship | Type | Description |
|-------------|------|-------------|
| User → Student | 1:1 | Student users have a student profile |
| User → Event | 1:N | Coordinators organize events |
| Student → Registration | 1:N | Students register for multiple events |
| Event → Registration | 1:N | Events have many registrations |
| Student + Event → Attendance | N:M | Unique attendance per student per event |
| Student + Event → Certificate | N:M | One certificate per student per event |
| Event → QrSession | 1:N | QR sessions for attendance scanning |

## Indexes

- `users.email`, `users.username` — Unique
- `students.roll_number`, `students.email` — Unique
- `registrations(student_id, event_id)` — Composite unique
- `attendance(event_id, student_id)` — Composite unique
- `certificates.certificate_number` — Unique
