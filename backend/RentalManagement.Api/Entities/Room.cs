
namespace RentalManagement.Api.Entities;

public sealed class Room
{
    public ulong Id { get; set; }
    public string RoomCode { get; set; } = string.Empty;
    public string RoomName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Area { get; set; }
    public decimal MonthlyPrice { get; set; }
    public decimal Deposit { get; set; }
    public string AddressLine { get; set; } = string.Empty;
    public string? Ward { get; set; }
    public string? District { get; set; }
    public string City { get; set; } = string.Empty;
    public string Status { get; set; } = "AVAILABLE";
    public bool IsFeatured { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    // Danh sách hình ảnh của phòng
    public ICollection<RoomImage> Images { get; set; } = new List<RoomImage>();
}
