# Fitness Club

Staff portal for a fitness club: clients, memberships, visits, trainers, rooms, bookings, expiry notifications and reports.
.NET 10 API + React UI + SQL Server, all in Docker.

## Live demo

https://gym.arsenhome.win

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin.demo@example.com` | `4T9w8XKtgGxe#93` |
| Receptionist | `reception.demo@example.com` | `7UNY3Nqjisgm#73` |
| Trainer | `olena.kovalenko@example.com` | `V2adqbrHTize#11` |

## Run

Needs Docker Desktop. On Apple silicon, SQL Server runs under amd64 emulation.

```sh
cp deploy/.env.example deploy/.env                          # works as is for local dev
docker compose -f deploy/docker-compose.yml up --build -d   # first start takes a few minutes
docker compose -f deploy/docker-compose.yml ps              # wait until all three are healthy
```

| What | URL |
|------|-----|
| UI | http://localhost:8081 |
| API docs (Scalar) | http://localhost:8080/scalar |
| Health | http://localhost:8080/health |

Sign in with the same test accounts as the live demo (details in [Demo Data and Users](docs/Code/Demo%20Data%20and%20Users.md)). The API migrates and seeds mock data on first start.

Stop with `docker compose -f deploy/docker-compose.yml down`. Add `-v` to wipe the database too.
To run without Docker: `dotnet run --project src/FitnessClub.Api` from `api/` and `npm run dev` from `ui/`. The API needs a SQL Server connection string (`ConnectionStrings:FitnessClub`) and the Auth0 settings. All settings, with comments, are in `deploy/.env.example`.

## Patterns used

Diagrams (use cases, UML classes, architecture, sequences) and the full pattern catalogue with GRASP and SOLID are in [docs/Code/Design](docs/Code/Design/).

### GoF patterns

Ten GoF patterns, each with where it lives and a shortened excerpt from the code. Paths under `api/src/` start with the project name.

| Pattern | Kind | Where |
|---|---|---|
| Strategy | behavioral | `INotificationSender`, `TimeProvider` |
| Adapter | structural | `SendGridNotificationSender`, repositories, `AccessTokenBridge` |
| Facade | structural | `I{Name}Service` per area |
| Factory Method | creational | `Client.Register`, `Trainer.Hire`, `Notification.MembershipExpiring` |
| Singleton | creational | `EmailTemplates`, the UI's `QueryClient` |
| Template Method | behavioral | `EmailTemplates` |
| Command | behavioral | `ExpiryNotificationJob` (Hangfire) |
| Chain of Responsibility | behavioral | `ExceptionToProblemDetailsHandler`, axios interceptors |
| Observer | behavioral | TanStack Query subscriptions |
| Decorator | structural (tests) | `CountingUnitOfWork` |

**Strategy.** Two interchangeable ways to deliver a notification. Startup picks one: SendGrid when an API key is set, otherwise the log. The services that send never know which one they got. `TimeProvider` is a strategy too: tests swap in `FakeTimeProvider`.
`FitnessClub.Application/Abstractions/INotificationSender.cs`, `FitnessClub.Infrastructure/DependencyInjection.cs`

```csharp
public interface INotificationSender
{
    Task SendAsync(Notification notification, CancellationToken cancellationToken);
}

if (string.IsNullOrWhiteSpace(configuration["SendGrid:ApiKey"]))
    services.AddScoped<INotificationSender, LoggingNotificationSender>();
else
    services.AddHttpClient<INotificationSender, SendGridNotificationSender>(...);
```

**Adapter.** Fits an outside API to an interface the app owns. `SendGridNotificationSender` turns `SendAsync(notification)` into a SendGrid REST call. Repositories turn EF Core's `DbSet` into domain repository interfaces. In the UI, `AccessTokenBridge` turns the Auth0 hook into a plain token function for the HTTP client.
`FitnessClub.Infrastructure/Notifications/SendGridNotificationSender.cs`, `FitnessClub.Infrastructure/Persistence/Repositories/`, `ui/src/auth/AccessTokenBridge.tsx`

