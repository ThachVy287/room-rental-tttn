
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import RoomImageManager from "@/components/RoomImageManager";
import type { PagedResult, Room } from "@/lib/types";

import "./admin-dashboard.css";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5180";

const PAGE_SIZE = 6;

type AdminSection =
  | "dashboard"
  | "rooms"
  | "tenants"
  | "contracts"
  | "invoices"
  | "appointments"
  | "accounts"
  | "support"
  | "notifications";

const adminMenu: {
  id: AdminSection;
  icon: string;
  label: string;
  description: string;
}[] = [
  {
    id: "dashboard",
    icon: "▦",
    label: "Tổng quan",
    description: "Thống kê hoạt động quản lý phòng trọ.",
  },
  {
    id: "rooms",
    icon: "⌂",
    label: "Quản lý phòng",
    description: "Quản lý thông tin, giá thuê và hình ảnh phòng.",
  },
  {
    id: "tenants",
    icon: "♙",
    label: "Quản lý người thuê",
    description: "Quản lý hồ sơ và thông tin người thuê.",
  },
  {
    id: "contracts",
    icon: "▤",
    label: "Quản lý hợp đồng",
    description: "Theo dõi hợp đồng thuê phòng.",
  },
  {
    id: "invoices",
    icon: "▧",
    label: "Hóa đơn và thanh toán",
    description: "Quản lý hóa đơn và lịch sử thanh toán.",
  },
  {
    id: "appointments",
    icon: "▣",
    label: "Lịch xem phòng",
    description: "Tiếp nhận và xử lý lịch hẹn xem phòng.",
  },
  {
    id: "accounts",
    icon: "♙",
    label: "Quản lý tài khoản",
    description: "Tạo tài khoản và quản lý quyền truy cập.",
  },
  {
    id: "support",
    icon: "⚙",
    label: "Yêu cầu hỗ trợ",
    description: "Xử lý yêu cầu sửa chữa và trả phòng.",
  },
  {
    id: "notifications",
    icon: "♧",
    label: "Quản lý thông báo",
    description: "Theo dõi và quản lý thông báo hệ thống.",
  },
];

type Filters = {
  keyword: string;
  status: string;
  minPrice: string;
  maxPrice: string;
};

type RoomForm = {
  roomCode: string;
  roomName: string;
  description: string;
  area: string;
  monthlyPrice: string;
  deposit: string;
  addressLine: string;
  ward: string;
  district: string;
  city: string;
  status: Room["status"];
  isFeatured: boolean;
};

const emptyForm: RoomForm = {
  roomCode: "",
  roomName: "",
  description: "",
  area: "",
  monthlyPrice: "",
  deposit: "",
  addressLine: "",
  ward: "",
  district: "",
  city: "TP. Hồ Chí Minh",
  status: "AVAILABLE",
  isFeatured: false,
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "AVAILABLE":
      return "Còn trống";
    case "RENTED":
      return "Đã cho thuê";
    case "MAINTENANCE":
      return "Đang bảo trì";
    default:
      return status;
  }
}

