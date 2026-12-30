using System.ComponentModel.DataAnnotations;
using GendieselHRIS.Api.Common;
using GendieselHRIS.Api.Common.Auth;
using GendieselHRIS.Api.Domain;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace GendieselHRIS.Api.Features.Auth;

public record RegisterUserCommand(
    [Required, EmailAddress] string Email,
    [Required] string Password,
    [Required, MaxLength(100)] string FirstName,
    [Required, MaxLength(100)] string LastName,
    [Required] string Role) : IRequest<RegisterUserResult>;

public record RegisterUserResult(Guid? UserId, string[] Errors);

/// <summary>Published after an account is created, for other slices to react to.</summary>
public record UserRegistered(Guid UserId, string FullName, string Role) : INotification;

public class RegisterUserHandler(UserManager<ApplicationUser> users, IPublisher publisher)
    : IRequestHandler<RegisterUserCommand, RegisterUserResult>
{
    public async Task<RegisterUserResult> Handle(RegisterUserCommand request, CancellationToken cancellationToken)
    {
        var role = Roles.All.FirstOrDefault(r => r.Equals(request.Role, StringComparison.OrdinalIgnoreCase));
        if (role is null)
            return new(null, [$"Role must be one of: {string.Join(", ", Roles.All)}."]);

        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FirstName = request.FirstName,
            LastName = request.LastName
        };

        var created = await users.CreateAsync(user, request.Password);
        if (!created.Succeeded)
            return new(null, [.. created.Errors.Select(e => e.Description)]);

        var assigned = await users.AddToRoleAsync(user, role);
        if (!assigned.Succeeded)
        {
            await users.DeleteAsync(user);
            return new(null, [.. assigned.Errors.Select(e => e.Description)]);
        }

        await publisher.Publish(
            new UserRegistered(user.Id, $"{user.FirstName} {user.LastName}", role),
            cancellationToken);

        return new(user.Id, []);
    }
}

public record RegisteredUser(Guid Id);

public record RegisterUserErrors(string[] Errors);

public class RegisterUserEndpoint : IEndpoint
{
    public void Map(IEndpointRouteBuilder app) =>
        app.MapPost("/api/auth/register",
            async Task<Results<Created<RegisteredUser>, BadRequest<RegisterUserErrors>>> (
                RegisterUserCommand command, ISender sender, CancellationToken ct) =>
            {
                var result = await sender.Send(command, ct);
                return result.UserId is null
                    ? TypedResults.BadRequest(new RegisterUserErrors(result.Errors))
                    : TypedResults.Created((string?)null, new RegisteredUser(result.UserId.Value));
            })
            .RequireAuthorization(policy => policy.RequireRole(Roles.Admin));
}
