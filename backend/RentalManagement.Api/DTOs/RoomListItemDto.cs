
namespace RentalManagement.Api.DTOs;

public sealed record RoomListItemDto(
    ulong Id,
    string RoomCode,
    string RoomName,
    string? Description,
    decimal Area,
    decimal MonthlyPrice,
    decimal Deposit,
    string AddressLine,
    string? Ward,
    string? District,
    string City,
    string Status,
    bool IsFeatured,
    string? CoverImageUrl);
