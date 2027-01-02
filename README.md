# Gendiesel HRIS

- **Backend:** ASP.NET Core Web API (.NET 10), Entity Framework Core + PostgreSQL, ASP.NET Core Identity, JWT, MediatR, SignalR
- **Frontend:** React + TypeScript (Vite), Preline UI on Tailwind CSS, React Router, Recharts, Lucide icons, axios, TanStack Query, SignalR client

## Structure (vertical slices)

Code is grouped by feature, not by technical layer.

```text
backend/GendieselHRIS.Api/
  Features/Dashboard/       Summary counts for the charts
  Features/Positions/       Job positions, each in a department, that employees are assigned to
  Features/Auth/            Login, GetCurrentUser
  Features/Departments/     Department create, read, update, deactivate
  Features/Employees/       Employee create, read, update, deactivate
  Features/LeaveTypes/      Leave type create, read, update, deactivate
  Features/ManpowerForms/   Manpower form create, read, update, deactivate
  Features/Notifications/   SignalR hub and event handlers
  Models/                   Entities
  Common/                   IEndpoint, JWT, pagination, EF Core DbContext and migrations
frontend/src/
  features/                 one folder per page or concern (layout, dashboard, employees, ...)
  components/               shared Preline-styled UI (form builder, create view, table, pagination)
  helpers/                  axios client, generic CRUD calls and hooks
```

To add a use case, create one file in its feature folder holding the request, the handler and an
`IEndpoint`. It is mapped automatically, so `Program.cs` does not change.

In the frontend, a CRUD's create and edit page is a short `CreateView`: list the inputs
(each needs a `name` and a `value`) and map the values to the request body.

## First-time setup

Needs the .NET 10 SDK or newer, the .NET 10 runtime, Node.js 22.12+ and PostgreSQL 15 or newer.

