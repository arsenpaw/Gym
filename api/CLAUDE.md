# API (C# .NET)

Backend API for the fitness club system. It is the only owner of domain logic and data. See the root `CLAUDE.md` for the project overview. The designs are in `docs/Code/Specs/2026-10-05-api-foundation-design.md` and `docs/Code/Specs/2026-10-05-domain-model-and-architecture-design.md`.

## Stack

- .NET 10, ASP.NET Core controllers, Clean Architecture with DDD aggregates, repositories and a unit of work
- EF Core on SQL Server with migrations. There is no in-memory fallback.
- Auth0 JWT logins with roles
- Hangfire for scheduled jobs
- OpenAPI + Scalar API docs
- xUnit v3 tests on Microsoft.Testing.Platform
- Architecture rules: NetArchTest + Roslyn in `tests/FitnessClub.ArchitectureTests`

Package versions live only in `Directory.Packages.props`. Never put a `Version` on a `PackageReference`. `Newtonsoft.Json` is pinned to 13.0.4 because Hangfire.Core would otherwise pull a vulnerable 11.x (NU1903). `System.Security.Cryptography.Pkcs` is pinned to 10.0.15 because Microsoft.Data.SqlClient would otherwise pull a vulnerable 9.0.11 (NU1902/NU1903).

## Commands

Run from `api/`:

```sh
dotnet build
dotnet test                                                   # all tests
dotnet test --project tests/FitnessClub.UnitTests             # one project
dotnet test --project tests/FitnessClub.ArchitectureTests     # layer, boundary and DDD rules
dotnet test --project tests/FitnessClub.UnitTests --filter-class "FitnessClub.UnitTests.Domain.MembershipPlanTests"
dotnet test --project tests/FitnessClub.IntegrationTests --filter-method "*Create_as_admin_returns_201_with_location"
dotnet run --project src/FitnessClub.Api                      # http://localhost:5080 (Development)
```

- **Tests need Docker running.** Integration tests start one SQL Server container (Testcontainers, `mcr.microsoft.com/mssql/server:2022-latest`) for the whole run. The first run pulls the image.
- **Running locally needs SQL Server:** start `db` from compose and set `ConnectionStrings:FitnessClub` (see "Persistence"). Without it, startup fails with `InvalidOperationException` naming the setting.
- **Filters need `--project`.** Filters like `--filter-class` and `--filter-method` only work together with `--project`. Run against the whole solution, the test project with no matching tests fails with "zero tests ran".
- **Development URLs:** `/scalar` and `/swagger` (API docs; use **Authorize** to paste an Auth0 access token), `/openapi/v1.json`, `/hangfire` (from your own machine only), `/health`.
- **Running locally needs Auth0 settings,** otherwise startup fails with `OptionsValidationException`. They live in `src/FitnessClub.Api/appsettings.Development.json`, which is gitignored, so create it on a fresh clone:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "Auth0": {
    "Domain": "<tenant>.eu.auth0.com",
    "Audience": "https://api.fitnessclub",
    "RolesClaim": "https://fitnessclub/roles"
  }
}
```

## Layout

```
src/FitnessClub.Domain          aggregates, value objects (SharedKernel), domain services, repository interfaces; BCL only
src/FitnessClub.Application     I*Service + internal services, request/response records, IUnitOfWork, Roles
src/FitnessClub.Infrastructure  internal DbContext, configurations, repositories, UnitOfWork, Hangfire
src/FitnessClub.Api             controllers, Auth0 setup, exception → problem details, Program.cs
tests/FitnessClub.UnitTests     Domain rules only (no repositories, no Infrastructure)
tests/FitnessClub.IntegrationTests  HTTP tests, repository round-trips, and service tests (Services/) on SQL Server via FitnessClubApiFactory
tests/FitnessClub.ArchitectureTests layer, boundary, DDD and no-comment rules
```

Which project may reference which: Domain ← Application ← Infrastructure ← Api. Domain uses only the BCL. Application uses only Domain and DI abstractions, never EF Core or `IQueryable`. Api uses Infrastructure only in `Program` and Domain only to map `DomainException`. `FitnessClub.ArchitectureTests` enforces all of this.

## Conventions

- **Adding a feature area:**
  1. Aggregate root (sealed, private setters, factory method) and `I{Root}Repository` in Domain. Child entities and value objects stay inside the aggregate.
  2. `DbSet` on `FitnessClubDbContext`, an `IEntityTypeConfiguration` (owned types for children), and an internal `{Root}Repository : Repository<{Root}>` registered in `AddInfrastructure()`.
  3. `I{Name}Service` plus an internal `{Name}Service` in Application, registered in `AddApplication()`. Load aggregates through repositories, call domain methods, then call `IUnitOfWork.SaveChangesAsync` once.
  4. A controller in Api that injects only the `I{Name}Service`.
- **No comments** in C# code. `SourceCodeTests` fails on any `//`, `/* */` or `///`.
- **Concurrency:** every aggregate root has a shadow `Version` token, re-stamped when the root or an owned child changes. A stale save becomes `ConflictException` → 409.
- **Validation is two layers:**
  - DataAnnotations on request records check the shape of input. `[ApiController]` returns 400 automatically.
  - Entities check their own rules and throw `DomainException`.
