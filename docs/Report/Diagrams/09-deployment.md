# Deployment Diagram

Docker Compose services, networks and external services (Auth0, SendGrid).

```mermaid
flowchart LR
    Browser["🖥 Browser<br/>React SPA"]

    subgraph Compose["docker compose"]
        subgraph Frontend["network: frontend"]
            UI["ui<br/>nginx :8080<br/>static files + proxy /api/"]
        end
        API["api<br/>ASP.NET Core :8080<br/>REST + Hangfire server"]
        subgraph Backend["network: backend"]
            DB[("db<br/>SQL Server 2022<br/>dbo + HangFire schemas")]
        end
    end

    Auth0["🔐 Auth0<br/>login, JWT, roles"]
    SendGrid["✉ Twilio SendGrid<br/>v3 mail API"]

    Browser -- "HTTPS :8081" --> UI
    UI -- "/api/* (same origin, no CORS)" --> API
    API -- "EF Core / Hangfire storage" --> DB
    Browser -- "Universal Login, access token" --> Auth0
    API -- "validates JWT (JWKS)" --> Auth0
    API -- "POST /v3/mail/send" --> SendGrid
```
