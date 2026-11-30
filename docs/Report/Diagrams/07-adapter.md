# Adapter Pattern

`SendGridNotificationSender` adapts the SendGrid v3 REST API to `INotificationSender`.

```mermaid
classDiagram
    class INotificationSender {
        <<interface>>
        +SendAsync(notification, ct)
    }
    class SendGridNotificationSender {
        -HttpClient http
        -Mail(notification, options) SendGridMail
    }
    class SendGridApi {
        <<external>>
        POST /v3/mail/send
    }
    INotificationSender <|.. SendGridNotificationSender : target
    SendGridNotificationSender ..> SendGridApi : adaptee
```
