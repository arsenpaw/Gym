# Clean Architecture Layers

The four projects and what each layer contains. Dependencies point inwards; `FitnessClub.ArchitectureTests` fails the build if a layer references one it shouldn't.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 700}}}%%
flowchart TB
    Api["<b>FitnessClub.Api</b><br/>Controllers (one per area) · Auth0 JWT setup, role policies<br/>ExceptionToProblemDetailsHandler · OpenAPI + Scalar · Program.cs (composition root)"]
    Infrastructure["<b>FitnessClub.Infrastructure</b><br/>FitnessClubDbContext, configurations, migrations · Repositories, UnitOfWork<br/>SendGrid / Logging senders, EmailTemplates · ReportQueries, Hangfire job + RecurringJobs"]
    Application["<b>FitnessClub.Application</b><br/>I{Name}Service + internal services (use cases) · Request / response records (DTOs)<br/>Abstractions: IUnitOfWork, INotificationSender, IEmailTemplates, IReportQueries"]
    Domain["<b>FitnessClub.Domain</b> (BCL only)<br/>Aggregates, child entities · Value objects (SharedKernel)<br/>Domain service SessionScheduler · Repository interfaces, DomainException"]

    Api --> Application
    Api -. "Program only" .-> Infrastructure
    Infrastructure --> Application
    Application --> Domain
    Infrastructure --> Domain
```
