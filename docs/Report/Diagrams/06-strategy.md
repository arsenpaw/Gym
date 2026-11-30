# Strategy Pattern

`INotificationSender` with interchangeable SendGrid and logging implementations.

```mermaid
classDiagram
    class INotificationSender {
        <<interface>>
        +SendAsync(notification, ct) Task
    }
    class SendGridNotificationSender
    class LoggingNotificationSender
    class ExpiryNotificationService
    class ClientMessageService
    INotificationSender <|.. SendGridNotificationSender
    INotificationSender <|.. LoggingNotificationSender
    ExpiryNotificationService o--> INotificationSender : context
    ClientMessageService o--> INotificationSender : context
```
