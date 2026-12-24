CREATE DATABASE IF NOT EXISTS rental_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rental_management;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(60) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NULL,
    phone VARCHAR(20) NULL,
    role ENUM('ADMIN', 'TENANT') NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    room_code VARCHAR(30) NOT NULL,
    room_name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    area DECIMAL(8,2) NOT NULL DEFAULT 0,
    monthly_price DECIMAL(14,2) NOT NULL,
    deposit DECIMAL(14,2) NOT NULL DEFAULT 0,
    address_line VARCHAR(255) NOT NULL,
    ward VARCHAR(100) NULL,
    district VARCHAR(100) NULL,
    city VARCHAR(100) NOT NULL,
    status ENUM('AVAILABLE', 'RENTED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_rooms_room_code (room_code),
    KEY idx_rooms_status (status),
    KEY idx_rooms_monthly_price (monthly_price),
    KEY idx_rooms_district (district)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_images (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    room_id BIGINT UNSIGNED NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    is_cover TINYINT(1) NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_room_images_room_id (room_id),
    CONSTRAINT fk_room_images_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tenants (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    identity_number VARCHAR(30) NULL,
    date_of_birth DATE NULL,
    permanent_address VARCHAR(255) NULL,
    emergency_contact_name VARCHAR(150) NULL,
    emergency_contact_phone VARCHAR(20) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_tenants_user_id (user_id),
    CONSTRAINT fk_tenants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contracts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    contract_code VARCHAR(40) NOT NULL,
    room_id BIGINT UNSIGNED NOT NULL,
    tenant_id BIGINT UNSIGNED NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    monthly_rent DECIMAL(14,2) NOT NULL,
    deposit_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
    status ENUM('DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED') NOT NULL DEFAULT 'DRAFT',
    note TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_contracts_contract_code (contract_code),
    KEY idx_contracts_room_id (room_id),
    KEY idx_contracts_tenant_id (tenant_id),
    KEY idx_contracts_status (status),
    CONSTRAINT fk_contracts_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
    CONSTRAINT fk_contracts_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS viewing_appointments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    room_id BIGINT UNSIGNED NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150) NULL,
    preferred_at DATETIME NOT NULL,
    note TEXT NULL,
    status ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
    admin_note TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_appointments_room_id (room_id),
    KEY idx_appointments_status (status),
    KEY idx_appointments_preferred_at (preferred_at),
    CONSTRAINT fk_appointments_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invoices (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    contract_id BIGINT UNSIGNED NOT NULL,
    invoice_code VARCHAR(40) NOT NULL,
    billing_month TINYINT UNSIGNED NOT NULL,
    billing_year SMALLINT UNSIGNED NOT NULL,
    total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    status ENUM('UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'UNPAID',
    note TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_invoices_invoice_code (invoice_code),
    UNIQUE KEY uq_invoices_contract_period (contract_id, billing_month, billing_year),
    KEY idx_invoices_status (status),
    CONSTRAINT fk_invoices_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invoice_details (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    invoice_id BIGINT UNSIGNED NOT NULL,
    item_type ENUM('ROOM_RENT', 'ELECTRICITY', 'WATER', 'SERVICE', 'OTHER') NOT NULL,
    description VARCHAR(255) NOT NULL,
    old_index DECIMAL(12,2) NULL,
    new_index DECIMAL(12,2) NULL,
    quantity DECIMAL(12,2) NOT NULL DEFAULT 1,
    unit_price DECIMAL(14,2) NOT NULL DEFAULT 0,
    amount DECIMAL(14,2) NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_invoice_details_invoice_id (invoice_id),
    CONSTRAINT fk_invoice_details_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    invoice_id BIGINT UNSIGNED NOT NULL,
    received_by_user_id BIGINT UNSIGNED NULL,
    amount DECIMAL(14,2) NOT NULL,
    payment_method ENUM('CASH', 'BANK_TRANSFER', 'OTHER') NOT NULL DEFAULT 'CASH',
    paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reference_code VARCHAR(100) NULL,
    note TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_payments_invoice_id (invoice_id),
    CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payments_user FOREIGN KEY (received_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maintenance_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    room_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    image_url VARCHAR(500) NULL,
    status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    admin_note TEXT NULL,
    requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_maintenance_tenant_id (tenant_id),
    KEY idx_maintenance_room_id (room_id),
    KEY idx_maintenance_status (status),
    CONSTRAINT fk_maintenance_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT,
    CONSTRAINT fk_maintenance_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_notifications_user_read (user_id, is_read),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS system_settings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NULL,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_system_settings_key (setting_key)
) ENGINE=InnoDB;

INSERT IGNORE INTO rooms
(room_code, room_name, description, area, monthly_price, deposit, address_line, ward, district, city, status, is_featured)
VALUES
('P001', 'Phòng trọ có cửa sổ thoáng', 'Phòng sạch sẽ, có cửa sổ, khu vực an ninh.', 22.00, 2500000, 2500000, '12 Đường số 4', 'Phường Linh Trung', 'Thủ Đức', 'TP. Hồ Chí Minh', 'AVAILABLE', 1),
('P002', 'Phòng trọ gần trường học', 'Phòng phù hợp sinh viên, có chỗ để xe.', 18.50, 1800000, 1800000, '25 Đường số 8', 'Phường Đông Hòa', 'Dĩ An', 'Bình Dương', 'AVAILABLE', 0),
('P003', 'Phòng trọ có gác', 'Phòng có gác lửng, khu bếp riêng.', 25.00, 3000000, 3000000, '88 Đường Nguyễn An Ninh', 'Phường Dĩ An', 'Dĩ An', 'Bình Dương', 'AVAILABLE', 1),
('P004', 'Phòng trọ rộng rãi', 'Phòng rộng, nhà vệ sinh riêng.', 30.00, 3500000, 3500000, '16 Đường Võ Thị Sáu', 'Phường Thống Nhất', 'Biên Hòa', 'Đồng Nai', 'RENTED', 0),
('P005', 'Phòng trọ giá tốt', 'Phòng cơ bản, phù hợp người đi làm.', 16.00, 1500000, 1500000, '9 Đường Bùi Văn Hòa', 'Phường Long Bình', 'Biên Hòa', 'Đồng Nai', 'AVAILABLE', 0),
('P006', 'Phòng trọ đang bảo trì', 'Phòng đang được sửa chữa, chưa nhận khách.', 20.00, 2200000, 2200000, '31 Đường Phạm Văn Thuận', 'Phường Tân Mai', 'Biên Hòa', 'Đồng Nai', 'MAINTENANCE', 0);

INSERT IGNORE INTO system_settings (setting_key, setting_value)
VALUES
('owner_name', 'Chủ trọ'),
('owner_phone', ''),
('owner_email', ''),
('property_address', '');
