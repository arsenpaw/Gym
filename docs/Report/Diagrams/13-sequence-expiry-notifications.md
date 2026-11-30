# Sequence: Expiry Notification Run

The notification job from trigger to delivery.

```mermaid
sequenceDiagram
    participant T as Admin (POST /api/notifications/run) or Hangfire
    participant J as ExpiryNotificationJob
    participant S as ExpiryNotificationService
    participant CR as IClientRepository
    participant NR as INotificationRepository
    participant ET as IEmailTemplates
    participant N as Notification
    participant NS as INotificationSender
    participant U as IUnitOfWork

    T->>J: RunAsync()
    J->>S: RunAsync()
    S->>S: CreateDueNoticesAsync()
    S->>CR: ListWithMembershipsEndingBetweenAsync(today, today + ExpiryNoticeDays)
    loop each membership needing a notice
        S->>NR: ExistsForMembershipAsync(membershipId, MembershipExpiring)
        S->>ET: ExpiryReminder(ExpiryReminderEmail.For(client, membership))
        ET-->>S: NotificationContent (subject, text, HTML)
        S->>N: MembershipExpiring(client, membership, content, now)
        S->>NR: Add(notification)
    end
    S->>U: SaveChangesAsync()
    S->>S: SendPendingAsync()
    S->>NR: ListPendingAsync()
    loop each pending notification
        S->>NS: SendAsync(notification)
        alt sent
            S->>N: MarkSent(now)
        else failed
            S->>N: MarkFailed(reason)
        end
        S->>U: SaveChangesAsync()
    end
    S-->>T: NotificationRunResponse(created, sent, failed)
```