1. Tell the API where PostgreSQL is. This takes either form, and the database is created for you:

   ```powershell
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=gendiesel_hris;Username=postgres;Password=<password>" --project backend/GendieselHRIS.Api
   ```

   A hosted database URL such as `postgresql://user:password@host/database?sslmode=require` also works.
   Instead of user secrets, you can put settings in a `.env` file in the repository root, such as
   `ConnectionStrings__DefaultConnection=postgresql://...`. It is read in Development only and git
   ignores it. Never put a password in any other file in this repository.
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
In Development the API applies migrations and seeds the roles and admin account on startup. Set
`Seed:EmployeeEmail` and `Seed:EmployeePassword` as well to get an account with the Employee role.
`Seed:HrEmail`/`Seed:HrPassword` and `Seed:ManagerEmail`/`Seed:ManagerPassword` do the same for
the HR and Manager roles.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/login` | Anyone |
| POST | `/api/auth/logout` | anyone |
| GET | `/api/auth/me` | Signed in |
| POST | `/api/employees/{id}/account` | Admin |
| GET | `/api/departments`, `/api/departments/{id}` | Signed in |
| POST, PUT, DELETE | `/api/departments` | Admin, HR |
| GET, POST, PUT, DELETE | `/api/employees` | Admin, HR |
| GET, POST, PUT, DELETE | `/api/manpower-forms` | Admin, HR, Manager |
| GET | `/api/leave-types`, `/api/leave-types/{id}` | Signed in |
| POST, PUT, DELETE | `/api/leave-types`, `/api/leave-types/{id}` | Admin, HR |
| GET, POST, PUT, DELETE | `/api/roles` | Admin |
| GET | `/api/audit-logs`, `/api/audit-logs/{id}` | Admin |
| GET | `/api/dashboard` | Admin, HR |
| GET | `/api/leave-balances`, `/api/leave-balances/{id}` | Signed in (own only, unless Admin or HR) |
| POST, PUT, DELETE | `/api/leave-balances` | Admin, HR |
| GET, POST, PUT, DELETE | `/api/leave-request-forms` | Signed in (see Leave) |
| POST | `/api/leave-request-forms/{id}/approve` | The employee's manager, Admin, HR |
| GET | `/api/notifications` | Signed in |
| POST | `/api/notifications/read` | Signed in |
| GET | `/api/pages` | Admin |
| POST | `/api/pages/views` | Signed in |
| GET | `/api/positions`, `/api/positions/{id}` | any signed-in user |
| POST, PUT, DELETE | `/api/positions`, `/api/positions/{id}` | Admin, HR |
| WS | `/hubs/notifications` | Signed in |

## Data conventions

All keys are GUIDs. Entities derive from `BaseEntity` (`Id`, `DateCreated`, `DateUpdated`, `IsActive`);
the dates are set on save. Deleting a department, employee, leave type or manpower form marks it inactive instead of removing the row.

## Audit log

`Common/Auditing/AuditLogMiddleware.cs` records every create, read, update and delete call to the API,
including refused ones: the response code, the user and employee ids, and the JSON body with
passwords and tokens masked. `/api/auth/me` and the log's own pages are left out. Admins read it on
the Audit log page; there is no way to change or remove entries through the app.

## Leave

Any account with an employee record can file for leave. `LeaveRequestService.ApplyForLeaveAsync` saves
the request form, then its dates (`LeaveDate`) under the form's id, and a `Notification` for the
employee's manager, all in one transaction. A signed-in manager also gets it at once over SignalR.

`ApproveForLeaveAsync` approves a pending request after checking that the employee is active and the
request is theirs. The employee's manager (the Manager field on their record), HR or an admin may do it.
People see their own requests; managers also see those of people who report to them. The owner can
change or cancel a request only while it is pending.

Approving takes one day off the balance for each approved date of a paid type; cancelling or rejecting
the request gives it back. A date the balance cannot cover, and any date of an unpaid type, is recorded as
leave without pay (LWOP). A request with LWOP on it cannot be deleted or un-approved, and an unpaid leave
type cannot be deleted. A paid type needs a balance for the employee before it can be approved.

## Page views

The web app reports each screen it opens to `/api/pages/views`, and the `Page` model keeps one row
per screen with its view count. Record ids are left out, so all edit screens of one kind count as one.
Admins read the counts on the Page views page. These reports are left out of the audit log.

## Add a migration

```powershell
dotnet ef migrations add <Name> --project backend/GendieselHRIS.Api --output-dir Common/Persistence/Migrations
```

## Accounts and roles

An account belongs to one employee, and an employee has at most one. An admin creates it while adding the
employee, or later from the Employees list. If an account with the employee's email already exists, it is linked instead. A
deactivated employee cannot sign in, unless they are an admin.

The built-in roles `Admin`, `HR`, `Manager` and `Employee` decide what people can do. A new
manpower form sends a live notification to every signed-in admin and HR user. A form's annual
salary budget is shown to and set by HR only, and is masked in the audit log.

Signing in sets the token in a cookie that is `HttpOnly`, `Secure` and `SameSite=Strict`, so page
scripts cannot read it. Browsers accept it over HTTPS and on `localhost`. Other roles can be added
on the Roles page, but they grant no extra access until the code checks for them.

## Managers

An employee may have a manager: `ManagerId` points at another employee. The manager must be active,
and chains of managers cannot form a circle.

## Lists

Every list endpoint accepts `search`, `page` (default 1) and `rowsPerPage` (default 10, maximum 100)
and returns `{ items, page, rowsPerPage, totalCount, totalPages }`. They share
`Common/Pagination/PaginationService.cs`, where each list names the fields to search.

## Testing

`tests/smoke.mjs` checks a running app end to end. It needs an empty database and leaves test rows
behind, so run it only against a throwaway one. The pipeline does this on every push.

## Deployment

`Dockerfile` builds one image in which the API also serves the React app.
`.github/workflows/ci-cd.yml` builds and checks everything on each push and pull request to
`main`, then deploys to [Render](https://render.com) when the checks pass on `main`.

The app runs on the Render service `srv-dcri2aks728c73coi7q0`. Its environment needs
`ConnectionStrings__DefaultConnection` (the PostgreSQL URL), `Jwt__Key`, `Seed__AdminEmail` and
`Seed__AdminPassword`.

The pipeline can deploy to that service after the checks pass. Add one of these as a GitHub Actions
secret: `RENDER_API_KEY` (from Render's account settings) or `RENDER_DEPLOY_HOOK_URL` (from the
service's settings). Without either, the deploy step is skipped.

If Render's own auto-deploy is on, Render also deploys every push without waiting for the checks.
Turn it off there to deploy only through the pipeline.
