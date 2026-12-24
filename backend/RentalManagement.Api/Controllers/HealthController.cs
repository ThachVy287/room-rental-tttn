using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentalManagement.Api.Data;

namespace RentalManagement.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var databaseConnected = false;
        try
        {
            databaseConnected = await dbContext.Database.CanConnectAsync(cancellationToken);
        }
        catch
        {
            // Health response should identify database failure without exposing connection details.
        }

        return Ok(new
        {
            api = "running",
            database = databaseConnected ? "connected" : "unavailable",
            checkedAt = DateTimeOffset.Now
        });
    }
}
