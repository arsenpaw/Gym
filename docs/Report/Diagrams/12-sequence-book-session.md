# Sequence: Book a Session and Error Handling

Booking a client on a session and how a broken rule comes back as problem details.

```mermaid
sequenceDiagram
    actor R as Receptionist
    participant C as SessionsController
    participant S as TrainingSessionService
    participant SS as SessionScheduler
    participant TR as ITrainingSessionRepository
    participant TS as TrainingSession
    participant U as IUnitOfWork
    participant H as ExceptionToProblemDetailsHandler

    R->>C: POST /api/sessions/{id}/bookings
    C->>S: BookAsync(sessionId, request)
    S->>S: load session and client
    S->>SS: BookAsync(session, client, now)
    SS->>TR: ClientHasBookingDuringAsync(clientId, slot)
    alt client is busy at that time
        SS-->>H: DomainException
        H-->>R: 400 application/problem+json
    else free
        SS->>TS: Book(client, now)
        TS->>TS: EnsureOpen, membership, duplicate, capacity checks
        TS-->>SS: Booking
        SS-->>S: Booking
        S->>U: SaveChangesAsync()
        alt stale Version or duplicate key
            U-->>H: ConflictException
            H-->>R: 409 application/problem+json
        else saved
            S-->>C: BookingResponse
            C-->>R: 201 Created
        end
    end
```
