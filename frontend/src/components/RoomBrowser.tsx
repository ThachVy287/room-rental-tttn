"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { PagedResult, Room } from "@/lib/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5180";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function RoomBrowser() {
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("AVAILABLE");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResult<Room> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRooms = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      pageSize: "6",
      status,
    });

    if (keyword) params.set("keyword", keyword);
    if (minPriceInput.trim()) {
      params.set("minPrice", minPriceInput.trim());
    }
    if (maxPriceInput.trim()) {
      params.set("maxPrice", maxPriceInput.trim());
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rooms?${params.toString()}`,
        {
          cache: "no-store",
          signal,
        }
      );

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.message ?? "Không thể tải danh sách phòng."
        );
      }

      const data = (await response.json()) as PagedResult<Room>;
      setResult(data);

      if (data.totalPages > 0 && page > data.totalPages) {
        setPage(data.totalPages);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;

      setError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi không xác định."
      );
      setResult(null);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [keyword, maxPriceInput, minPriceInput, page, status]);

  useEffect(() => {
    const controller = new AbortController();

    void loadRooms(controller.signal);

    return () => controller.abort();
  }, [loadRooms]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKeyword(keywordInput.trim());
    setPage(1);
  }

  function handleStatusChange(value: string) {
    setStatus(value);
    setPage(1);
  }

  function resetFilters() {
    setKeywordInput("");
    setKeyword("");
    setStatus("AVAILABLE");
    setMinPriceInput("");
    setMaxPriceInput("");
    setPage(1);
  }

  return (
    <section className="room-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">DANH SÁCH PHÒNG</p>
          <h2>Tìm phòng trọ phù hợp</h2>
          <p className="muted">
            Tìm kiếm theo tên, mã phòng hoặc khu vực. Có thể lọc theo
            trạng thái và mức giá.
          </p>
        </div>

        {result && (
          <span className="result-count">
            {result.totalItems} phòng phù hợp
          </span>
        )}
      </div>

      <form className="filter-panel" onSubmit={handleSearch}>
        <label className="search-field">
          <span>Từ khóa</span>
          <input
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="Nhập tên phòng, mã phòng, khu vực..."
          />
        </label>

        <label>
          <span>Trạng thái</span>
          <select
            value={status}
            onChange={(event) => handleStatusChange(event.target.value)}
          >
            <option value="AVAILABLE">Còn trống</option>
            <option value="RENTED">Đã cho thuê</option>
            <option value="MAINTENANCE">Đang bảo trì</option>
            <option value="ALL">Tất cả</option>
          </select>
        </label>

        <label>
          <span>Giá từ (VNĐ)</span>
          <input
            type="number"
            min="0"
            value={minPriceInput}
            onChange={(event) => setMinPriceInput(event.target.value)}
            placeholder="1.000.000"
          />
        </label>

        <label>
          <span>Đến (VNĐ)</span>
          <input
            type="number"
            min="0"
            value={maxPriceInput}
            onChange={(event) => setMaxPriceInput(event.target.value)}
            placeholder="5.000.000"
          />
        </label>

        <div className="filter-actions">
          <button className="button button-primary" type="submit">
            Tìm phòng
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={resetFilters}
          >
            Xóa lọc
          </button>
        </div>
      </form>

      {loading && (
        <div className="state-message">
          Đang tải danh sách phòng...
        </div>
      )}

      {!loading && error && (
        <div className="state-message error-state">
          <strong>Chưa kết nối được đến máy chủ.</strong>
          <span>{error}</span>
          <small>
            Kiểm tra XAMPP, backend tại {API_BASE_URL} và file
            frontend/.env.local.
          </small>
        </div>
      )}

      {!loading && !error && result?.items.length === 0 && (
        <div className="state-message">
          Không tìm thấy phòng phù hợp với điều kiện hiện tại.
        </div>
      )}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <div className="room-grid">
            {result.items.map((room) => (
              <article className="room-card" key={room.id}>
                <div className="room-card-top">
                  <span
                    className={`status-pill status-${room.status.toLowerCase()}`}
                  >
                    {room.status === "AVAILABLE"
                      ? "Còn trống"
                      : room.status === "RENTED"
                        ? "Đã cho thuê"
                        : "Đang bảo trì"}
                  </span>

                  <span className="room-code">{room.roomCode}</span>
                </div>

                {/* Ảnh đại diện phòng */}
                <div className="room-placeholder">
                  {room.coverImageUrl ? (
                    <img
                      src={`${API_BASE_URL}${room.coverImageUrl}`}
                      alt={`Ảnh ${room.roomName}`}
                      className="room-cover-image"
                      loading="lazy"
                    />
                  ) : (
                    <div className="room-no-image">
                      <span>⌂</span>
                      <small>Chưa có hình ảnh</small>
                    </div>
                  )}
                </div>

                <div className="room-card-content">
                  <h3>{room.roomName}</h3>

                  <p className="room-address">
                    {[
                      room.addressLine,
                      room.ward,
                      room.district,
                      room.city,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>

                  <div className="room-meta">
                    <span>
                      {room.area.toLocaleString("vi-VN")} m²
                    </span>
                    <span>
                      Đặt cọc: {formatCurrency(room.deposit)}
                    </span>
                  </div>

                  <div className="room-price">
                    {formatCurrency(room.monthlyPrice)}
                    <small> / tháng</small>
                  </div>

                  {room.description && (
                    <p className="room-description">
                      {room.description}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="pagination">
            <span>
              Trang {result.page} / {Math.max(result.totalPages, 1)}
            </span>

            <div className="pagination-actions">
              <button
                className="button button-secondary"
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
              >
                Trước
              </button>

              <button
                className="button button-secondary"
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Tiếp
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