```csharp
internal sealed class SendGridNotificationSender(HttpClient http, IOptions<SendGridOptions> options) : INotificationSender
{
    public async Task SendAsync(Notification notification, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "v3/mail/send") { Content = JsonContent.Create(Mail(notification, sendGrid)) };
        using var response = await http.SendAsync(request, cancellationToken);
    }
}

internal sealed class ClientRepository(FitnessClubDbContext db) : Repository<Client>(db), IClientRepository
```

**Facade.** One service per area hides repositories, aggregates and the unit of work behind a few calls. A controller depends only on the service interface.
`FitnessClub.Application/Clients/IClientService.cs`, `ClientService.cs` (same shape in every area)

```csharp
public async Task<VisitResponse> CheckInAsync(Guid id, CancellationToken cancellationToken)
{
    var client = await FindAsync(id, cancellationToken);
    var visit = client.CheckIn(timeProvider.GetLocalNow());
    visits.Add(visit);
    await unitOfWork.SaveChangesAsync(cancellationToken);
    return VisitResponse.FromEntity(visit);
}
```

**Factory Method** (static factory variant). Aggregates have private constructors. A named static method creates them and checks the rules, so an invalid object can't exist.
`FitnessClub.Domain/Clients/Client.cs`, `Trainers/Trainer.cs`, `Notifications/Notification.cs`, value objects' `Create`/`Of`

```csharp
public static Client Register(PersonName name, DateOnly dateOfBirth, EmailAddress email, PhoneNumber? phone, DateTimeOffset now)
{
    var client = new Client { RegisteredAt = now };
    client.UpdateProfile(name, dateOfBirth, email, phone, now);
    return client;
}
```

**Singleton** (container-managed). The DI container keeps exactly one `EmailTemplates`, which loads its HTML once. The UI creates one `QueryClient` for the whole app.
`FitnessClub.Infrastructure/DependencyInjection.cs`, `ui/src/app/App.tsx`

```csharp
services.AddSingleton<IEmailTemplates, EmailTemplates>();
```
```tsx
const [queryClient] = useState(createQueryClient);
```

**Template Method** (template fill variant). Fixed HTML email layouts with `{{Token}}` slots. Only the values change. A missing value stops the email from being built.
`FitnessClub.Infrastructure/Notifications/EmailTemplates.cs`, `Notifications/Templates/*.html`

```html
<h1>Your membership ends on {{EndsOn}}</h1>
```
```csharp
private static string Fill(string template, IReadOnlyDictionary<string, string> values) =>
    Placeholder().Replace(template, match =>
        values.TryGetValue(match.Groups[1].Value, out var value)
            ? WebUtility.HtmlEncode(value)
            : throw new InvalidOperationException(...));
```

**Command.** Hangfire stores the call as a job in SQL Server and runs it later, outside the HTTP request. The job is the command, Hangfire is the invoker and the notification service is the receiver.
`FitnessClub.Infrastructure/BackgroundJobs/ExpiryNotificationJob.cs`

```csharp
internal sealed class ExpiryNotificationJob(IExpiryNotificationService notifications)
{
    [DisableConcurrentExecution(timeoutInSeconds: 600)]
    public Task RunAsync(CancellationToken cancellationToken) => notifications.RunAsync(cancellationToken);
}
```

**Chain of Responsibility.** Each handler either deals with the request or passes it on. In the API, the exception handler in the ASP.NET Core pipeline turns exceptions into RFC 7807 responses. In the UI, axios interceptors add the token and reject HTML responses.
`FitnessClub.Api/ErrorHandling/ExceptionToProblemDetailsHandler.cs`, `ui/src/api/http.ts`

