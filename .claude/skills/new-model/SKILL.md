---
name: new-model
description: Use when adding a model, entity, database table or CRUD screen to Gendiesel HRIS. Every new model has a GUID primary key and inherits BaseEntity, and gets vertical slices and a DataTable screen.
---

# Adding a model to Gendiesel HRIS

## Rules that always apply

- The primary key is a `Guid` named `Id`. Never `int`, `long` or a string key. Foreign keys are
  `Guid` too.
- The class inherits `BaseEntity`, which gives `Id`, `DateCreated`, `DateUpdated` and `IsActive`.
  Do not declare those again, and do not set the dates by hand: `AppDbContext` does.
- The one exception is a class that must derive from an ASP.NET Core Identity type, such as
  `ApplicationUser` or `ApplicationRole`. It uses the `<Guid>` version of that type and implements
  `IAuditable`.
- Deleting means setting `IsActive = false`. Rows are kept.

## Steps

1. **Model.** Add `backend/GendieselHRIS.Api/Models/<Name>.cs`.

   ```csharp
   public class Branch : BaseEntity
   {
       public string Name { get; set; } = string.Empty;
   }
   ```

2. **Database.** In `Common/Persistence/AppDbContext.cs` add the `DbSet`, maximum lengths and
   indexes. PostgreSQL compares text case-sensitively, so a unique name or email also needs
   `.UseCollation(ignoreCase)`.

3. **Migration.**

   ```powershell
   dotnet ef migrations add Add<Name> --project backend/GendieselHRIS.Api --output-dir Common/Persistence/Migrations
   ```

   Read the generated file. A new required column on a table that has rows needs a sensible
   default, for example `true` for `IsActive`. Note that `dotnet ef database update` uses the
   database in `.env`, which may hold real data.

4. **Slices.** Create `Features/<Name>s/` with one file per use case, copying
   `Features/Departments/`: create, list (searched and paged with `IPaginationService`), get by id, update and
   delete, plus the response record. Give every endpoint `RequireAuthorization`.

5. **Screens.** In `frontend/src/features/<name>s/`:
   - `api.ts`: `createCrudApi` and `createCrudHooks`.
   - `<Name>sSection.tsx`: the columns and row actions, rendered by `DataList`, which loads through
     the get hook and gives search, rows per page, numbering and page buttons.
   - `<Name>CreateView.tsx`: `CreateView`, with each input having a `name` and a `value`.

   Add the routes in `App.tsx` and a sidebar link with its own colour in
   `features/layout/AppLayout.tsx`.

6. **Check.** Add cases to `tests/smoke.mjs`, then run `npm run build` and `npm run lint` in
   `frontend`. The test needs an empty, throwaway database, never the one in `.env`.
