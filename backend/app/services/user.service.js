const bcrypt = require("bcryptjs");
const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const {
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
} = require("../utils/code-generator.util");
const {
    sanitizeReader,
    sanitizeStaff,
    parsePagination,
    parseBoolean,
    buildPaginationMeta,
} = require("../utils/sanitize.util");
const borrowService = require("./borrow.service");
const notificationService = require("./notification.service");

const VALID_GENDERS = new Set(["Nam", "Nu", "Khac"]);
const VALID_STAFF_ROLES = new Set(["STAFF", "ADMIN"]);

function normalizePhone(value) {
    if (typeof value !== "string") return "";
    return value.replace(/\s+/g, "").trim();
}

function validatePhone(phone) {
    return /^0\d{8,10}$/.test(phone) || /^\d{9,11}$/.test(phone);
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ==================== READERS ====================

async function listReaders(query = {}) {
    await borrowService.syncExpiredApprovedBorrows();
    const col = MongoDB.collection("docgia");
    const pagination = parsePagination(query, 15);
    const now = new Date();

    const matchStage = {};
    const includeDeleted = String(query.includeDeleted || "").trim().toLowerCase();
    if (includeDeleted === "only") {
        matchStage.DaXoa = true;
    } else if (includeDeleted !== "true") {
        const daXoaParam = parseBoolean(query.DaXoa);
        matchStage.DaXoa = daXoaParam === null ? { $ne: true } : daXoaParam;
    }

    if (query.TrangThaiThe) {
        matchStage.TrangThaiThe = String(query.TrangThaiThe).trim();
    }

    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [
            { MaDocGia: regex },
            { HoLot: regex },
            { Ten: regex },
            { DienThoai: regex },
            { Email: regex },
        ];
    }

    const basePipeline = [
        { $match: matchStage },
        {
            $lookup: {
                from: "theodoimuonsach",
                localField: "MaDocGia",
                foreignField: "MaDocGia",
                as: "_borrows",
            },
        },
        {
            $addFields: {
                TongLuotMuon: { $size: "$_borrows" },
                SoPhieuDangGiu: {
                    $size: {
                        $filter: {
                            input: "$_borrows",
                            as: "b",
                            cond: { $in: ["$$b.TrangThai", ["ChoDuyet", "DaDuyet", "DangMuon"]] },
                        },
                    },
                },
                SoPhieuQuaHan: {
                    $size: {
                        $filter: {
                            input: "$_borrows",
                            as: "b",
                            cond: {
                                $and: [
                                    { $eq: ["$$b.TrangThai", "DangMuon"] },
                                    { $lt: ["$$b.HanTra", now] },
                                ],
                            },
                        },
                    },
                },
                TienPhatChuaThu: {
                    $sum: {
                        $map: {
                            input: {
                                $filter: {
                                    input: "$_borrows",
                                    as: "b",
                                    cond: { $eq: ["$$b.TrangThaiPhat", "ChuaThanhToan"] },
                                },
                            },
                            as: "f",
                            in: { $ifNull: ["$$f.TienPhat", 0] },
                        },
                    },
                },
            },
        },
        { $project: { _borrows: 0, MatKhau: 0 } },
        { $sort: { CreatedAt: -1, MaDocGia: -1 } },
    ];

    const dataPipeline = [...basePipeline];
    if (!pagination.all) {
        dataPipeline.push({ $skip: pagination.skip }, { $limit: pagination.limit });
    }

    const [items, total] = await Promise.all([
        col.aggregate(dataPipeline).toArray(),
        col.countDocuments(matchStage),
    ]);

    return {
        items,
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function getReaderDetail(idOrCode) {
    await borrowService.syncExpiredApprovedBorrows();
    const reader = await findByIdOrCode("docgia", idOrCode, "MaDocGia");
    if (!reader) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }

    const now = new Date();
    const borrowRows = await MongoDB.collection("theodoimuonsach")
        .aggregate([
            { $match: { MaDocGia: reader.MaDocGia } },
            {
                $lookup: {
                    from: "sach",
                    localField: "MaSach",
                    foreignField: "MaSach",
                    as: "_sach",
                },
            },
            {
                $addFields: {
                    Sach: { $arrayElemAt: ["$_sach", 0] },
                },
            },
            { $project: { _sach: 0 } },
            { $sort: { NgayDangKy: -1, _id: -1 } },
        ])
        .toArray();

    const stats = {
        totalBorrows: borrowRows.length,
        activeBorrows: borrowRows.filter((b) =>
            ["ChoDuyet", "DaDuyet", "DangMuon"].includes(b.TrangThai)
        ).length,
        overdueBorrows: borrowRows.filter(
            (b) => b.TrangThai === "DangMuon" && b.HanTra && new Date(b.HanTra) < now
        ).length,
        unpaidFinesTotal: borrowRows
            .filter((b) => b.TrangThaiPhat === "ChuaThanhToan")
            .reduce((sum, b) => sum + Number(b.TienPhat || 0), 0),
    };

    return {
        reader: sanitizeReader(reader),
        borrowHistory: borrowRows,
        stats,
    };
}

async function updateReader(idOrCode, payload = {}) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }

    const col = MongoDB.collection("docgia");
    const updates = { UpdatedAt: new Date() };

    if (payload.HoLot !== undefined) {
        const val = String(payload.HoLot).trim();
        if (!val) throw new ApiError(400, "Họ lót không được để trống.");
        updates.HoLot = val;
    }
    if (payload.Ten !== undefined) {
        const val = String(payload.Ten).trim();
        if (!val) throw new ApiError(400, "Tên không được để trống.");
        updates.Ten = val;
    }
    if (payload.DiaChi !== undefined) {
        updates.DiaChi = String(payload.DiaChi).trim();
    }
    if (payload.Phai !== undefined) {
        const phai = String(payload.Phai).trim();
        if (!VALID_GENDERS.has(phai)) {
            throw new ApiError(400, "Giới tính phải là Nam, Nu hoặc Khac.");
        }
        updates.Phai = phai;
    }
    if (payload.NgaySinh !== undefined) {
        if (!payload.NgaySinh) {
            updates.NgaySinh = null;
        } else {
            const parsedDate = new Date(payload.NgaySinh);
            if (Number.isNaN(parsedDate.getTime())) {
                throw new ApiError(400, "Ngày sinh không hợp lệ.");
            }
            updates.NgaySinh = parsedDate;
        }
    }
    if (payload.DienThoai !== undefined) {
        const phone = normalizePhone(payload.DienThoai);
        if (!validatePhone(phone)) {
            throw new ApiError(400, "Số điện thoại không hợp lệ.");
        }
        if (phone !== existing.DienThoai) {
            const dup = await col.findOne({ DienThoai: phone, _id: { $ne: existing._id } });
            if (dup) throw new ApiError(409, "Số điện thoại đã được đăng ký.");
            updates.DienThoai = phone;
        }
    }
    if (payload.Email !== undefined) {
        const email = String(payload.Email || "").trim().toLowerCase();
        if (email && !validateEmail(email)) {
            throw new ApiError(400, "Email không hợp lệ.");
        }
        if (email && email !== existing.Email) {
            const dup = await col.findOne({ Email: email, _id: { $ne: existing._id } });
            if (dup) throw new ApiError(409, "Email đã được đăng ký.");
            updates.Email = email;
        }
    }

    const updated = await col.findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    return sanitizeReader(updated);
}

