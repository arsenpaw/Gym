# Sequence: Check In a Client

From the Check in button to the saved visit and refreshed screens.

```mermaid
sequenceDiagram
    actor R as Receptionist
    participant UI as CheckInPage
    participant C as ClientsController
    participant S as ClientService
    participant CR as IClientRepository
    participant CL as Client
    participant M as Membership
    participant VR as IVisitRepository
    participant U as IUnitOfWork

    R->>UI: choose client, "Check in"
    UI->>C: POST /api/clients/{id}/visits (useClientsCheckIn)
    C->>S: CheckInAsync(id)
    S->>CR: GetByIdAsync(id)
    CR-->>S: Client with memberships
    S->>CL: CheckIn(now)
    CL->>CL: ActiveMembershipOn(today)
    CL->>M: RegisterVisit(today)
    CL-->>S: Visit.Record(clientId, membershipId, now)
    S->>VR: Add(visit)
    S->>U: SaveChangesAsync()
    S-->>C: VisitResponse
    C-->>UI: 201 Created
    UI->>UI: show "Checked in", refreshClient (invalidates client queries)
```
