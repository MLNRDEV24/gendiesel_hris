using GendieselHRIS.Api.Auth;
using GendieselHRIS.Api.Features.Auth;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GendieselHRIS.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(ISender sender) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<AccessToken>> Login(LoginCommand command, CancellationToken ct)
    {
        var token = await sender.Send(command, ct);
        return token is null ? Unauthorized() : token;
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterUserCommand command, CancellationToken ct)
    {
        var result = await sender.Send(command, ct);
        return result.UserId is null
            ? BadRequest(new { errors = result.Errors })
            : StatusCode(StatusCodes.Status201Created, new { id = result.UserId });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<CurrentUser>> Me(CancellationToken ct)
    {
        var userId = User.FindFirst(JwtRegisteredClaimNames.Sub)!.Value;
        var user = await sender.Send(new GetCurrentUserQuery(userId), ct);
        return user is null ? Unauthorized() : user;
    }
}