- **Errors:** `ExceptionToProblemDetailsHandler` maps `DomainException` → 400, `NotFoundException` → 404, `ConflictException` → 409, and anything else → 500 with a generic message. Every error body is `application/problem+json`.
- **Auth:**
  - Every endpoint requires a logged-in user (fallback policy). Public endpoints must say `.AllowAnonymous()`.
  - Controllers use `[Authorize(Roles = ...)]` with the `Roles` constants. A method-level `[Authorize]` adds to the class-level one.
- **Time:** use the injected `TimeProvider`, never `DateTime.UtcNow`. Domain methods take `DateTimeOffset now` and read dates in its offset, so pass club-local time.
- **Uniqueness:** services check unique values first so they can return a clear message. If two requests race past that check, SQL Server's unique index rejects the second save, and `UnitOfWork` turns errors 2601/2627 into `ConflictException` → 409. A save rejected for a stale `Version` → 409 as well, and SQL Server rolls the whole save back.
- **Recurring jobs** are registered only in `Infrastructure/BackgroundJobs/RecurringJobs.Register`, which `UseInfrastructureAsync` calls at startup.
- **Integration tests:**
  - `factory.CreateClientWithRoles(Roles.Admin)` signs in through the `X-Test-Roles` header. `factory.CreateClient()` is anonymous.
  - Each `FitnessClubApiFactory` (one per test class) gets its own database in the shared container. The API migrates it at startup, including `SeedMockData`, and then `TestDatabase.DeleteAllRows` empties every `dbo` table, so tests start with no rows. Tests in the same class share the database, so use unique names and phones: SQL Server enforces unique indexes and foreign keys (save a plan before buying a membership with it).
  - Repository tests derive from `PersistenceTestBase`. Each of its helpers runs in its own DI scope.
  - Service tests (`Services/`) derive from `ServiceTestBase`. It empties the database before each test and opens one DI scope for the test. Services are built with real repositories and a `CountingUnitOfWork` (`SaveCount`). Seed with `repository.Add(...)` then `SeedAsync()`, because unlike in-memory fakes, queries don't see unsaved rows. `TestData` lives in `UnitTests/Domain` and is linked into this project.
  - Hangfire keeps process-wide statics (`JobStorage.Current`, its log provider). Don't build and dispose a second host inside the `Hangfire storage` collection, or the job test's worker logs through a disposed host and hangs.
- **Warnings are errors.** In tests, pass `TestContext.Current.CancellationToken` to every async call.

## OpenAPI document (UI contract)

- Every Debug build writes `ui/openapi/fitnessclub.json` (`Microsoft.Extensions.ApiDescription.Server`). The UI generates its client from it, so commit it with API changes.
- `OperationIdTransformer` names operations `{Controller}_{Action}`. Renaming an action renames the UI's generated hook.
- Numbers are strict (`JsonNumberHandling.Strict` for MVC and `ConfigureHttpJsonOptions`): `"100"` is a 400, and the document types numbers as numbers.
- Declare `[ProducesResponseType(StatusCodes.Status201Created)]` on `CreatedAtAction` actions and `Status204NoContent` on `NoContent()` actions. Never add class-level response attributes or `[Produces]`.
- While the build generates the document, `BuildTimeDocument` supplies placeholder Auth0 and connection-string settings, removes hosted services (the Hangfire server), and `Program` skips `UseInfrastructureAsync()`, so nothing connects to a database.

