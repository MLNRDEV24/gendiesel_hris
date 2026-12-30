using Microsoft.EntityFrameworkCore;

namespace GendieselHRIS.Api.Common.Pagination;

public record PagedResult<T>(List<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);

public interface IPaginationService
{
    /// <summary>Pages any query. The query must already be ordered, or pages can overlap.</summary>
    Task<PagedResult<T>> PaginateAsync<T>(
        IQueryable<T> query, int page, int pageSize, CancellationToken cancellationToken);
}

public class PaginationService : IPaginationService
{
    public const int DefaultPageSize = 10;
    public const int MaxPageSize = 100;

    public async Task<PagedResult<T>> PaginateAsync<T>(
        IQueryable<T> query, int page, int pageSize, CancellationToken cancellationToken)
    {
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);
        // The upper bound keeps the Skip count from overflowing.
        page = Math.Clamp(page, 1, int.MaxValue / pageSize);

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new(items, page, pageSize, totalCount, (int)Math.Ceiling(totalCount / (double)pageSize));
    }
}
