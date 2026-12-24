
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentalManagement.Api.Data;
using RentalManagement.Api.Entities;

namespace RentalManagement.Api.Controllers;

[ApiController]
[Route("api/rooms/{roomId}/images")]
public sealed class RoomImagesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _environment;

    private const long MaxFileSize = 5 * 1024 * 1024;

    private static readonly string[] AllowedExtensions =
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    public RoomImagesController(
        AppDbContext db,
        IWebHostEnvironment environment)
    {
        _db = db;
        _environment = environment;
    }

    // GET: api/rooms/1/images
    [HttpGet]
    public async Task<IActionResult> GetRoomImages(ulong roomId)
    {
        var roomExists = await _db.Rooms
            .AnyAsync(room => room.Id == roomId);

        if (!roomExists)
        {
            return NotFound(new { message = "Không tìm thấy phòng." });
        }

        var images = await _db.RoomImages
            .Where(image => image.RoomId == roomId)
            .OrderByDescending(image => image.IsCover)
            .ThenBy(image => image.SortOrder)
            .ThenBy(image => image.Id)
            .Select(image => new
            {
                image.Id,
                image.RoomId,
                image.ImageUrl,
                image.IsCover,
                image.SortOrder,
                image.CreatedAt
            })
            .ToListAsync();

        return Ok(images);
    }

    // POST: api/rooms/1/images
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(
        ulong roomId,
        IFormFile file,
        [FromForm] bool isCover = false)
    {
        var roomExists = await _db.Rooms
            .AnyAsync(room => room.Id == roomId);

        if (!roomExists)
        {
            return NotFound(new { message = "Không tìm thấy phòng." });
        }

        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Vui lòng chọn ảnh." });
        }

        if (file.Length > MaxFileSize)
        {
            return BadRequest(new
            {
                message = "Dung lượng ảnh không được vượt quá 5 MB."
            });
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!AllowedExtensions.Contains(extension))
        {
            return BadRequest(new
            {
                message = "Chỉ chấp nhận JPG, JPEG, PNG và WEBP."
            });
        }

        var allowedContentTypes = new Dictionary<string, string>
        {
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".png"] = "image/png",
            [".webp"] = "image/webp"
        };

        if (!allowedContentTypes.TryGetValue(extension, out var expectedType)
            || !string.Equals(
                file.ContentType,
                expectedType,
                StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Định dạng ảnh không hợp lệ."
            });
        }

        var uploadDirectory = Path.Combine(
            _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"),
            "uploads",
            "rooms");

        Directory.CreateDirectory(uploadDirectory);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadDirectory, fileName);

        try
        {
            await using (var stream = new FileStream(filePath, FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            if (isCover)
            {
                var currentCovers = await _db.RoomImages
                    .Where(image => image.RoomId == roomId && image.IsCover)
                    .ToListAsync();

                foreach (var image in currentCovers)
                {
                    image.IsCover = false;
                }
            }

            var nextSortOrder = await _db.RoomImages
                .Where(image => image.RoomId == roomId)
                .Select(image => (int?)image.SortOrder)
                .MaxAsync() ?? 0;

            var roomImage = new RoomImage
            {
                RoomId = roomId,
                ImageUrl = $"/uploads/rooms/{fileName}",
                IsCover = isCover || nextSortOrder == 0,
                SortOrder = nextSortOrder + 1,
                CreatedAt = DateTime.UtcNow
            };

            _db.RoomImages.Add(roomImage);
            await _db.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetRoomImages),
                new { roomId },
                new
                {
                    roomImage.Id,
                    roomImage.RoomId,
                    roomImage.ImageUrl,
                    roomImage.IsCover,
                    roomImage.SortOrder,
                    roomImage.CreatedAt
                });
        }
        catch
        {
            if (System.IO.File.Exists(filePath))
            {
                System.IO.File.Delete(filePath);
            }

            throw;
        }
    }

    // PUT: api/rooms/1/images/2/cover
    [HttpPut("{imageId}/cover")]
    public async Task<IActionResult> SetCoverImage(
        ulong roomId,
        ulong imageId)
    {
        var images = await _db.RoomImages
            .Where(image => image.RoomId == roomId)
            .ToListAsync();

        var selectedImage = images
            .FirstOrDefault(image => image.Id == imageId);

        if (selectedImage == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy ảnh thuộc phòng này."
            });
        }

        foreach (var image in images)
        {
            image.IsCover = image.Id == imageId;
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = "Đã cập nhật ảnh đại diện.",
            imageId
        });
    }

    // DELETE: api/rooms/1/images/2
    [HttpDelete("{imageId}")]
    public async Task<IActionResult> DeleteImage(
        ulong roomId,
        ulong imageId)
    {
        var image = await _db.RoomImages
            .FirstOrDefaultAsync(item =>
                item.Id == imageId && item.RoomId == roomId);

        if (image == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy ảnh thuộc phòng này."
            });
        }

        var wasCover = image.IsCover;
        var imageUrl = image.ImageUrl;

        _db.RoomImages.Remove(image);
        await _db.SaveChangesAsync();

        var fileName = Path.GetFileName(imageUrl);

        var uploadDirectory = Path.GetFullPath(Path.Combine(
            _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"),
            "uploads",
            "rooms"));

        var filePath = Path.GetFullPath(
            Path.Combine(uploadDirectory, fileName));

        if (filePath.StartsWith(
                uploadDirectory + Path.DirectorySeparatorChar,
                StringComparison.OrdinalIgnoreCase)
            && System.IO.File.Exists(filePath))
        {
            System.IO.File.Delete(filePath);
        }

        if (wasCover)
        {
            var nextImage = await _db.RoomImages
                .Where(item => item.RoomId == roomId)
                .OrderBy(item => item.SortOrder)
                .ThenBy(item => item.Id)
                .FirstOrDefaultAsync();

            if (nextImage != null)
            {
                nextImage.IsCover = true;
                await _db.SaveChangesAsync();
            }
        }

        return Ok(new { message = "Đã xóa ảnh phòng." });
    }
}
