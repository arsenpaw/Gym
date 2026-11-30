# Whole System by Layer (Class Diagram)

Api → Application → Domain, with Infrastructure implementing the interfaces. The Clients area is shown in full.

```mermaid
classDiagram
    direction LR

    namespace Api {
        class ClientsController {
            +List(ct)
            +Get(id, ct)
            +Register(request, ct)
            +Update(id, request, ct)
            +PurchaseMembership(id, request, ct)
            +CancelMembership(id, membershipId, ct)
            +CheckIn(id, ct)
            +ListVisits(id, query, ct)
        }
        class OtherControllers {
            MembershipPlansController
            TrainersController
            RoomsController
            SessionsController
            NotificationsController
            ClientMessagesController
            ReportsController
        }
        class ExceptionToProblemDetailsHandler {
            +TryHandleAsync(httpContext, exception, ct) bool
        }
    }

    namespace Application {
        class IClientService {
            <<interface>>
            +ListAsync(ct)
            +GetAsync(id, ct)
            +RegisterAsync(request, ct)
            +UpdateAsync(id, request, ct)
            +PurchaseMembershipAsync(id, request, ct)
            +CancelMembershipAsync(id, membershipId, ct)
            +CheckInAsync(id, ct)
            +ListVisitsAsync(id, query, ct)
        }
        class ClientService {
            <<internal>>
        }
        class OtherServices {
            <<internal>>
            MembershipPlanService
            TrainerService
            RoomService
            TrainingSessionService
            ExpiryNotificationService
            ClientMessageService
            ReportService
        }
        class IUnitOfWork {
            <<interface>>
            +SaveChangesAsync(ct)
        }
        class INotificationSender {
            <<interface>>
            +SendAsync(notification, ct)
        }
        class IEmailTemplates {
            <<interface>>
            +ExpiryReminder(email) NotificationContent
            +Promotion(email) NotificationContent
        }
        class IReportQueries {
            <<interface>>
            +ListClientActivityAsync(visitsFrom, visitsTo, today, ct)
            +ListPaymentsAsync(from, to, ct)
            +ListSessionLoadAsync(from, to, ct)
        }
        class ClientRequest {
            <<record>>
        }
        class ClientDetailsResponse {
            <<record>>
            +FromEntity(client, today)$
        }
    }

    namespace Domain {
        class Client
        class IClientRepository {
            <<interface>>
        }
        class IVisitRepository {
            <<interface>>
        }
        class IPaymentRepository {
            <<interface>>
        }
        class IMembershipPlanRepository {
            <<interface>>
        }
    }

    namespace Infrastructure {
        class FitnessClubDbContext {
            <<internal>>
        }
        class Repository~TAggregate~ {
            <<abstract>>
            #DbSet Set
            +GetByIdAsync(id, ct)
            +Add(aggregate)
        }
        class ClientRepository {
            <<internal>>
        }
        class UnitOfWork {
            <<internal>>
            +SaveChangesAsync(ct)
        }
        class SendGridNotificationSender {
            <<internal>>
        }
        class LoggingNotificationSender {
            <<internal>>
        }
        class EmailTemplates {
            <<internal>>
        }
        class ReportQueries {
            <<internal>>
        }
        class ExpiryNotificationJob {
            <<internal>>
            +RunAsync(ct)
        }
        class RecurringJobs {
            <<static>>
            +Register(recurringJobs)$
        }
    }

    ClientsController ..> IClientService
    ClientsController ..> ClientRequest
    ClientsController ..> ClientDetailsResponse
    IClientService <|.. ClientService
    ClientService ..> IClientRepository
    ClientService ..> IMembershipPlanRepository
    ClientService ..> IVisitRepository
    ClientService ..> IPaymentRepository
    ClientService ..> IUnitOfWork
    ClientService ..> Client
    ClientDetailsResponse ..> Client
    OtherControllers ..> OtherServices
    OtherServices ..> INotificationSender
    OtherServices ..> IEmailTemplates
    OtherServices ..> IReportQueries
    OtherServices ..> IUnitOfWork

    Repository <|-- ClientRepository
    IClientRepository <|.. ClientRepository
    Repository ..> FitnessClubDbContext
    IUnitOfWork <|.. UnitOfWork
    UnitOfWork ..> FitnessClubDbContext
    INotificationSender <|.. SendGridNotificationSender
    INotificationSender <|.. LoggingNotificationSender
    IEmailTemplates <|.. EmailTemplates
    IReportQueries <|.. ReportQueries
    ReportQueries ..> FitnessClubDbContext
    ExpiryNotificationJob ..> OtherServices : IExpiryNotificationService
    RecurringJobs ..> ExpiryNotificationJob
```
