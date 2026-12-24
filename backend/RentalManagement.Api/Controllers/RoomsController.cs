using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentalManagement.Api.Data;
using RentalManagement.Api.DTOs;
using RentalManagement.Api.Entities;

namespace RentalManagement.Api.Controllers;

[ApiController]
[Route("api/rooms")]
public sealed class RoomsController(AppDbContext dbContext) : ControllerBase
{
    // GET: api/rooms
    // Tìm kiếm, lọc và phân trang danh sách phòng.
    [HttpGet]
    public async Task<ActionResult<PagedResult<RoomListItemDto>>> GetRooms(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 6,
        [FromQuery] string? keyword = null,
        [FromQuery] string? status = null,
        [FromQuery] decimal? minPrice = null,
        [FromQuery] decimal? maxPrice = null,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = dbContext.Rooms.AsNoTracking().AsQueryable();

        // Tìm kiếm theo mã phòng, tên phòng và địa chỉ.
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();
            query = query.Where(room =>
                room.RoomCode.Contains(term) ||
                room.RoomName.Contains(term) ||
                room.AddressLine.Contains(term) ||
                (room.Ward != null && room.Ward.Contains(term)) ||
                (room.District != null && room.District.Contains(term)) ||
                room.City.Contains(term));
        }

        // Lọc theo trạng thái phòng.
        if (!string.IsNullOrWhiteSpace(status) &&
            !status.Equals("ALL", StringComparison.OrdinalIgnoreCase))
        {
            var normalizedStatus = status.Trim().ToUpperInvariant();
            var allowedStatuses = new[] { "AVAILABLE", "RENTED", "MAINTENANCE" };

            if (!allowedStatuses.Contains(normalizedStatus))
            {
                return BadRequest(new
                {
                    message = "Trạng thái phòng không hợp lệ."
                });
            }

            query = query.Where(room => room.Status == normalizedStatus);
        }

        // Lọc theo khoảng giá thuê.
        if (minPrice.HasValue)
        {
            query = query.Where(room => room.MonthlyPrice >= minPrice.Value);
        }

        if (maxPrice.HasValue)
        {
            query = query.Where(room => room.MonthlyPrice <= maxPrice.Value);
        }

        if (minPrice.HasValue && maxPrice.HasValue &&
            minPrice.Value > maxPrice.Value)
        {
            return BadRequest(new
            {
                message = "Giá thấp nhất không được lớn hơn giá cao nhất."
            });
        }

        var totalItems = await query.CountAsync(cancellationToken);
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

        var items = await query
            .OrderByDescending(room => room.IsFeatured)
            .ThenBy(room => room.MonthlyPrice)
            .ThenBy(room => room.RoomCode)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(room => new RoomListItemDto(
                room.Id,
                room.RoomCode,
                room.RoomName,
                room.Description,
                room.Area,
                room.MonthlyPrice,
                room.Deposit,
                room.AddressLine,
                room.Ward,
                room.District,
                room.City,
                room.Status,
                room.IsFeatured,
                room.Images
                    .Where(image => image.IsCover)
                    .Select(image => image.ImageUrl)
                    .FirstOrDefault()))
            .ToListAsync(cancellationToken);

