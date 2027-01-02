using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Common.Pagination;

public record PagedResult<T>(IEnumerable<T> Items, int Page, int RowsPerPage, int TotalCount, int TotalPages);

public interface IPaginationService
{
    /// <summary>
    /// Filters any query by a search string, then returns one page of it.
    /// </summary>
    /// <param name="query">Must already be ordered, or pages can overlap.</param>
    /// <param name="projection">Turns each row of the page into what the caller receives.</param>
    /// <param name="searchBy">The text values to search. A row matches when any one contains the search string.</param>
    /// <param name="searchString">Case does not matter. Null or blank returns everything.</param>
    Task<PagedResult<TResult>> PaginateAsync<TEntity, TResult>(
        IQueryable<TEntity> query,
        Expression<Func<TEntity, TResult>> projection,
        Expression<Func<TEntity, string?>>[] searchBy,
        string? searchString = null,
        int page = 1,
        int rowsPerPage = PaginationService.DefaultRowsPerPage,
        CancellationToken cancellationToken = default);
}

public class PaginationService : IPaginationService
{
    public const int DefaultRowsPerPage = 10;
    public const int MaxRowsPerPage = 100;

    public async Task<PagedResult<TResult>> PaginateAsync<TEntity, TResult>(
        IQueryable<TEntity> query,
        Expression<Func<TEntity, TResult>> projection,
        Expression<Func<TEntity, string?>>[] searchBy,
        string? searchString = null,
        int page = 1,
        int rowsPerPage = DefaultRowsPerPage,
        CancellationToken cancellationToken = default)
    {
        rowsPerPage = Math.Clamp(rowsPerPage, 1, MaxRowsPerPage);
        // The upper bound keeps the Skip count from overflowing.
        page = Math.Clamp(page, 1, int.MaxValue / rowsPerPage);

        if (!string.IsNullOrWhiteSpace(searchString) && searchBy.Length > 0)
            query = query.Where(AnyContains(searchBy, searchString.Trim()));

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((page - 1) * rowsPerPage)
            .Take(rowsPerPage)
            .Select(projection)
            .ToListAsync(cancellationToken);

        return new(items, page, rowsPerPage, totalCount, (int)Math.Ceiling(totalCount / (double)rowsPerPage));
    }

    private static Expression<Func<TEntity, bool>> AnyContains<TEntity>(
        Expression<Func<TEntity, string?>>[] searchBy, string searchString)
    {
        // The user's %, _ and \ are ordinary characters, not wildcards.
        var pattern = $"%{searchString.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_")}%";

        // Collate: PostgreSQL cannot pattern-match the case-insensitive columns under their own collation.
        Expression<Func<string, bool>> contains =
            value => EF.Functions.ILike(EF.Functions.Collate(value, "default"), pattern, @"\");

        var row = Expression.Parameter(typeof(TEntity), "row");
        var any = searchBy
            .Select(field => Replace(contains.Body, contains.Parameters[0],
                Replace(field.Body, field.Parameters[0], row)))
            .Aggregate(Expression.OrElse);

        return Expression.Lambda<Func<TEntity, bool>>(any, row);
    }

    private static Expression Replace(Expression body, Expression from, Expression to) =>
        new Replacer(from, to).Visit(body)!;

    private sealed class Replacer(Expression from, Expression to) : ExpressionVisitor
    {
        public override Expression? Visit(Expression? node) => node == from ? to : base.Visit(node);
    }
}
