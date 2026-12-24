
using Microsoft.EntityFrameworkCore;
using RentalManagement.Api.Entities;

namespace RentalManagement.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : DbContext(options)
{
    public DbSet<Room> Rooms => Set<Room>();

    public DbSet<RoomImage> RoomImages => Set<RoomImage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Bảng rooms
        modelBuilder.Entity<Room>(entity =>
        {
            entity.ToTable("rooms");
            entity.HasKey(room => room.Id);

            entity.Property(room => room.Id).HasColumnName("id");
            entity.Property(room => room.RoomCode)
                .HasColumnName("room_code").HasMaxLength(30).IsRequired();
            entity.Property(room => room.RoomName)
                .HasColumnName("room_name").HasMaxLength(150).IsRequired();
            entity.Property(room => room.Description)
                .HasColumnName("description").HasColumnType("text");
            entity.Property(room => room.Area)
                .HasColumnName("area").HasPrecision(8, 2);
            entity.Property(room => room.MonthlyPrice)
                .HasColumnName("monthly_price").HasPrecision(14, 2);
            entity.Property(room => room.Deposit)
                .HasColumnName("deposit").HasPrecision(14, 2);
            entity.Property(room => room.AddressLine)
                .HasColumnName("address_line").HasMaxLength(255).IsRequired();
            entity.Property(room => room.Ward)
                .HasColumnName("ward").HasMaxLength(100);
            entity.Property(room => room.District)
                .HasColumnName("district").HasMaxLength(100);
            entity.Property(room => room.City)
                .HasColumnName("city").HasMaxLength(100).IsRequired();
            entity.Property(room => room.Status)
                .HasColumnName("status").HasMaxLength(20).IsRequired();
            entity.Property(room => room.IsFeatured)
                .HasColumnName("is_featured");
            entity.Property(room => room.CreatedAt)
                .HasColumnName("created_at");
            entity.Property(room => room.UpdatedAt)
                .HasColumnName("updated_at");

            entity.HasIndex(room => room.RoomCode).IsUnique();
        });

        // Bảng room_images
        modelBuilder.Entity<RoomImage>(entity =>
        {
            entity.ToTable("room_images");
            entity.HasKey(image => image.Id);

            entity.Property(image => image.Id)
                .HasColumnName("id");

            entity.Property(image => image.RoomId)
                .HasColumnName("room_id");

            entity.Property(image => image.ImageUrl)
                .HasColumnName("image_url")
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(image => image.IsCover)
                .HasColumnName("is_cover");

            entity.Property(image => image.SortOrder)
                .HasColumnName("sort_order");

            entity.Property(image => image.CreatedAt)
                .HasColumnName("created_at");

            entity.HasIndex(image => image.RoomId);

            entity.HasOne(image => image.Room)
                .WithMany(room => room.Images)
                .HasForeignKey(image => image.RoomId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
