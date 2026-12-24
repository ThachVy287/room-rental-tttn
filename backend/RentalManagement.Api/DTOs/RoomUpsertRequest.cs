
using System.ComponentModel.DataAnnotations;

namespace RentalManagement.Api.DTOs;

public sealed class RoomUpsertRequest
{
    [Required(ErrorMessage = "Mã phòng không được để trống.")]
    [StringLength(30)]
    public string RoomCode { get; set; } = string.Empty;

    [Required(ErrorMessage = "Tên phòng không được để trống.")]
    [StringLength(150)]
    public string RoomName { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Range(
        typeof(decimal),
        "0.01",
        "99999",
        ParseLimitsInInvariantCulture = true,
        ConvertValueInInvariantCulture = true,
        ErrorMessage = "Diện tích phải lớn hơn 0."
    )]
    public decimal Area { get; set; }

    [Range(
        typeof(decimal),
        "1",
        "999999999999",
        ParseLimitsInInvariantCulture = true,
        ConvertValueInInvariantCulture = true,
        ErrorMessage = "Giá thuê phải lớn hơn 0."
    )]
    public decimal MonthlyPrice { get; set; }

    [Range(
        typeof(decimal),
        "0",
        "999999999999",
        ParseLimitsInInvariantCulture = true,
        ConvertValueInInvariantCulture = true,
        ErrorMessage = "Tiền đặt cọc không được âm."
    )]
    public decimal Deposit { get; set; }

    [Required(ErrorMessage = "Địa chỉ không được để trống.")]
    [StringLength(255)]
    public string AddressLine { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Ward { get; set; }

    [StringLength(100)]
    public string? District { get; set; }

    [Required(ErrorMessage = "Thành phố không được để trống.")]
    [StringLength(100)]
    public string City { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(AVAILABLE|RENTED|MAINTENANCE)$")]
    public string Status { get; set; } = "AVAILABLE";

    public bool IsFeatured { get; set; }
}
