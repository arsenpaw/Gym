# How the Patterns Work Together

One expiry notification run and the pattern each step uses.

```mermaid
flowchart LR
    H["Hangfire worker<br/><b>Command</b> invoker"] --> J["ExpiryNotificationJob<br/><b>Command</b>"]
    J --> F["IExpiryNotificationService<br/><b>Facade</b>"]
    F --> R["IClientRepository<br/><b>Repository</b> / <b>Adapter</b> over EF Core"]
    R --> A["Client + Membership<br/><b>Aggregate</b>, Information Expert:<br/>MembershipsNeedingExpiryNotice"]
    F --> T["IEmailTemplates<br/><b>Template</b> fill + <b>Singleton</b>"]
    F --> N["Notification.MembershipExpiring<br/><b>Factory Method</b>"]
    F --> S["INotificationSender<br/><b>Strategy</b>"]
    S --> SG["SendGridNotificationSender<br/><b>Adapter</b>"]
    S --> LG["LoggingNotificationSender"]
    F --> U["IUnitOfWork<br/><b>Unit of Work</b>"]
    N --> SM["Pending → Sent / Failed<br/>state machine"]
```
