# Gendiesel HRIS

- **Backend:** ASP.NET Core Web API (.NET 10), Entity Framework Core + SQL Server, ASP.NET Core Identity, JWT, MediatR, SignalR
- **Frontend:** React + TypeScript (Vite), axios, TanStack Query, SignalR client

## Structure (vertical slices)

Code is grouped by feature, not by technical layer.

```text
backend/GendieselHRIS.Api/
  Features/Auth/            Login, RegisterUser, GetCurrentUser
  Features/Notifications/   SignalR hub and event handlers
  Domain/                   Entities
  Common/                   IEndpoint, JWT, EF Core DbContext and migrations
frontend/src/
  features/                 auth, dashboard, notifications
  shared/                   axios client
```

To add a use case, create one file in its feature folder holding the request, the handler and an
`IEndpoint`. It is mapped automatically, so `Program.cs` does not change.

## First-time setup

Needs the .NET 10 SDK or newer, the .NET 10 runtime, Node.js 22.12+ and SQL Server.

1. Set your SQL Server instance in `backend/GendieselHRIS.Api/appsettings.Development.json`.
2. Set the development secrets (stored outside the repository):

   ```powershell
   dotnet user-secrets set "Jwt:Key" "<random string, 32+ characters>" --project backend/GendieselHRIS.Api
   dotnet user-secrets set "Seed:AdminPassword" "<8+ chars with upper, lower, digit, symbol>" --project backend/GendieselHRIS.Api
   ```

3. Restore tools and packages:

   ```powershell
   dotnet tool restore
   npm install --prefix frontend
   ```

## Run

```powershell
dotnet run --project backend/GendieselHRIS.Api --launch-profile http
```

```powershell
npm run dev --prefix frontend
```

Open http://localhost:5173 and sign in as `admin@gendiesel.local` with your `Seed:AdminPassword`.
In Development the API applies migrations and seeds the roles and admin account on startup.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/login` | Anyone |
| GET | `/api/auth/me` | Signed in |
| POST | `/api/auth/register` | Admin |
| WS | `/hubs/notifications` | Signed in |

## Add a migration

```powershell
dotnet ef migrations add <Name> --project backend/GendieselHRIS.Api --output-dir Common/Persistence/Migrations
```
