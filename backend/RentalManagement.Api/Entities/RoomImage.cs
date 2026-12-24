
namespace RentalManagement.Api.Entities;

public sealed class RoomImage
{
    public ulong Id { get; set; }

    public ulong RoomId { get; set; }

    public string ImageUrl { get; set; } = string.Empty;

    public bool IsCover { get; set; }

    public int SortOrder { get; set; }

    public DateTime CreatedAt { get; set; }

    // Quan hệ với phòng trọ
    public Room Room { get; set; } = null!;
}