## Persistence

- **`ConnectionStrings:FitnessClub` is required.** EF Core and Hangfire both use SQL Server. At startup, `UseInfrastructureAsync()` runs `Database.MigrateAsync()` before anything else touches the database (including the Hangfire dashboard), so a fresh, empty server works on the first start.
- **Migrations** live in `src/FitnessClub.Infrastructure/Persistence/Migrations`:
  - `InitialCreate` builds the schema.
  - `SeedMockData` fills the database with demo data from `MockData.cs`: plans, rooms, trainers, 16 clients with membership histories, visits, payments, a schedule from 4 weeks back to 2 weeks ahead, bookings and notifications. Dates are relative to the moment the migration runs. All seeded ids start with `5eed`, and `Down` deletes only those rows and the rows that belong to them.
- **Adding a migration.** Run from `api/`. It needs `dotnet tool install --global dotnet-ef`. Any connection string works, because nothing connects:

  ```sh
  dotnet build
  ConnectionStrings__FitnessClub="Server=localhost;TrustServerCertificate=True" dotnet ef migrations add <Name> --no-build --project src/FitnessClub.Infrastructure --startup-project src/FitnessClub.Api --output-dir Persistence/Migrations
  ```

  Then remove the generated comments (`// <auto-generated />`, `/// <inheritdoc />`) and make the class `internal`, otherwise the architecture tests fail. Without `dotnet build` first, `--no-build` uses the old assembly and the migration repeats earlier ones. EF refuses to migrate while the model has changes without a migration (`dotnet ef migrations has-pending-model-changes`).
- **Local SQL Server:** start `db` from `deploy/docker-compose.yml`, then set the connection string in user secrets:

  ```sh
  dotnet user-secrets --project src/FitnessClub.Api set "ConnectionStrings:FitnessClub" "Server=localhost,1433;Database=FitnessClub;User Id=sa;Password=<DB_SA_PASSWORD>;TrustServerCertificate=True"
  ```

## Auth0 setup (one time)

1. **Create an API.** Its identifier becomes `Auth0:Audience`. In its settings, turn on **RBAC**.
2. **Create roles** `Admin`, `Receptionist`, `Trainer`, and assign them to users.
3. **Add a Post-Login Action** (Actions → Triggers → post-login) that puts the roles into the token:

   ```js
   exports.onExecutePostLogin = async (event, api) => {
     api.accessToken.setCustomClaim('https://fitnessclub/roles', event.authorization?.roles ?? []);
   };
   ```

4. **Settings:**
   - `Auth0:Domain` is the tenant domain, without `https://`.
   - `Auth0:RolesClaim` defaults to `https://fitnessclub/roles`.
   - Machine-to-machine test tokens have no roles, so they get 403 on role-protected endpoints.

## Email (Twilio SendGrid)

- Expiry notices, reminders and promotions are sent by `SendGridNotificationSender` (SendGrid v3 REST API, typed `HttpClient`). Without `SendGrid:ApiKey`, they go to `LoggingNotificationSender` and only appear in the log. That is the default locally and in tests.
- The two HTML templates are embedded resources in `src/FitnessClub.Infrastructure/Notifications/Templates/`, filled by `EmailTemplates` (`{{Token}}`, values HTML-encoded). Inline CSS only, because email clients drop `<style>` and SVG.
- To send real email locally, set the SendGrid settings in user secrets. The from-address must be verified in SendGrid:

  ```sh
  dotnet user-secrets --project src/FitnessClub.Api set "SendGrid:ApiKey" "SG.<key>"
  dotnet user-secrets --project src/FitnessClub.Api set "SendGrid:FromAddress" "<verified sender>"
  ```

- `SendGridNotificationSenderTests` use a stub `HttpMessageHandler`, so no network or container is needed.

## Hangfire

- Storage is SQL Server (the `HangFire` schema in the same database).
- The dashboard is at `/hangfire`, only in Development and only from your own machine.