        return Ok(new PagedResult<RoomListItemDto>(
            items,
            page,
            pageSize,
            totalItems,
            totalPages));
    }

    // GET: api/rooms/1
    // Xem chi tiết một phòng.
    [HttpGet("{id}")]
    public async Task<ActionResult<RoomListItemDto>> GetRoomById(
        ulong id,
        CancellationToken cancellationToken)
    {
        var room = await dbContext.Rooms
            .AsNoTracking()
            .FirstOrDefaultAsync(room => room.Id == id, cancellationToken);

        if (room is null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy phòng trọ."
            });
        }

        var dto = ToDto(room);

        dto = dto with
        {
            CoverImageUrl = await dbContext.RoomImages
                .AsNoTracking()
                .Where(image => image.RoomId == id && image.IsCover)
                .Select(image => image.ImageUrl)
                .FirstOrDefaultAsync(cancellationToken)
        };

        return Ok(dto);
    }

    // POST: api/rooms
    // Thêm phòng mới.
    [HttpPost]
    public async Task<ActionResult<RoomListItemDto>> CreateRoom(
        [FromBody] RoomUpsertRequest request,
        CancellationToken cancellationToken)
    {
        var roomCode = request.RoomCode.Trim();

        var isDuplicate = await dbContext.Rooms
            .AnyAsync(room => room.RoomCode == roomCode, cancellationToken);

        if (isDuplicate)
        {
            return Conflict(new
            {
                message = "Mã phòng đã tồn tại."
            });
        }

        var room = new Room
        {
            RoomCode = roomCode,
            RoomName = request.RoomName.Trim(),
            Description = request.Description?.Trim(),
            Area = request.Area,
            MonthlyPrice = request.MonthlyPrice,
            Deposit = request.Deposit,
            AddressLine = request.AddressLine.Trim(),
            Ward = request.Ward?.Trim(),
            District = request.District?.Trim(),
            City = request.City.Trim(),
            Status = request.Status.Trim().ToUpperInvariant(),
            IsFeatured = request.IsFeatured,
            CreatedAt = DateTime.Now
        };

        dbContext.Rooms.Add(room);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Không thể thêm phòng. Vui lòng kiểm tra lại dữ liệu."
            });
        }

        return CreatedAtAction(
            nameof(GetRoomById),
            new { id = room.Id },
            ToDto(room));
    }

    // PUT: api/rooms/1
    // Cập nhật thông tin phòng.
    [HttpPut("{id}")]
    public async Task<ActionResult<RoomListItemDto>> UpdateRoom(
        ulong id,
        [FromBody] RoomUpsertRequest request,
        CancellationToken cancellationToken)
    {
        var room = await dbContext.Rooms
            .FirstOrDefaultAsync(room => room.Id == id, cancellationToken);

        if (room is null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy phòng trọ."
            });
        }

        var roomCode = request.RoomCode.Trim();

        var isDuplicate = await dbContext.Rooms
            .AnyAsync(room => room.RoomCode == roomCode && room.Id != id,
                cancellationToken);

        if (isDuplicate)
        {
            return Conflict(new
            {
                message = "Mã phòng đã được sử dụng bởi phòng khác."
            });
        }

        room.RoomCode = roomCode;
        room.RoomName = request.RoomName.Trim();
        room.Description = request.Description?.Trim();
        room.Area = request.Area;
        room.MonthlyPrice = request.MonthlyPrice;
        room.Deposit = request.Deposit;
        room.AddressLine = request.AddressLine.Trim();
        room.Ward = request.Ward?.Trim();
        room.District = request.District?.Trim();
        room.City = request.City.Trim();
        room.Status = request.Status.Trim().ToUpperInvariant();
        room.IsFeatured = request.IsFeatured;
        room.UpdatedAt = DateTime.Now;

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Không thể cập nhật phòng. Vui lòng kiểm tra lại dữ liệu."
            });
        }

        var dto = ToDto(room);

        dto = dto with
        {
            CoverImageUrl = await dbContext.RoomImages
                .AsNoTracking()
                .Where(image => image.RoomId == id && image.IsCover)
                .Select(image => image.ImageUrl)
                .FirstOrDefaultAsync(cancellationToken)
        };

        return Ok(dto);
    }

    // DELETE: api/rooms/1
    // Xóa phòng.
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRoom(
        ulong id,
        CancellationToken cancellationToken)
    {
        var room = await dbContext.Rooms
            .FirstOrDefaultAsync(room => room.Id == id, cancellationToken);

        if (room is null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy phòng trọ."
            });
        }

        dbContext.Rooms.Remove(room);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Không thể xóa phòng vì đang có hợp đồng, lịch hẹn hoặc yêu cầu liên quan."
            });
        }

        return Ok(new
        {
            message = "Xóa phòng thành công."
        });
    }

    // Chuyển Entity thành DTO trả về Frontend.
    private static RoomListItemDto ToDto(Room room)
    {
        return new RoomListItemDto(
            room.Id,
            room.RoomCode,
            room.RoomName,
            room.Description,
            room.Area,
            room.MonthlyPrice,
            room.Deposit,
            room.AddressLine,
            room.Ward,
            room.District,
            room.City,
            room.Status,
            room.IsFeatured,
            room.Images
                .FirstOrDefault(image => image.IsCover)?.ImageUrl);
    }
}