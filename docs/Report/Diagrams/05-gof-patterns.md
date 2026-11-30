# GoF Patterns Marked by Colour

Green Strategy, blue Adapter, yellow Facade, brown Factory Method, red Command, purple Chain of Responsibility, orange Template Method, pink Decorator (tests).

```mermaid
classDiagram
    direction LR

    class ClientsController {
        +Register(request, ct)
        +PurchaseMembership(id, request, ct)
        +CheckIn(id, ct)
    }
    class NotificationsController {
        +Run(ct)
        +Retry(id, ct)
    }
    class ExceptionToProblemDetailsHandler {
        +TryHandleAsync(httpContext, exception, ct) bool
    }
    class IClientService {
        <<interface>>
        +RegisterAsync(request, ct)
        +PurchaseMembershipAsync(id, request, ct)
        +CheckInAsync(id, ct)
    }
    class ClientService
    class IExpiryNotificationService {
        <<interface>>
        +RunAsync(ct)
    }
    class ExpiryNotificationService
    class ExpiryNotificationJob {
        +RunAsync(ct)
    }
    class INotificationSender {
        <<interface>>
        +SendAsync(notification, ct)
    }
    class SendGridNotificationSender {
        -HttpClient http
    }
    class LoggingNotificationSender
    class SendGridApi {
        <<external>>
        POST /v3/mail/send
    }
    class IEmailTemplates {
        <<interface>>
        +ExpiryReminder(email) NotificationContent
        +Promotion(email) NotificationContent
    }
    class EmailTemplates {
        -Fill(template, values)
    }
    class Client {
        +Register(name, dateOfBirth, email, phone, now)$ Client
        +PurchaseMembership(plan, startsOn, method, now) Payment
        +CheckIn(now) Visit
    }
    class Notification {
        +MembershipExpiring(client, membership, content, now)$
        +ExpiryReminder(client, content, now)$
        +Promotion(client, content, now)$
    }
    class Trainer {
        +Hire(name, phone, email, specialization)$ Trainer
    }
    class IClientRepository {
        <<interface>>
    }
    class ClientRepository
    class DbSet~Client~ {
        <<EF Core>>
    }
    class IUnitOfWork {
        <<interface>>
        +SaveChangesAsync(ct)
    }
    class UnitOfWork
    class CountingUnitOfWork {
        -IUnitOfWork inner
        +SaveChangesAsync(ct)
    }

    ClientsController ..> IClientService
    NotificationsController ..> IExpiryNotificationService
    IClientService <|.. ClientService
    IExpiryNotificationService <|.. ExpiryNotificationService
    ExpiryNotificationJob ..> IExpiryNotificationService : receiver
    ExpiryNotificationService o--> INotificationSender : context
    ExpiryNotificationService ..> IEmailTemplates
    ExpiryNotificationService ..> Notification : creates
    INotificationSender <|.. SendGridNotificationSender
    INotificationSender <|.. LoggingNotificationSender
    SendGridNotificationSender ..> SendGridApi : adaptee
    IEmailTemplates <|.. EmailTemplates
    ClientService ..> Client
    ClientService ..> IClientRepository
    ClientService ..> IUnitOfWork
    IClientRepository <|.. ClientRepository
    ClientRepository ..> DbSet~Client~ : adaptee
    IUnitOfWork <|.. UnitOfWork
    IUnitOfWork <|.. CountingUnitOfWork
    CountingUnitOfWork o--> IUnitOfWork : wraps


    style INotificationSender fill:#bbf7d0,stroke:#15803d,color:#000
    style LoggingNotificationSender fill:#bbf7d0,stroke:#15803d,color:#000
    style SendGridNotificationSender fill:#bfdbfe,stroke:#1d4ed8,color:#000
    style ClientRepository fill:#bfdbfe,stroke:#1d4ed8,color:#000
    style IClientService fill:#fde68a,stroke:#b45309,color:#000
    style ClientService fill:#fde68a,stroke:#b45309,color:#000
    style IExpiryNotificationService fill:#fde68a,stroke:#b45309,color:#000
    style ExpiryNotificationService fill:#fde68a,stroke:#b45309,color:#000
    style Client fill:#d6b38a,stroke:#7c4a12,color:#000
    style Notification fill:#d6b38a,stroke:#7c4a12,color:#000
    style Trainer fill:#d6b38a,stroke:#7c4a12,color:#000
    style ExpiryNotificationJob fill:#fecaca,stroke:#b91c1c,color:#000
    style ExceptionToProblemDetailsHandler fill:#e9d5ff,stroke:#7e22ce,color:#000
    style EmailTemplates fill:#fed7aa,stroke:#c2410c,color:#000
    style IEmailTemplates fill:#fed7aa,stroke:#c2410c,color:#000
    style CountingUnitOfWork fill:#fbcfe8,stroke:#be185d,color:#000
```
