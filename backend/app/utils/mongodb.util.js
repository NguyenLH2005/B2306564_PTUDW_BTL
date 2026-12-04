const { MongoClient, ObjectId } = require("mongodb");
const config = require("../config");

class MongoDB {
    static client = null;
    static db = null;

    static async connect(uri = config.db.uri) {
        if (this.client && this.db) {
            return this.db;
        }
        this.client = new MongoClient(uri);
        await this.client.connect();
        this.db = this.client.db();
        return this.db;
    }

    static getDb() {
        if (!this.db) {
            throw new Error("MongoDB chưa được kết nối. Hãy gọi MongoDB.connect() trước.");
        }
        return this.db;
    }

    static collection(name) {
        return this.getDb().collection(name);
    }

    static async close() {
        if (this.client) {
            await this.client.close();
            this.client = null;
            this.db = null;
        }
    }

    static isValidObjectId(id) {
        return typeof id === "string" && ObjectId.isValid(id) && new ObjectId(id).toString() === id;
    }

    static toObjectId(id) {
        return new ObjectId(id);
    }

    static async ensureIndexes() {
        const db = this.getDb();

        await Promise.all([
            // 1. docgia
            db.collection("docgia").createIndexes([
                { key: { MaDocGia: 1 }, unique: true, name: "uniq_docgia_madocgia" },
                { key: { DienThoai: 1 }, unique: true, name: "uniq_docgia_dienthoai" },
                { key: { Email: 1 }, unique: true, sparse: true, name: "uniq_docgia_email" },
                { key: { DaXoa: 1, TrangThaiThe: 1 }, name: "idx_docgia_status" },
            ]),
            // 2. nhanvien
            db.collection("nhanvien").createIndexes([
                { key: { MSNV: 1 }, unique: true, name: "uniq_nhanvien_msnv" },
                { key: { SoDienThoai: 1 }, unique: true, name: "uniq_nhanvien_sodienthoai" },
                { key: { DaXoa: 1, VaiTro: 1 }, name: "idx_nhanvien_role" },
            ]),
            // 3. nhaxuatban
            db.collection("nhaxuatban").createIndexes([
                { key: { MaNXB: 1 }, unique: true, name: "uniq_nxb_manxb" },
                { key: { TenNXB: 1 }, unique: true, name: "uniq_nxb_tennxb" },
            ]),
            // 4. theloai
            db.collection("theloai").createIndexes([
                { key: { MaTheLoai: 1 }, unique: true, name: "uniq_theloai_matheloai" },
                { key: { TenTheLoai: 1 }, unique: true, name: "uniq_theloai_tentheloai" },
            ]),
            // 5. kesach
            db.collection("kesach").createIndexes([
                { key: { MaKe: 1 }, unique: true, name: "uniq_kesach_make" },
            ]),
            // 6. sach
            db.collection("sach").createIndexes([
                { key: { MaSach: 1 }, unique: true, name: "uniq_sach_masach" },
                { key: { DaXoa: 1, MaNXB: 1 }, name: "idx_sach_nxb" },
                { key: { DaXoa: 1, MaTheLoai: 1 }, name: "idx_sach_theloai" },
                { key: { DaXoa: 1, MaKe: 1 }, name: "idx_sach_ke" },
                { key: { TenSach: 1 }, name: "idx_sach_tensach" },
            ]),
            // 7. theodoimuonsach
            db.collection("theodoimuonsach").createIndexes([
                { key: { MaDocGia: 1, TrangThai: 1 }, name: "idx_borrow_reader_status" },
                { key: { MaSach: 1, TrangThai: 1 }, name: "idx_borrow_book_status" },
                { key: { TrangThai: 1, HanNhanSach: 1 }, name: "idx_borrow_pickup_deadline" },
                { key: { TrangThai: 1, HanTra: 1 }, name: "idx_borrow_return_deadline" },
                { key: { TrangThaiPhat: 1 }, name: "idx_borrow_fine_status" },
                { key: { NgayDangKy: -1 }, name: "idx_borrow_ngaydangky" },
            ]),
            // 8. thongbao
            db.collection("thongbao").createIndexes([
                { key: { MaNguoiNhan: 1, LoaiNguoiNhan: 1, ThoiGian: -1 }, name: "idx_notif_recipient_time" },
                { key: { MaNguoiNhan: 1, LoaiNguoiNhan: 1, DaDoc: 1 }, name: "idx_notif_recipient_read" },
            ]),
        ]);
    }
}

module.exports = MongoDB;
