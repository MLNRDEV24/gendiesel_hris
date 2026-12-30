namespace GendieselHRIS.Api.Common;

/// <summary>Implemented by each slice to map its own route. Found automatically at startup.</summary>
public interface IEndpoint
{
    void Map(IEndpointRouteBuilder app);
}

public static class EndpointExtensions
{
    public static IEndpointRouteBuilder MapSliceEndpoints(this IEndpointRouteBuilder app)
    {
        var endpoints = typeof(IEndpoint).Assembly.GetTypes()
            .Where(type => type is { IsClass: true, IsAbstract: false } && type.IsAssignableTo(typeof(IEndpoint)));

        foreach (var type in endpoints)
            ((IEndpoint)Activator.CreateInstance(type)!).Map(app);

        return app;
    }
}
