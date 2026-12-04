-- =============================================================================
-- CO SO DU LIEU: HE THONG QUAN LY MUON SACH THU VIEN (CT449)
-- Luoc do SQL tuong ung voi 8 collections trong MongoDB
-- =============================================================================

CREATE DATABASE IF NOT EXISTS quanlymuonsach
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE quanlymuonsach;

-- -----------------------------------------------------------------------------
-- 1. Bang docgia: Luu thong tin tai khoan va trang thai the cua doc gia
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS docgia (
    MaDocGia VARCHAR(20) NOT NULL,
    HoLot VARCHAR(100) NOT NULL,
    Ten VARCHAR(50) NOT NULL,
    NgaySinh DATE NULL,
    Phai ENUM('Nam', 'Nu', 'Khac') NOT NULL DEFAULT 'Khac',
    DiaChi VARCHAR(255) DEFAULT '',
    DienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(150) NULL,
    MatKhau VARCHAR(255) NOT NULL,
    AnhDaiDien VARCHAR(255) DEFAULT '',
    TrangThaiThe ENUM('HoatDong', 'Khoa', 'DanhSachDen') NOT NULL DEFAULT 'HoatDong',
    SoLanViPham INT NOT NULL DEFAULT 0,
    DaXoa BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaDocGia),
    UNIQUE KEY uniq_docgia_dienthoai (DienThoai),
    UNIQUE KEY uniq_docgia_email (Email),
    INDEX idx_docgia_status (DaXoa, TrangThaiThe),
    CONSTRAINT chk_docgia_vipham CHECK (SoLanViPham >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. Bang nhanvien: Luu thong tin thu thu va quan tri vien
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nhanvien (
    MSNV VARCHAR(20) NOT NULL,
    HoTenNV VARCHAR(150) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    ChucVu VARCHAR(100) NOT NULL DEFAULT 'Thu thu',
    VaiTro ENUM('STAFF', 'ADMIN') NOT NULL DEFAULT 'STAFF',
    DiaChi VARCHAR(255) DEFAULT '',
    SoDienThoai VARCHAR(15) NOT NULL,
    TrangThaiThe ENUM('HoatDong', 'Khoa') NOT NULL DEFAULT 'HoatDong',
    DaXoa BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MSNV),
    UNIQUE KEY uniq_nhanvien_sodienthoai (SoDienThoai),
    INDEX idx_nhanvien_role (DaXoa, VaiTro)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. Bang nhaxuatban: Luu danh muc nha xuat ban
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nhaxuatban (
    MaNXB VARCHAR(20) NOT NULL,
    TenNXB VARCHAR(200) NOT NULL,
    DiaChi VARCHAR(255) DEFAULT '',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaNXB),
    UNIQUE KEY uniq_nxb_tennxb (TenNXB)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. Bang theloai: Luu danh muc the loai sach
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS theloai (
    MaTheLoai VARCHAR(20) NOT NULL,
    TenTheLoai VARCHAR(150) NOT NULL,
    MoTa TEXT NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaTheLoai),
    UNIQUE KEY uniq_theloai_tentheloai (TenTheLoai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. Bang kesach: Luu thong tin ke sach va so ngan trong thu vien
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS kesach (
    MaKe VARCHAR(20) NOT NULL,
    TenKe VARCHAR(150) NOT NULL,
    KhuVuc VARCHAR(150) NOT NULL,
    SoNgan INT NOT NULL DEFAULT 1,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaKe),
    CONSTRAINT chk_kesach_songan CHECK (SoNgan >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. Bang sach: Luu thong tin dau sach, ton kho va vi tri luu tru
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sach (
    MaSach VARCHAR(20) NOT NULL,
    TenSach VARCHAR(255) NOT NULL,
    DonGia DECIMAL(12, 0) NOT NULL DEFAULT 0,
    SoQuyen INT NOT NULL DEFAULT 0,
    SoQuyenConLai INT NOT NULL DEFAULT 0,
    NamXuatBan INT NOT NULL,
    MaNXB VARCHAR(20) NOT NULL,
    MaTheLoai VARCHAR(20) NOT NULL,
    MaKe VARCHAR(20) NOT NULL,
    ViTriNgan INT NOT NULL,
    NguonGoc VARCHAR(200) DEFAULT '',
    HinhAnh VARCHAR(255) DEFAULT '',
    MoTa TEXT NULL,
    DaXoa BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaSach),
    INDEX idx_sach_tensach (TenSach),
    INDEX idx_sach_nxb (DaXoa, MaNXB),
    INDEX idx_sach_theloai (DaXoa, MaTheLoai),
    INDEX idx_sach_ke (DaXoa, MaKe),
    CONSTRAINT fk_sach_nhaxuatban FOREIGN KEY (MaNXB) REFERENCES nhaxuatban(MaNXB),
    CONSTRAINT fk_sach_theloai FOREIGN KEY (MaTheLoai) REFERENCES theloai(MaTheLoai),
    CONSTRAINT fk_sach_kesach FOREIGN KEY (MaKe) REFERENCES kesach(MaKe),
    CONSTRAINT chk_sach_dongia CHECK (DonGia >= 0),
    CONSTRAINT chk_sach_soquyen CHECK (SoQuyen >= 0),
    CONSTRAINT chk_sach_conlai CHECK (SoQuyenConLai >= 0 AND SoQuyenConLai <= SoQuyen),
    CONSTRAINT chk_sach_vitringan CHECK (ViTriNgan >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. Bang theodoimuonsach: Luu vong doi phieu muon, gia han, tra sach va phat
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS theodoimuonsach (
    MaPhieuMuon INT NOT NULL AUTO_INCREMENT,
    MaDocGia VARCHAR(20) NOT NULL,
    MaSach VARCHAR(20) NOT NULL,
    MSNVDuyet VARCHAR(20) NULL,
    MSNVGiao VARCHAR(20) NULL,
    MSNVNhanTra VARCHAR(20) NULL,
    MSNVThuPhat VARCHAR(20) NULL,
    NgayDangKy DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    NgayDuyet DATETIME NULL,
    HanNhanSach DATETIME NULL,
    NgayMuon DATETIME NULL,
    HanTra DATETIME NULL,
    NgayTra DATETIME NULL,
    SoLanGiaHan TINYINT NOT NULL DEFAULT 0,
    NgayGiaHan DATETIME NULL,
    TrangThai ENUM(
        'ChoDuyet',
        'DaDuyet',
        'DangMuon',
        'DaTra',
        'TuChoi',
        'DaHuy',
        'QuaHanNhan'
    ) NOT NULL DEFAULT 'ChoDuyet',
    LyDoTuChoi VARCHAR(500) NULL,
    TinhTrangTra ENUM('BinhThuong', 'Rach', 'Mat') NULL,
    MucRach ENUM('Nhe', 'Nang') NULL,
    LoaiBoKhoiKho BOOLEAN NOT NULL DEFAULT FALSE,
    PhiTre DECIMAL(12, 0) NOT NULL DEFAULT 0,
    TienPhat DECIMAL(12, 0) NOT NULL DEFAULT 0,
    GhiChuPhat VARCHAR(500) NULL,
    TrangThaiPhat ENUM('KhongPhat', 'ChuaThanhToan', 'DaThanhToan') NOT NULL DEFAULT 'KhongPhat',
    NgayThanhToanPhat DATETIME NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (MaPhieuMuon),
    INDEX idx_borrow_reader_status (MaDocGia, TrangThai),
    INDEX idx_borrow_book_status (MaSach, TrangThai),
    INDEX idx_borrow_pickup_deadline (TrangThai, HanNhanSach),
    INDEX idx_borrow_return_deadline (TrangThai, HanTra),
    INDEX idx_borrow_fine_status (TrangThaiPhat),
    INDEX idx_borrow_ngaydangky (NgayDangKy),
    CONSTRAINT fk_borrow_docgia FOREIGN KEY (MaDocGia) REFERENCES docgia(MaDocGia),
    CONSTRAINT fk_borrow_sach FOREIGN KEY (MaSach) REFERENCES sach(MaSach),
    CONSTRAINT fk_borrow_nv_duyet FOREIGN KEY (MSNVDuyet) REFERENCES nhanvien(MSNV),
    CONSTRAINT fk_borrow_nv_giao FOREIGN KEY (MSNVGiao) REFERENCES nhanvien(MSNV),
    CONSTRAINT fk_borrow_nv_nhantra FOREIGN KEY (MSNVNhanTra) REFERENCES nhanvien(MSNV),
    CONSTRAINT fk_borrow_nv_thuphat FOREIGN KEY (MSNVThuPhat) REFERENCES nhanvien(MSNV),
    CONSTRAINT chk_borrow_giahan CHECK (SoLanGiaHan IN (0, 1)),
    CONSTRAINT chk_borrow_phat CHECK (PhiTre >= 0 AND TienPhat >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. Bang thongbao: Luu thong bao tu dong gui toi doc gia va nhan vien
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS thongbao (
    MaThongBao INT NOT NULL AUTO_INCREMENT,
    MaNguoiNhan VARCHAR(20) NOT NULL,
    LoaiNguoiNhan ENUM('docgia', 'nhanvien') NOT NULL DEFAULT 'docgia',
    MaPhieuMuon INT NULL,
    TieuDe VARCHAR(255) NOT NULL,
    NoiDung TEXT NOT NULL,
    Loai VARCHAR(50) NOT NULL DEFAULT 'ThongTin',
    DaDoc BOOLEAN NOT NULL DEFAULT FALSE,
    ThoiGian DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (MaThongBao),
    INDEX idx_notif_recipient_time (MaNguoiNhan, LoaiNguoiNhan, ThoiGian),
    INDEX idx_notif_recipient_read (MaNguoiNhan, LoaiNguoiNhan, DaDoc),
    CONSTRAINT fk_thongbao_phieumuon FOREIGN KEY (MaPhieuMuon) REFERENCES theodoimuonsach(MaPhieuMuon) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
