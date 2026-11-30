# Database Schema (ER Diagram)

SQL Server tables created by the EF Core migrations.

```mermaid
erDiagram
    Clients ||--o{ Memberships : "has"
    Clients ||--o{ Visits : "visits"
    Clients ||--o{ Payments : "pays"
    Clients ||--o{ Notifications : "receives"
    Clients ||--o{ Bookings : "books"
    Clients ||--o{ TrainerClients : "assigned to"
    MembershipPlans ||--o{ Memberships : "sold as"
    Trainers ||--o{ TrainerClients : "clients"
    Trainers ||--o{ TrainerWorkingHours : "works"
    Trainers ||--o{ TrainingSessions : "leads"
    Rooms ||--o{ TrainingSessions : "hosts"
    TrainingSessions ||--o{ Bookings : "has"

    Clients {
        uniqueidentifier Id PK
        nvarchar FirstName
        nvarchar LastName
        nvarchar MiddleName
        date DateOfBirth
        nvarchar Email UK
        nvarchar Phone
        datetimeoffset RegisteredAt
        uniqueidentifier Version
    }
    MembershipPlans {
        uniqueidentifier Id PK
        nvarchar Name
        decimal Price
        int ValidityDays
        int VisitLimit
        bit IsActive
    }
    Memberships {
        uniqueidentifier Id PK
        uniqueidentifier ClientId FK
        uniqueidentifier PlanId FK
        nvarchar PlanName
        decimal Price
        date StartsOn
        date EndsOn
        int VisitLimit
        int VisitsUsed
        datetimeoffset CancelledAt
    }
    Visits {
        uniqueidentifier Id PK
        uniqueidentifier ClientId FK
        uniqueidentifier MembershipId
        datetimeoffset CheckedInAt
    }
    Payments {
        uniqueidentifier Id PK
        uniqueidentifier ClientId FK
        uniqueidentifier MembershipId
        decimal Amount
        nvarchar Method
        datetimeoffset PaidAt
    }
    Notifications {
        uniqueidentifier Id PK
        uniqueidentifier ClientId FK
        uniqueidentifier MembershipId
        nvarchar Channel
        nvarchar Type
        nvarchar Recipient
        nvarchar Subject
        nvarchar Status
        datetimeoffset CreatedAt
        datetimeoffset SentAt
    }
    Trainers {
        uniqueidentifier Id PK
        nvarchar FirstName
        nvarchar LastName
        nvarchar Specialization
        nvarchar Phone
        nvarchar Email
        nvarchar IdentityUserId
        bit IsActive
    }
    TrainerWorkingHours {
        int Id PK
        uniqueidentifier TrainerId FK
        nvarchar Day
        time Start
        time End
    }
    TrainerClients {
        uniqueidentifier TrainerId PK
        uniqueidentifier ClientId PK
        datetimeoffset AssignedAt
    }
    Rooms {
        uniqueidentifier Id PK
        nvarchar Name
        int Capacity
        bit IsActive
    }
    TrainingSessions {
        uniqueidentifier Id PK
        uniqueidentifier TrainerId FK
        uniqueidentifier RoomId FK
        nvarchar Title
        nvarchar Type
        int Capacity
        datetimeoffset Start
        datetimeoffset End
        nvarchar Status
    }
    Bookings {
        uniqueidentifier Id PK
        uniqueidentifier TrainingSessionId FK
        uniqueidentifier ClientId FK
        datetimeoffset BookedAt
        datetimeoffset CancelledAt
    }
```