```csharp
var (status, title, detail) = exception switch
{
    DomainException e => (StatusCodes.Status400BadRequest, "Invalid request", e.Message),
    NotFoundException e => (StatusCodes.Status404NotFound, "Not found", e.Message),
    ConflictException e => (StatusCodes.Status409Conflict, "Conflict", e.Message),
    _ => (StatusCodes.Status500InternalServerError, "Server error", "An unexpected error occurred."),
};
```
```ts
httpClient.interceptors.request.use(async (config) => {
  const token = await accessTokenProvider?.();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**Observer.** A screen that uses a generated query hook subscribes to that query in the `QueryClient` cache. After a change, the code invalidates the query and every subscribed screen refetches. `MutationCache.onError` watches every change and shows one error toast.
`ui/src/app/queryClient.ts`, `ui/src/features/*`

```tsx
const client = useClientsGet(clientId);
queryClient.invalidateQueries({ queryKey: getReportsRevenueQueryKey() });
```

**Decorator** (tests). Wraps the real unit of work, counts saves and passes each call on. Service tests check that every use case saves exactly once.
`api/tests/FitnessClub.IntegrationTests/Services/CountingUnitOfWork.cs`

```csharp
public sealed class CountingUnitOfWork(IUnitOfWork inner) : IUnitOfWork
{
    public int SaveCount { get; private set; }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        SaveCount++;
        await inner.SaveChangesAsync(cancellationToken);
    }
}
```

**How they work together.** One expiry run goes through most of them: Hangfire runs the **Command** → it calls the **Facade** `IExpiryNotificationService` → the repository (**Adapter**) loads clients → `EmailTemplates` (**Template Method**, **Singleton**) builds the email → `Notification.MembershipExpiring` (**Factory Method**) creates the notice → the **Strategy** `INotificationSender` sends it through the SendGrid **Adapter**. If it was started over HTTP and fails, the **Chain of Responsibility** returns a problem details response.

### Other patterns

**Backend**
- **Clean Architecture:** Domain ← Application ← Infrastructure ← Api. Architecture tests (NetArchTest + Roslyn) enforce it.
- **DDD:** sealed aggregate roots with private setters and factory methods; value objects in `Domain/SharedKernel` (`Money`, `PhoneNumber`, `TimeSlot`…); a domain service (`SessionScheduler`); `DomainException` for broken rules.
- **Repository + Unit of Work:** repository interfaces in Domain, `IUnitOfWork` in Application, EF Core implementations in Infrastructure. One `SaveChangesAsync` per use case.
- **Service layer + DI:** controllers depend only on `I{Name}Service`; each layer registers itself (`AddApplication()`, `AddInfrastructure()`).
- **DTOs + two-layer validation:** request/response records with DataAnnotations for shape, entities for business rules.
- **Optimistic concurrency:** a shadow `Version` token on every aggregate; a stale save → 409.
- **Exception → Problem Details:** one handler maps exceptions to RFC 7807 responses (400/404/409/500).
- **Separate read side for reports:** `IReportQueries` queries the database directly instead of loading aggregates.
- **Background job:** the Hangfire job `membership-expiry-notifications` sends expiry notices. It is registered with `Cron.Never()`, so for now notices go out only when an admin runs them (`POST /api/notifications/run`, or the job from the Hangfire dashboard).
- **Injected clock:** `TimeProvider` instead of `DateTime.UtcNow`, so time is testable.
- **Role-based auth:** Auth0 JWT, an "authenticated" fallback policy, `[Authorize(Roles = …)]`.

**Frontend**
- **Feature folders:** `ui/src/features/*`.
- **Contract-first API client:** generated by Orval from the API's OpenAPI document.
- **Server state:** TanStack Query.
- **Route guards:** `RequireRole`.
- **Reverse proxy:** nginx serves the UI and proxies `/api/` to the API, so there's one origin and no CORS.

**Tests:** unit tests for domain rules, integration tests on real SQL Server (Testcontainers), and architecture tests.
