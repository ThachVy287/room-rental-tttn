"use client";

import { useEffect, useRef, useState } from "react";
import type { Room } from "@/lib/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5180";

type RoomImage = {
  id: number;
  roomId: number;
  imageUrl: string;
  isCover: boolean;
  sortOrder: number;
  createdAt: string;
};

type Props = {
  room: Room;
  onClose: () => void;
  onChanged: () => void;
};

export default function RoomImageManager({
  room,
  onClose,
  onChanged,
}: Props) {
  const [images, setImages] = useState<RoomImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadImages() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rooms/${room.id}/images`
      );

      if (!response.ok) {
        throw new Error("Không thể tải danh sách ảnh phòng.");
      }

      const data: RoomImage[] = await response.json();
      setImages(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id]);

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) return;

    setError("");
    setMessage("");

    const invalidFile = files.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );

    if (invalidFile) {
      setError(
        `Ảnh "${invalidFile.name}" không hợp lệ. Chỉ nhận JPG, PNG, WEBP và tối đa 5 MB mỗi ảnh.`
      );
      event.target.value = "";
      return;
    }

    setUploading(true);

    let successCount = 0;
    const failedFiles: string[] = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(
          `${API_BASE_URL}/api/rooms/${room.id}/images`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (response.ok) {
          successCount++;
        } else {
          const result = await response.json().catch(() => null);
          failedFiles.push(
            `${file.name}: ${result?.message ?? "Tải ảnh thất bại."}`
          );
        }
      }

      await loadImages();
      onChanged();

      if (successCount > 0) {
        setMessage(`Đã tải lên thành công ${successCount} ảnh.`);
      }

      if (failedFiles.length > 0) {
        setError(failedFiles.join("\n"));
      }
    } catch {
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleSetCover(imageId: number) {
    if (workingId !== null) return;

    setWorkingId(imageId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rooms/${room.id}/images/${imageId}/cover`,
        { method: "PUT" }
      );

      if (!response.ok) {
        throw new Error("Không thể đặt ảnh đại diện.");
      }

      setMessage("Đã cập nhật ảnh đại diện.");
      await loadImages();
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi."
      );
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(imageId: number) {
    if (!window.confirm("Bạn có chắc muốn xóa ảnh này không?")) {
      return;
    }

    if (workingId !== null) return;

    setWorkingId(imageId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rooms/${room.id}/images/${imageId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Không thể xóa ảnh.");
      }

      setMessage("Đã xóa ảnh phòng.");
      await loadImages();
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi."
      );
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="admin-modal admin-image-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-manager-title"
      >
        <div className="admin-modal-heading">
          <div>
            <h2 id="image-manager-title">Quản lý hình ảnh</h2>
            <p>
              {room.roomCode} - {room.roomName}
            </p>
          </div>

          <button
            type="button"
            className="admin-modal-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <div className="admin-image-toolbar">
          <div>
            <strong>{images.length} ảnh</strong>
            <p>JPG, PNG, WEBP - tối đa 5 MB mỗi ảnh</p>
          </div>

          <label className="admin-image-upload">
            {uploading ? "Đang tải ảnh..." : "＋ Chọn ảnh tải lên"}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              disabled={uploading}
              onChange={handleUpload}
              hidden
            />
          </label>
        </div>

        {error && (
          <div className="admin-alert admin-alert-error">
            {error}
          </div>
        )}

        {message && (
          <div className="admin-alert admin-alert-success">
            {message}
          </div>
        )}

        {loading ? (
          <p className="admin-image-status">Đang tải danh sách ảnh...</p>
        ) : images.length === 0 ? (
          <div className="admin-image-empty">
            <span>▧</span>
            <strong>Phòng chưa có hình ảnh</strong>
            <p>Chọn ảnh từ máy tính để tải lên.</p>
          </div>
        ) : (
          <div className="admin-image-grid">
            {images.map((image) => (
              <div className="admin-image-card" key={image.id}>
                <div className="admin-image-preview">
                  <img
                    src={`${API_BASE_URL}${image.imageUrl}`}
                    alt={`Ảnh phòng ${room.roomName}`}
                  />

                  {image.isCover && (
                    <span className="admin-image-cover-badge">
                      Ảnh đại diện
                    </span>
                  )}
                </div>

                <div className="admin-image-actions">
                  {!image.isCover && (
                    <button
                      type="button"
                      className="admin-image-cover-button"
                      disabled={workingId !== null}
                      onClick={() => handleSetCover(image.id)}
                    >
                      {workingId === image.id
                        ? "Đang xử lý..."
                        : "Đặt làm ảnh đại diện"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="admin-image-delete-button"
                    disabled={workingId !== null}
                    onClick={() => handleDelete(image.id)}
                  >
                    {workingId === image.id
                      ? "Đang xử lý..."
                      : "Xóa ảnh"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="admin-image-footer">
          <button
            type="button"
            className="admin-action-edit"
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}