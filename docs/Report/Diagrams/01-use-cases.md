# Use Case Diagram

Actors, use cases grouped by area, «include» and «extend» relations. Admin generalizes Receptionist.

```mermaid
flowchart LR
    Receptionist(["👤 Receptionist"])
    Admin(["👤 Admin"])
    Trainer(["👤 Trainer"])
    Scheduler(["⚙ Scheduler<br/>(Hangfire)"])
    Auth0(["🔐 Auth0"])
    SendGrid(["✉ Twilio SendGrid"])

    Admin -- "generalizes" --> Receptionist

    subgraph System["Fitness Club System"]
        direction TB
        UC_SignIn(["Sign in"])

        subgraph Front["Front desk"]
            UC_CheckIn(["Check in client"])
            UC_FindClient(["Find client"])
            UC_VerifyMembership(["Verify active membership"])
            UC_Register(["Register / edit client"])
            UC_Sell(["Sell membership"])
            UC_Payment(["Record payment"])
            UC_CancelMembership(["Cancel membership"])
            UC_Visits(["View visit history"])
            UC_Message(["Send reminder / promotion email"])
        end

        subgraph Training["Schedule and bookings"]
            UC_Schedule(["Schedule / cancel session"])
            UC_CheckConflicts(["Check trainer, room and client conflicts"])
            UC_Book(["Book / cancel booking"])
            UC_ViewSchedule(["View schedule"])
            UC_MySchedule(["View own sessions"])
            UC_ViewRooms(["View rooms"])
        end

        subgraph Settings["Administration"]
            UC_Plans(["Manage membership plans"])
            UC_Trainers(["Manage trainers"])
            UC_Hours(["Set working hours"])
            UC_Assign(["Assign clients to trainer"])
            UC_Link(["Link trainer login"])
            UC_Rooms(["Manage rooms"])
        end

        subgraph Notify["Notifications and reports"]
            UC_RunNotices(["Run expiry notifications"])
            UC_Retry(["Retry failed notification"])
            UC_SendEmail(["Send email"])
            UC_Reports(["View reports:<br/>client activity, revenue, load"])
        end
    end

    Receptionist --- UC_SignIn
    Trainer --- UC_SignIn
    UC_SignIn -.- Auth0

    Receptionist --- UC_CheckIn
    Receptionist --- UC_Register
    Receptionist --- UC_Sell
    Receptionist --- UC_CancelMembership
    Receptionist --- UC_Visits
    Receptionist --- UC_Message
    Receptionist --- UC_Schedule
    Receptionist --- UC_Book
    Receptionist --- UC_ViewSchedule

    Trainer --- UC_ViewSchedule
    Trainer --- UC_MySchedule
    Trainer --- UC_ViewRooms

    Admin --- UC_Plans
    Admin --- UC_Trainers
    Admin --- UC_Rooms
    Admin --- UC_RunNotices
    Admin --- UC_Retry
    Admin --- UC_Reports

    Scheduler --- UC_RunNotices

    UC_CheckIn -. "«include»" .-> UC_FindClient
    UC_CheckIn -. "«include»" .-> UC_VerifyMembership
    UC_Sell -. "«include»" .-> UC_Payment
    UC_Book -. "«include»" .-> UC_VerifyMembership
    UC_Book -. "«include»" .-> UC_CheckConflicts
    UC_Schedule -. "«include»" .-> UC_CheckConflicts
    UC_Hours -. "«extend»" .-> UC_Trainers
    UC_Assign -. "«extend»" .-> UC_Trainers
    UC_Link -. "«extend»" .-> UC_Trainers
    UC_RunNotices -. "«include»" .-> UC_SendEmail
    UC_Retry -. "«include»" .-> UC_SendEmail
    UC_Message -. "«include»" .-> UC_SendEmail
    UC_SendEmail --- SendGrid
```