async function lockReader(idOrCode, payload = {}) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }
    if (existing.TrangThaiThe === "Khoa") {
        throw new ApiError(400, "Thẻ độc giả này đã ở trạng thái Khóa.");
    }

    const reason = String(payload.LyDo || payload.reason || "").trim();
    const updated = await MongoDB.collection("docgia").findOneAndUpdate(
        { _id: existing._id },
        { $set: { TrangThaiThe: "Khoa", UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    await notificationService.createNotification({
        MaNguoiNhan: existing.MaDocGia,
        LoaiNguoiNhan: "docgia",
        TieuDe: "Thẻ thư viện đã bị khóa",
        NoiDung: reason
            ? `Thẻ độc giả của bạn đã bị khóa. Lý do: ${reason}.`
            : "Thẻ độc giả của bạn đã bị khóa bởi nhân viên thư viện. Vui lòng liên hệ quầy thủ thư để biết thêm chi tiết.",
        Loai: "CanhBao",
    });

    return sanitizeReader(updated);
}

async function unlockReader(idOrCode) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }

    if (existing.TrangThaiThe === "DanhSachDen") {
        throw new ApiError(
            403,
            "Độc giả đang trong Danh sách đen. Chỉ Quản trị viên mới có quyền gỡ khỏi danh sách đen."
        );
    }

    if (existing.TrangThaiThe !== "Khoa") {
        throw new ApiError(400, "Thẻ độc giả hiện không bị khóa.");
    }

    const nextStatus = existing.SoLanViPham >= 3 ? "DanhSachDen" : "HoatDong";
    const updated = await MongoDB.collection("docgia").findOneAndUpdate(
        { _id: existing._id },
        { $set: { TrangThaiThe: nextStatus, UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    await notificationService.createNotification({
        MaNguoiNhan: existing.MaDocGia,
        LoaiNguoiNhan: "docgia",
        TieuDe: "Thẻ thư viện đã được mở khóa",
        NoiDung:
            nextStatus === "HoatDong"
                ? "Thẻ độc giả của bạn đã được mở khóa và có thể tiếp tục mượn sách."
                : "Thẻ đã được mở khóa nhưng vẫn thuộc Danh sách đen do có từ 3 lần vi phạm.",
        Loai: nextStatus === "HoatDong" ? "ThanhCong" : "CanhBao",
    });

    return sanitizeReader(updated);
}

async function unblacklistReader(idOrCode) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }
    if (existing.TrangThaiThe !== "DanhSachDen" && (existing.SoLanViPham || 0) === 0) {
        throw new ApiError(400, "Độc giả hiện không nằm trong danh sách đen.");
    }

    const updated = await MongoDB.collection("docgia").findOneAndUpdate(
        { _id: existing._id },
        {
            $set: {
                TrangThaiThe: "HoatDong",
                SoLanViPham: 0,
                UpdatedAt: new Date(),
            },
        },
        { returnDocument: "after" }
    );

    await notificationService.createNotification({
        MaNguoiNhan: existing.MaDocGia,
        LoaiNguoiNhan: "docgia",
        TieuDe: "Đã được gỡ khỏi danh sách đen",
        NoiDung:
            "Quản trị viên đã gỡ thẻ của bạn khỏi danh sách đen và đặt lại số lần vi phạm về 0. Bạn có thể tiếp tục mượn sách.",
        Loai: "ThanhCong",
    });

    return sanitizeReader(updated);
}

async function softDeleteReader(idOrCode) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia");
    if (!existing || existing.DaXoa === true) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }

    const borrowCol = MongoDB.collection("theodoimuonsach");
    const [activeBorrow, unpaidFine] = await Promise.all([
        borrowCol.countDocuments({
            MaDocGia: existing.MaDocGia,
            TrangThai: { $in: ["ChoDuyet", "DaDuyet", "DangMuon"] },
        }),
        borrowCol.countDocuments({
            MaDocGia: existing.MaDocGia,
            TrangThaiPhat: "ChuaThanhToan",
        }),
    ]);

    if (activeBorrow > 0) {
        throw new ApiError(
            400,
            "Không thể xóa độc giả đang có phiếu chờ duyệt, đã duyệt hoặc đang mượn sách."
        );
    }
    if (unpaidFine > 0) {
        throw new ApiError(400, "Không thể xóa độc giả vẫn còn tiền phạt chưa thanh toán.");
    }

    const updated = await MongoDB.collection("docgia").findOneAndUpdate(
        { _id: existing._id },
        { $set: { DaXoa: true, UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeReader(updated);
}

async function restoreReader(idOrCode) {
    const existing = await findByIdOrCode("docgia", idOrCode, "MaDocGia");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy độc giả.");
    }
    if (existing.DaXoa !== true) {
        throw new ApiError(400, "Độc giả này không ở trạng thái đã xóa.");
    }

    const updated = await MongoDB.collection("docgia").findOneAndUpdate(
        { _id: existing._id },
        { $set: { DaXoa: false, UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeReader(updated);
}

// ==================== STAFFS ====================

async function listStaffs(query = {}) {
    const col = MongoDB.collection("nhanvien");
    const pagination = parsePagination(query, 15);

    const matchStage = {};
    const includeDeleted = String(query.includeDeleted || "").trim().toLowerCase();
    if (includeDeleted === "only") {
        matchStage.DaXoa = true;
    } else if (includeDeleted !== "true") {
        const daXoaParam = parseBoolean(query.DaXoa);
        matchStage.DaXoa = daXoaParam === null ? { $ne: true } : daXoaParam;
    }

    if (query.VaiTro) {
        matchStage.VaiTro = String(query.VaiTro).trim().toUpperCase();
    }
    if (query.TrangThaiThe) {
        matchStage.TrangThaiThe = String(query.TrangThaiThe).trim();
    }

    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [
            { MSNV: regex },
            { HoTenNV: regex },
            { SoDienThoai: regex },
            { ChucVu: regex },
        ];
    }

    const cursor = col
        .find(matchStage, { projection: { Password: 0 } })
        .sort({ MSNV: 1 });
    if (!pagination.all) {
        cursor.skip(pagination.skip).limit(pagination.limit);
    }

    const [items, total] = await Promise.all([
        cursor.toArray(),
        col.countDocuments(matchStage),
    ]);

    return {
        items,
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function getStaffDetail(idOrCode) {
    const staff = await findByIdOrCode("nhanvien", idOrCode, "MSNV");
    if (!staff) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }
    return sanitizeStaff(staff);
}

async function createStaff(payload = {}) {
    const HoTenNV = String(payload.HoTenNV || "").trim();
    const ChucVu = String(payload.ChucVu || "Thủ thư").trim();
    const DiaChi = String(payload.DiaChi || "").trim();
    const SoDienThoai = normalizePhone(payload.SoDienThoai || payload.DienThoai || "");
    const Password = String(payload.Password || payload.password || "");
    const VaiTro = payload.VaiTro ? String(payload.VaiTro).trim().toUpperCase() : "STAFF";

    if (!HoTenNV) {
        throw new ApiError(400, "Họ tên nhân viên không được để trống.");
    }
    if (!SoDienThoai || !validatePhone(SoDienThoai)) {
        throw new ApiError(400, "Số điện thoại nhân viên không hợp lệ.");
    }
    if (!Password || Password.length < 6) {
        throw new ApiError(400, "Mật khẩu phải có ít nhất 6 ký tự.");
    }
    if (!VALID_STAFF_ROLES.has(VaiTro)) {
        throw new ApiError(400, "Vai trò nhân viên phải là STAFF hoặc ADMIN.");
    }

    const col = MongoDB.collection("nhanvien");
    const dupPhone = await col.findOne({ SoDienThoai });
    if (dupPhone) {
        throw new ApiError(409, "Số điện thoại đã được sử dụng bởi nhân viên khác.");
    }

    const hashedPassword = await bcrypt.hash(Password, 10);
    const now = new Date();

    const created = await insertWithGeneratedCode({
        collectionName: "nhanvien",
        fieldName: "MSNV",
        prefix: "NV",
        padLength: 3,
        buildDoc: (MSNV) => ({
            MSNV,
            HoTenNV,
            Password: hashedPassword,
            ChucVu,
            VaiTro,
            DiaChi,
            SoDienThoai,
            TrangThaiThe: "HoatDong",
            DaXoa: false,
            CreatedAt: now,
            UpdatedAt: now,
        }),
    });

    return sanitizeStaff(created);
}

async function updateStaff(idOrCode, payload = {}, authUser) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }

    const col = MongoDB.collection("nhanvien");
    const updates = { UpdatedAt: new Date() };

    if (payload.HoTenNV !== undefined) {
        const val = String(payload.HoTenNV).trim();
        if (!val) throw new ApiError(400, "Họ tên nhân viên không được để trống.");
        updates.HoTenNV = val;
    }
    if (payload.ChucVu !== undefined) {
        updates.ChucVu = String(payload.ChucVu).trim();
    }
    if (payload.DiaChi !== undefined) {
        updates.DiaChi = String(payload.DiaChi).trim();
    }
    if (payload.SoDienThoai !== undefined) {
        const phone = normalizePhone(payload.SoDienThoai);
        if (!validatePhone(phone)) {
            throw new ApiError(400, "Số điện thoại không hợp lệ.");
        }
        if (phone !== existing.SoDienThoai) {
            const dup = await col.findOne({ SoDienThoai: phone, _id: { $ne: existing._id } });
            if (dup) throw new ApiError(409, "Số điện thoại đã được sử dụng.");
            updates.SoDienThoai = phone;
        }
    }
    if (payload.Password !== undefined && String(payload.Password) !== "") {
        const pwd = String(payload.Password);
        if (pwd.length < 6) {
            throw new ApiError(400, "Mật khẩu mới phải có ít nhất 6 ký tự.");
        }
        updates.Password = await bcrypt.hash(pwd, 10);
    }
    if (payload.VaiTro !== undefined) {
        const role = String(payload.VaiTro).trim().toUpperCase();
        if (!VALID_STAFF_ROLES.has(role)) {
            throw new ApiError(400, "Vai trò phải là STAFF hoặc ADMIN.");
        }
        if (existing._id.toString() === authUser.id && role !== existing.VaiTro) {
            throw new ApiError(400, "Không thể tự thay đổi vai trò của tài khoản đang đăng nhập.");
        }
        updates.VaiTro = role;
    }

    const updated = await col.findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

async function changeStaffRole(idOrCode, payload = {}, authUser) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }

    const role = String(payload.VaiTro || payload.role || "").trim().toUpperCase();
    if (!VALID_STAFF_ROLES.has(role)) {
        throw new ApiError(400, "Vai trò phải là STAFF hoặc ADMIN.");
    }
    if (existing._id.toString() === authUser.id && role !== existing.VaiTro) {
        throw new ApiError(400, "Không thể tự thay đổi vai trò của tài khoản đang đăng nhập.");
    }

    const updates = {
        VaiTro: role,
        UpdatedAt: new Date(),
    };
    if (payload.ChucVu !== undefined) {
        updates.ChucVu = String(payload.ChucVu).trim();
    }

    const updated = await MongoDB.collection("nhanvien").findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

async function lockStaff(idOrCode, authUser) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }
    if (existing._id.toString() === authUser.id) {
        throw new ApiError(400, "Không thể tự khóa tài khoản quản trị đang đăng nhập.");
    }
    if (existing.TrangThaiThe === "Khoa") {
        throw new ApiError(400, "Tài khoản nhân viên đã ở trạng thái Khóa.");
    }

    const updated = await MongoDB.collection("nhanvien").findOneAndUpdate(
        { _id: existing._id },
        { $set: { TrangThaiThe: "Khoa", UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

async function unlockStaff(idOrCode) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV", {
        DaXoa: { $ne: true },
    });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }
    if (existing.TrangThaiThe !== "Khoa") {
        throw new ApiError(400, "Tài khoản nhân viên hiện không bị khóa.");
    }

    const updated = await MongoDB.collection("nhanvien").findOneAndUpdate(
        { _id: existing._id },
        { $set: { TrangThaiThe: "HoatDong", UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

async function softDeleteStaff(idOrCode, authUser) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV");
    if (!existing || existing.DaXoa === true) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }
    if (existing._id.toString() === authUser.id) {
        throw new ApiError(400, "Không thể tự xóa tài khoản quản trị đang đăng nhập.");
    }

    const updated = await MongoDB.collection("nhanvien").findOneAndUpdate(
        { _id: existing._id },
        { $set: { DaXoa: true, UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

async function restoreStaff(idOrCode) {
    const existing = await findByIdOrCode("nhanvien", idOrCode, "MSNV");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhân viên.");
    }
    if (existing.DaXoa !== true) {
        throw new ApiError(400, "Nhân viên này không ở trạng thái đã xóa.");
    }

    const updated = await MongoDB.collection("nhanvien").findOneAndUpdate(
        { _id: existing._id },
        { $set: { DaXoa: false, UpdatedAt: new Date() } },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updated);
}

module.exports = {
    listReaders,
    getReaderDetail,
    updateReader,
    lockReader,
    unlockReader,
    unblacklistReader,
    softDeleteReader,
    restoreReader,
    listStaffs,
    getStaffDetail,
    createStaff,
    updateStaff,
    changeStaffRole,
    lockStaff,
    unlockStaff,
    softDeleteStaff,
    restoreStaff,
};
