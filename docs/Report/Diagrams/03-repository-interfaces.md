# Repository Interfaces

One repository interface per aggregate root, declared in Domain and implemented in Infrastructure.

```mermaid
classDiagram
    direction LR
    class IRepository~TAggregate~ {
        <<interface>>
        +GetByIdAsync(id, ct) Task~TAggregate?~
        +Add(aggregate)
    }
    class IClientRepository {
        <<interface>>
        +ListAsync(ct)
        +EmailExistsAsync(email, excludeId, ct)
        +ListWithMembershipsEndingBetweenAsync(from, to, ct)
    }
    class IMembershipPlanRepository {
        <<interface>>
        +ListAsync(includeInactive, ct)
        +NameExistsAsync(name, excludeId, ct)
    }
    class ITrainerRepository {
        <<interface>>
        +ListAsync(includeInactive, ct)
        +PhoneExistsAsync(phone, excludeId, ct)
        +GetByIdentityUserIdAsync(identityUserId, ct)
    }
    class IRoomRepository {
        <<interface>>
        +ListAsync(includeInactive, ct)
        +NameExistsAsync(name, excludeId, ct)
    }
    class ITrainingSessionRepository {
        <<interface>>
        +TrainerHasSessionDuringAsync(trainerId, slot, ct)
        +RoomIsBookedDuringAsync(roomId, slot, ct)
        +ClientHasBookingDuringAsync(clientId, slot, ct)
        +ListStartingBetweenAsync(from, to, ct)
        +ListForTrainerStartingBetweenAsync(trainerId, from, to, ct)
    }
    class IVisitRepository {
        <<interface>>
        +ListForClientAsync(clientId, skip, take, ct)
        +CountForClientAsync(clientId, ct)
    }
    class IPaymentRepository {
        <<interface>>
        +ListPaidBetweenAsync(from, to, ct)
    }
    class INotificationRepository {
        <<interface>>
        +ExistsForMembershipAsync(membershipId, type, ct)
        +ListPendingAsync(ct)
        +ListForClientAsync(clientId, ct)
        +ListAsync(status, ct)
    }

    IRepository <|-- IClientRepository
    IRepository <|-- IMembershipPlanRepository
    IRepository <|-- ITrainerRepository
    IRepository <|-- IRoomRepository
    IRepository <|-- ITrainingSessionRepository
    IRepository <|-- IVisitRepository
    IRepository <|-- IPaymentRepository
    IRepository <|-- INotificationRepository
```