async function getErrorMessage(response: Response) {
  const data = await response.json().catch(() => null);

  if (data?.message) {
    return data.message as string;
  }

  if (data?.errors) {
    const messages = Object.values(
      data.errors as Record<string, string[]>
    ).flat();

    return messages.join(" ");
  }

  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

export default function AdminPage() {
  const [activeSection, setActiveSection] =
    useState<AdminSection>("rooms");

  const [rooms, setRooms] = useState<PagedResult<Room> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [imageRoom, setImageRoom] = useState<Room | null>(null);

  const [filterInput, setFilterInput] = useState<Filters>({
    keyword: "",
    status: "ALL",
    minPrice: "",
    maxPrice: "",
  });

  const [filters, setFilters] = useState<Filters>({
    keyword: "",
    status: "ALL",
    minPrice: "",
    maxPrice: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<RoomForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Tải danh sách phòng từ Backend.
  useEffect(() => {
    const controller = new AbortController();

    async function loadRooms() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      if (filters.keyword) {
        params.set("keyword", filters.keyword);
      }

      if (filters.status !== "ALL") {
        params.set("status", filters.status);
      }

      if (filters.minPrice) {
        params.set("minPrice", filters.minPrice);
      }

      if (filters.maxPrice) {
        params.set("maxPrice", filters.maxPrice);
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/rooms?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(await getErrorMessage(response));
        }

        const data = (await response.json()) as PagedResult<Room>;

        setRooms(data);

        if (data.totalPages > 0 && page > data.totalPages) {
          setPage(data.totalPages);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách phòng."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRooms();

    return () => controller.abort();
  }, [page, filters, refreshKey]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      filterInput.minPrice &&
      filterInput.maxPrice &&
      Number(filterInput.minPrice) > Number(filterInput.maxPrice)
    ) {
      setError("Giá thấp nhất không được lớn hơn giá cao nhất.");
      return;
    }

    setError("");
    setPage(1);
    setFilters({ ...filterInput });
  }

  function resetFilters() {
    const initial: Filters = {
      keyword: "",
      status: "ALL",
      minPrice: "",
      maxPrice: "",
    };

    setFilterInput(initial);
    setFilters(initial);
    setPage(1);
    setError("");
  }

  function openCreateModal() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(room: Room) {
    setEditingId(room.id);

    setForm({
      roomCode: room.roomCode,
      roomName: room.roomName,
      description: room.description ?? "",
      area: String(room.area),
      monthlyPrice: String(room.monthlyPrice),
      deposit: String(room.deposit),
      addressLine: room.addressLine,
      ward: room.ward ?? "",
      district: room.district ?? "",
      city: room.city,
      status: room.status,
      isFeatured: room.isFeatured,
    });

    setFormError("");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    const payload = {
      ...form,
      roomCode: form.roomCode.trim(),
      roomName: form.roomName.trim(),
      description: form.description.trim() || null,
      area: Number(form.area),
      monthlyPrice: Number(form.monthlyPrice),
      deposit: Number(form.deposit),
      addressLine: form.addressLine.trim(),
      ward: form.ward.trim() || null,
      district: form.district.trim() || null,
      city: form.city.trim(),
    };

    try {
      const isEditing = editingId !== null;

      const response = await fetch(
        isEditing
          ? `${API_BASE_URL}/api/rooms/${editingId}`
          : `${API_BASE_URL}/api/rooms`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setModalOpen(false);
      setMessage(
        isEditing
          ? "Cập nhật phòng thành công."
          : "Thêm phòng mới thành công."
      );

      setPage(1);
      setRefreshKey((current) => current + 1);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không thể lưu dữ liệu."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(room: Room) {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa phòng ${room.roomCode} - ${room.roomName}?`
    );

    if (!confirmed) return;

    setDeletingId(room.id);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/rooms/${room.id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setMessage("Xóa phòng thành công.");
      setRefreshKey((current) => current + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xóa phòng."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function updateForm<K extends keyof RoomForm>(
    key: K,
    value: RoomForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  const totalRooms = rooms?.totalItems ?? 0;
  const selectedMenu = adminMenu.find(
    (item) => item.id === activeSection
  );

  return (
    <main className="admin-page">
      <div className="admin-layout">
        {/* SIDEBAR */}
        <aside className="admin-sidebar">
          <Link className="admin-sidebar-brand" href="/">
            NhaTro<span>.</span>
          </Link>

          <div className="admin-sidebar-label">MENU QUẢN TRỊ</div>

          <nav className="admin-sidebar-nav">
            {adminMenu.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-menu-item ${
                  activeSection === item.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveSection(item.id);
                  setMessage("");
                  setError("");
                }}
              >
                <span className="admin-menu-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Quản trị viên</strong>
              <small>Administrator</small>
            </div>
          </div>
        </aside>

        {/* KHU VỰC NỘI DUNG */}
        <div className="admin-workspace">
          <header className="admin-topbar">
            <div>
              <span className="admin-topbar-label">
                HỆ THỐNG QUẢN LÝ
              </span>
              <strong>{selectedMenu?.label}</strong>
            </div>

            <Link href="/" className="admin-back-home">
              ← Trang người dùng
            </Link>
          </header>

          {/* QUẢN LÝ PHÒNG */}
          {activeSection === "rooms" && (
            <div className="admin-container">
              <div className="admin-heading">
                <div>
                  <p className="eyebrow">KHU VỰC QUẢN TRỊ</p>
                  <h1>Quản lý phòng trọ</h1>
                  <p className="muted">
                    Theo dõi, thêm mới và cập nhật thông tin phòng trọ.
                  </p>
                </div>

                <button
                  className="button button-primary"
                  type="button"
                  onClick={openCreateModal}
                >
                  + Thêm phòng mới
                </button>
              </div>

              <div className="admin-stat-grid">
                <div className="admin-stat-card">
                  <span>Tổng số phòng phù hợp</span>
                  <strong>{totalRooms}</strong>
                  <small>Theo điều kiện tìm kiếm hiện tại</small>
                </div>

                <div className="admin-stat-card">
                  <span>Trang hiện tại</span>
                  <strong>{rooms?.page ?? 1}</strong>
                  <small>
                    Tổng cộng {rooms?.totalPages ?? 0} trang
                  </small>
                </div>

                <div className="admin-stat-card">
                  <span>Số phòng mỗi trang</span>
                  <strong>{rooms?.pageSize ?? PAGE_SIZE}</strong>
                  <small>Phân trang từ Backend</small>
                </div>
              </div>

              <section className="admin-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2>Danh sách phòng trọ</h2>
                    <p>Quản lý thông tin các phòng trong hệ thống.</p>
                  </div>

                  <span className="result-count">
                    {totalRooms} kết quả
                  </span>
                </div>

                <form
                  className="admin-filter-form"
                  onSubmit={handleSearch}
                >
                  <label>
                    <span>Tìm kiếm</span>
                    <input
                      value={filterInput.keyword}
                      onChange={(event) =>
                        setFilterInput({
                          ...filterInput,
                          keyword: event.target.value,
                        })
                      }
                      placeholder="Mã phòng, tên phòng, địa chỉ..."
                    />
                  </label>

                  <label>
                    <span>Trạng thái</span>
                    <select
                      value={filterInput.status}
                      onChange={(event) =>
                        setFilterInput({
                          ...filterInput,
                          status: event.target.value,
                        })
                      }
                    >
                      <option value="ALL">Tất cả</option>
                      <option value="AVAILABLE">Còn trống</option>
                      <option value="RENTED">Đã cho thuê</option>
                      <option value="MAINTENANCE">Đang bảo trì</option>
                    </select>
                  </label>

                  <label>
                    <span>Giá từ (VNĐ)</span>
                    <input
                      type="number"
                      min="0"
                      value={filterInput.minPrice}
                      onChange={(event) =>
                        setFilterInput({
                          ...filterInput,
                          minPrice: event.target.value,
                        })
                      }
                      placeholder="1.000.000"
                    />
                  </label>

                  <label>
                    <span>Đến (VNĐ)</span>
                    <input
                      type="number"
                      min="0"
                      value={filterInput.maxPrice}
                      onChange={(event) =>
                        setFilterInput({
                          ...filterInput,
                          maxPrice: event.target.value,
                        })
                      }
                      placeholder="5.000.000"
                    />
                  </label>

                  <div className="admin-filter-actions">
                    <button
                      className="button button-primary"
                      type="submit"
                    >
                      Tìm kiếm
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

                {message && (
                  <div className="admin-alert admin-alert-success">
                    {message}
                  </div>
                )}

                {error && (
                  <div className="admin-alert admin-alert-error">
                    {error}
                  </div>
                )}

                {loading ? (
                  <div className="state-message">
                    Đang tải danh sách phòng...
                  </div>
                ) : rooms && rooms.items.length > 0 ? (
                  <>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Mã phòng</th>
                            <th>Thông tin phòng</th>
                            <th>Diện tích</th>
                            <th>Giá thuê</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                          </tr>
                        </thead>

                        <tbody>
                          {rooms.items.map((room) => (
                            <tr key={room.id}>
                              <td>
                                <strong>{room.roomCode}</strong>
                              </td>

                              <td>
                                <div className="admin-room-name">
                                  {room.roomName}
                                </div>
                                <small className="admin-room-address">
                                  {[
                                    room.addressLine,
                                    room.ward,
                                    room.district,
                                    room.city,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </small>
                              </td>

                              <td>{room.area} m²</td>

                              <td>
                                <strong className="admin-room-price">
                                  {formatCurrency(room.monthlyPrice)}
                                </strong>
                              </td>

                              <td>
                                <span
                                  className={`status-pill status-${room.status.toLowerCase()}`}
                                >
                                  {getStatusLabel(room.status)}
                                </span>
                              </td>

                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    type="button"
                                    className="admin-action-edit"
                                    onClick={() => setImageRoom(room)}
                                  >
                                    Quản lý ảnh
                                  </button>

                                  <button
                                    type="button"
                                    className="admin-action-edit"
                                    onClick={() => openEditModal(room)}
                                  >
                                    Sửa
                                  </button>

                                  <button
                                    type="button"
                                    className="admin-action-delete"
                                    disabled={deletingId === room.id}
                                    onClick={() => void handleDelete(room)}
                                  >
                                    {deletingId === room.id
                                      ? "Đang xóa..."
                                      : "Xóa"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="admin-pagination">
                      <span>
                        Trang {rooms.page} /{" "}
                        {Math.max(rooms.totalPages, 1)}
                        {" · "}
                        Tổng {rooms.totalItems} phòng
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
                          disabled={page >= rooms.totalPages}
                          onClick={() =>
                            setPage((current) => current + 1)
                          }
                        >
                          Tiếp
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="state-message">
                    Không tìm thấy phòng phù hợp.
                  </div>
                )}
              </section>

              <p className="admin-development-note">
                Chức năng xác thực đăng nhập và phân quyền sẽ được bổ sung
                trong module quản lý tài khoản.
              </p>
            </div>
          )}

          {/* CÁC MODULE CHƯA TRIỂN KHAI */}
          {activeSection !== "rooms" && (
            <div className="admin-container">
              <section className="admin-coming-soon">
                <div className="admin-coming-soon-icon">
                  {selectedMenu?.icon}
                </div>

                <p className="eyebrow">KHU VỰC QUẢN TRỊ</p>

                <h1>{selectedMenu?.label}</h1>

                <p className="muted">
                  {selectedMenu?.description}
                </p>

                <div className="admin-coming-soon-status">
                  Chức năng đang trong giai đoạn phát triển
                </div>

                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => setActiveSection("rooms")}
                >
                  Quay lại quản lý phòng
                </button>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* MODAL THÊM / CHỈNH SỬA PHÒNG */}
      {modalOpen && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <section className="admin-modal">
            <div className="admin-modal-heading">
              <div>
                <p className="eyebrow">
                  {editingId === null ? "THÊM MỚI" : "CẬP NHẬT"}
                </p>
                <h2>
                  {editingId === null
                    ? "Thêm phòng trọ"
                    : "Chỉnh sửa phòng trọ"}
                </h2>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-form-grid">
                <label>
                  <span>Mã phòng *</span>
                  <input
                    required
                    maxLength={30}
                    value={form.roomCode}
                    onChange={(event) =>
                      updateForm("roomCode", event.target.value)
                    }
                    placeholder="VD: P006"
                  />
                </label>

                <label>
                  <span>Tên phòng *</span>
                  <input
                    required
                    maxLength={150}
                    value={form.roomName}
                    onChange={(event) =>
                      updateForm("roomName", event.target.value)
                    }
                    placeholder="Nhập tên phòng"
                  />
                </label>

                <label>
                  <span>Diện tích (m²) *</span>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.area}
                    onChange={(event) =>
                      updateForm("area", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span>Giá thuê mỗi tháng (VNĐ) *</span>
                  <input
                    type="number"
                    required
                    min="1"
                    step="1000"
                    value={form.monthlyPrice}
                    onChange={(event) =>
                      updateForm("monthlyPrice", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span>Tiền đặt cọc (VNĐ)</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={form.deposit}
                    onChange={(event) =>
                      updateForm("deposit", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span>Trạng thái</span>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm(
                        "status",
                        event.target.value as Room["status"]
                      )
                    }
                  >
                    <option value="AVAILABLE">Còn trống</option>
                    <option value="RENTED">Đã cho thuê</option>
                    <option value="MAINTENANCE">Đang bảo trì</option>
                  </select>
                </label>

                <label className="admin-field-full">
                  <span>Địa chỉ cụ thể *</span>
                  <input
                    required
                    maxLength={255}
                    value={form.addressLine}
                    onChange={(event) =>
                      updateForm("addressLine", event.target.value)
                    }
                    placeholder="Số nhà, tên đường..."
                  />
                </label>

                <label>
                  <span>Phường / Xã</span>
                  <input
                    value={form.ward}
                    onChange={(event) =>
                      updateForm("ward", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span>Quận / Huyện</span>
                  <input
                    value={form.district}
                    onChange={(event) =>
                      updateForm("district", event.target.value)
                    }
                  />
                </label>

                <label className="admin-field-full">
                  <span>Tỉnh / Thành phố *</span>
                  <input
                    required
                    value={form.city}
                    onChange={(event) =>
                      updateForm("city", event.target.value)
                    }
                  />
                </label>

                <label className="admin-field-full">
                  <span>Mô tả phòng</span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Mô tả đặc điểm và tiện ích phòng..."
                  />
                </label>

                <label className="admin-featured">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      updateForm("isFeatured", event.target.checked)
                    }
                  />
                  Đánh dấu phòng nổi bật
                </label>
              </div>

              {formError && (
                <div className="admin-alert admin-alert-error">
                  {formError}
                </div>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Đang lưu..."
                    : editingId === null
                      ? "Thêm phòng"
                      : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODAL QUẢN LÝ HÌNH ẢNH */}
      {imageRoom && (
        <RoomImageManager
          room={imageRoom}
          onClose={() => setImageRoom(null)}
          onChanged={() => setRefreshKey((current) => current + 1)}
        />
      )}
    </main>
  );
}
