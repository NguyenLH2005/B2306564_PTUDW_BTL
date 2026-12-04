const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const { escapeRegex, findByIdOrCode } = require("../utils/code-generator.util");
const { parsePagination, parseBoolean, buildPaginationMeta } = require("../utils/sanitize.util");
const notificationService = require("./notification.service");

const ACTIVE_SLOT_STATUSES = ["ChoDuyet", "DaDuyet", "DangMuon"];
const RETURN_CONDITIONS = new Set(["BinhThuong", "Rach", "Mat"]);
const TEAR_LEVELS = new Set(["Nhe", "Nang"]);

function startOfLocalDay(date) {
    const d = new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfDayAfterDays(baseDate, days) {
    const d = new Date(baseDate);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 23, 59, 59, 999);
}

function calculateOverdueDays(hanTra, referenceDate = new Date()) {
    if (!hanTra) return 0;
    const diffMs = startOfLocalDay(referenceDate).getTime() - startOfLocalDay(hanTra).getTime();
    const diffDays = Math.round(diffMs / 86400000);
    return diffDays > 0 ? diffDays : 0;
}

function formatDateVi(date) {
    if (!date) return "";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
}

function formatCurrencyVi(amount) {
    return `${Number(amount || 0).toLocaleString("vi-VN")}đ`;
}

function decorateBorrowRuntimeFlags(borrow, now = new Date()) {
    if (!borrow) return null;
    const soNgayQuaHan =
        borrow.TrangThai === "DangMuon" && borrow.HanTra && new Date(borrow.HanTra) < now
            ? Math.max(1, calculateOverdueDays(borrow.HanTra, now))
            : 0;
    const donGia = Number(borrow.Sach?.DonGia || 0);
    const phiTreTamTinh = soNgayQuaHan > 0 ? Math.min(soNgayQuaHan * 2000, donGia) : 0;

    return {
        ...borrow,
        QuaHan: soNgayQuaHan > 0,
        SoNgayQuaHan: soNgayQuaHan,
        PhiTreTamTinh: phiTreTamTinh,
    };
}

function buildBorrowLookupStages() {
    return [
        {
            $lookup: {
                from: "sach",
                localField: "MaSach",
                foreignField: "MaSach",
                as: "_sach",
            },
        },
        {
            $lookup: {
                from: "docgia",
                localField: "MaDocGia",
                foreignField: "MaDocGia",
                as: "_docgia",
            },
        },
        {
            $addFields: {
                Sach: { $arrayElemAt: ["$_sach", 0] },
                DocGia: { $arrayElemAt: ["$_docgia", 0] },
            },
        },
        {
            $project: {
                _sach: 0,
                _docgia: 0,
                "DocGia.MatKhau": 0,
            },
        },
    ];
}

/**
 * Transitions expired DaDuyet borrows (past HanNhanSach) to QuaHanNhan
 * and restores book available count atomically.
 */
async function syncExpiredApprovedBorrows() {
    const now = new Date();
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const bookCol = MongoDB.collection("sach");

    const expiredList = await borrowCol
        .find(
            {
                TrangThai: "DaDuyet",
                HanNhanSach: { $lt: now },
            },
            { projection: { _id: 1 } }
        )
        .toArray();

    let updatedCount = 0;

    for (const item of expiredList) {
        const transitioned = await borrowCol.findOneAndUpdate(
            {
                _id: item._id,
                TrangThai: "DaDuyet",
                HanNhanSach: { $lt: now },
            },
            {
                $set: {
                    TrangThai: "QuaHanNhan",
                    UpdatedAt: now,
                },
            },
            { returnDocument: "after" }
        );

        if (!transitioned) continue;
        updatedCount += 1;

        await bookCol.updateOne(
            {
                MaSach: transitioned.MaSach,
                $expr: { $lt: ["$SoQuyenConLai", "$SoQuyen"] },
            },
            {
                $inc: { SoQuyenConLai: 1 },
                $set: { UpdatedAt: now },
            }
        );

        const book = await bookCol.findOne(
            { MaSach: transitioned.MaSach },
            { projection: { TenSach: 1 } }
        );

        await notificationService.createNotification({
            MaNguoiNhan: transitioned.MaDocGia,
            LoaiNguoiNhan: "docgia",
            MaPhieuMuon: transitioned._id.toString(),
            TieuDe: "Phiếu mượn quá hạn nhận sách",
            NoiDung: `Phiếu mượn sách "${book?.TenSach || transitioned.MaSach}" đã quá hạn nhận (${formatDateVi(
                transitioned.HanNhanSach
            )}) nên hệ thống tự động chuyển sang trạng thái Quá hạn nhận.`,
            Loai: "CanhBao",
        });
    }

    return updatedCount;
}

async function createBorrow(authUser, payload = {}) {
    await syncExpiredApprovedBorrows();

    const bookIdOrCode = String(payload.MaSach || payload.bookId || "").trim();
    if (!bookIdOrCode) {
        throw new ApiError(400, "Vui lòng chọn sách cần mượn.");
    }

    const now = new Date();
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const reader = await MongoDB.collection("docgia").findOne({
        MaDocGia: authUser.code,
        DaXoa: { $ne: true },
    });

    if (!reader) {
        throw new ApiError(404, "Không tìm thấy thông tin độc giả.");
    }

    if (reader.TrangThaiThe === "Khoa") {
        throw new ApiError(403, "Thẻ độc giả của bạn đang bị khóa, không thể đăng ký mượn sách.");
    }
    if (reader.TrangThaiThe === "DanhSachDen") {
        throw new ApiError(
            403,
            "Thẻ độc giả đang nằm trong danh sách đen do vi phạm từ 3 lần trở lên, không thể mượn sách."
        );
    }
    if (reader.TrangThaiThe !== "HoatDong") {
        throw new ApiError(403, "Trạng thái thẻ hiện tại không hợp lệ để mượn sách.");
    }

    const overdueBorrow = await borrowCol.findOne({
        MaDocGia: reader.MaDocGia,
        TrangThai: "DangMuon",
        HanTra: { $lt: now },
    });
    if (overdueBorrow) {
        throw new ApiError(
            400,
            "Bạn đang có sách mượn quá hạn chưa trả. Vui lòng trả sách trước khi đăng ký mượn mới."
        );
    }

    const unpaidFine = await borrowCol.findOne({
        MaDocGia: reader.MaDocGia,
        TrangThaiPhat: "ChuaThanhToan",
    });
    if (unpaidFine) {
        throw new ApiError(
            400,
            "Bạn còn khoản tiền phạt chưa thanh toán. Vui lòng thanh toán tại quầy trước khi mượn tiếp."
        );
    }

    const activeCount = await borrowCol.countDocuments({
        MaDocGia: reader.MaDocGia,
        TrangThai: { $in: ACTIVE_SLOT_STATUSES },
    });
    if (activeCount >= 5) {
        throw new ApiError(
            400,
            "Bạn đã đạt giới hạn tối đa 5 phiếu đang chờ duyệt, đã duyệt hoặc đang mượn."
        );
    }

    const book = await findByIdOrCode("sach", bookIdOrCode, "MaSach", { DaXoa: { $ne: true } });
    if (!book) {
        throw new ApiError(404, "Không tìm thấy sách hoặc sách đã ngừng phục vụ.");
    }
    if (book.SoQuyenConLai <= 0) {
        throw new ApiError(400, `Sách "${book.TenSach}" hiện đã hết bản có sẵn trong kho.`);
    }

    const duplicateBorrow = await borrowCol.findOne({
        MaDocGia: reader.MaDocGia,
        MaSach: book.MaSach,
        TrangThai: { $in: ACTIVE_SLOT_STATUSES },
    });
    if (duplicateBorrow) {
        throw new ApiError(
            400,
            `Bạn đã có một phiếu (${duplicateBorrow.TrangThai}) cho cuốn "${book.TenSach}".`
        );
    }

    const doc = {
        MaDocGia: reader.MaDocGia,
        MaSach: book.MaSach,
        MSNVDuyet: null,
        MSNVGiao: null,
        MSNVNhanTra: null,
        MSNVThuPhat: null,
        NgayDangKy: now,
        NgayDuyet: null,
        HanNhanSach: null,
        NgayMuon: null,
        HanTra: null,
        NgayTra: null,
        SoLanGiaHan: 0,
        NgayGiaHan: null,
        TrangThai: "ChoDuyet",
        LyDoTuChoi: null,
        TinhTrangTra: null,
        MucRach: null,
        LoaiBoKhoiKho: false,
        PhiTre: 0,
        TienPhat: 0,
        GhiChuPhat: null,
        TrangThaiPhat: "KhongPhat",
        NgayThanhToanPhat: null,
        CreatedAt: now,
        UpdatedAt: now,
    };

    const result = await borrowCol.insertOne(doc);
    return getBorrowById(result.insertedId.toString(), authUser);
}

async function listMyBorrows(authUser, query = {}) {
    await syncExpiredApprovedBorrows();
    const now = new Date();
    const pagination = parsePagination(query, 10);
    const col = MongoDB.collection("theodoimuonsach");

    const matchStage = { MaDocGia: authUser.code };

    const trangThai = String(query.TrangThai || query.status || "").trim();
    if (trangThai) {
        const statuses = trangThai.split(",").map((s) => s.trim()).filter(Boolean);
        matchStage.TrangThai = statuses.length > 1 ? { $in: statuses } : statuses[0];
    }

    if (parseBoolean(query.overdue) === true) {
        matchStage.TrangThai = "DangMuon";
        matchStage.HanTra = { $lt: now };
    }

    if (parseBoolean(query.unpaidFine) === true) {
        matchStage.TrangThaiPhat = "ChuaThanhToan";
    }

    const pipeline = [
        { $match: matchStage },
        ...buildBorrowLookupStages(),
        { $sort: { NgayDangKy: -1, _id: -1 } },
    ];

    if (!pagination.all) {
        pipeline.push({ $skip: pagination.skip }, { $limit: pagination.limit });
    }

    const [rows, total] = await Promise.all([
        col.aggregate(pipeline).toArray(),
        col.countDocuments(matchStage),
    ]);

    return {
        items: rows.map((row) => decorateBorrowRuntimeFlags(row, now)),
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function listAllBorrows(query = {}) {
    await syncExpiredApprovedBorrows();
    const now = new Date();
    const pagination = parsePagination(query, 15);
    const col = MongoDB.collection("theodoimuonsach");

    const initialMatch = {};

    const trangThai = String(query.TrangThai || query.status || "").trim();
    if (trangThai) {
        const statuses = trangThai.split(",").map((s) => s.trim()).filter(Boolean);
        initialMatch.TrangThai = statuses.length > 1 ? { $in: statuses } : statuses[0];
    }

    if (parseBoolean(query.overdue) === true) {
        initialMatch.TrangThai = "DangMuon";
        initialMatch.HanTra = { $lt: now };
    }

    if (parseBoolean(query.unpaidFine) === true) {
        initialMatch.TrangThaiPhat = "ChuaThanhToan";
    } else if (query.TrangThaiPhat) {
        initialMatch.TrangThaiPhat = String(query.TrangThaiPhat).trim();
    }

    if (query.MaDocGia) {
        initialMatch.MaDocGia = String(query.MaDocGia).trim();
    }
    if (query.MaSach) {
        initialMatch.MaSach = String(query.MaSach).trim();
    }

    if (query.fromDate || query.toDate) {
        initialMatch.NgayDangKy = {};
        if (query.fromDate) {
            const from = new Date(query.fromDate);
            if (!Number.isNaN(from.getTime())) initialMatch.NgayDangKy.$gte = from;
        }
        if (query.toDate) {
            const to = new Date(query.toDate);
            if (!Number.isNaN(to.getTime())) {
                to.setHours(23, 59, 59, 999);
                initialMatch.NgayDangKy.$lte = to;
            }
        }
        if (Object.keys(initialMatch.NgayDangKy).length === 0) {
            delete initialMatch.NgayDangKy;
        }
    }

    const basePipeline = [{ $match: initialMatch }, ...buildBorrowLookupStages()];

    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        basePipeline.push({
            $addFields: {
                _fullName: {
                    $trim: {
                        input: {
                            $concat: [
                                { $ifNull: ["$DocGia.HoLot", ""] },
                                " ",
                                { $ifNull: ["$DocGia.Ten", ""] },
                            ],
                        },
                    },
                },
            },
        });
        basePipeline.push({
            $match: {
                $or: [
                    { MaDocGia: regex },
                    { MaSach: regex },
                    { "Sach.TenSach": regex },
                    { "DocGia.DienThoai": regex },
                    { _fullName: regex },
                ],
            },
        });
        basePipeline.push({ $project: { _fullName: 0 } });
    }

    const countPipeline = [...basePipeline, { $count: "total" }];
    const dataPipeline = [...basePipeline, { $sort: { NgayDangKy: -1, _id: -1 } }];
    if (!pagination.all) {
        dataPipeline.push({ $skip: pagination.skip }, { $limit: pagination.limit });
    }

    const [rows, countResult] = await Promise.all([
        col.aggregate(dataPipeline).toArray(),
        col.aggregate(countPipeline).toArray(),
    ]);

    const total = countResult[0]?.total || 0;

    return {
        items: rows.map((row) => decorateBorrowRuntimeFlags(row, now)),
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function getBorrowById(id, authUser) {
    await syncExpiredApprovedBorrows();

    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const rows = await MongoDB.collection("theodoimuonsach")
        .aggregate([
            { $match: { _id: MongoDB.toObjectId(id) } },
            ...buildBorrowLookupStages(),
        ])
        .toArray();

    const borrow = rows[0];
    if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }

    if (authUser.role === "USER" && borrow.MaDocGia !== authUser.code) {
        throw new ApiError(403, "Bạn không có quyền xem phiếu mượn này.");
    }

    const staffCodes = [
        borrow.MSNVDuyet,
        borrow.MSNVGiao,
        borrow.MSNVNhanTra,
        borrow.MSNVThuPhat,
    ].filter(Boolean);

    let staffMap = {};
    if (staffCodes.length > 0) {
        const staffs = await MongoDB.collection("nhanvien")
            .find(
                { MSNV: { $in: [...new Set(staffCodes)] } },
                { projection: { MSNV: 1, HoTenNV: 1, ChucVu: 1 } }
            )
            .toArray();
        staffMap = Object.fromEntries(staffs.map((s) => [s.MSNV, s]));
    }

    const decorated = decorateBorrowRuntimeFlags(borrow);
    return {
        ...decorated,
        NhanVienDuyet: borrow.MSNVDuyet ? staffMap[borrow.MSNVDuyet] || null : null,
        NhanVienGiao: borrow.MSNVGiao ? staffMap[borrow.MSNVGiao] || null : null,
        NhanVienNhanTra: borrow.MSNVNhanTra ? staffMap[borrow.MSNVNhanTra] || null : null,
        NhanVienThuPhat: borrow.MSNVThuPhat ? staffMap[borrow.MSNVThuPhat] || null : null,
    };
}

async function approveBorrow(id, authUser) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const borrowCol = MongoDB.collection("theodoimuonsach");
    const bookCol = MongoDB.collection("sach");
    const borrowId = MongoDB.toObjectId(id);
    const borrow = await borrowCol.findOne({ _id: borrowId });

    if (!borrow) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (borrow.TrangThai !== "ChoDuyet") {
        throw new ApiError(400, "Chỉ có thể duyệt phiếu đang ở trạng thái Chờ duyệt.");
    }

    const reader = await MongoDB.collection("docgia").findOne({
        MaDocGia: borrow.MaDocGia,
        DaXoa: { $ne: true },
    });
    if (!reader || reader.TrangThaiThe !== "HoatDong") {
        throw new ApiError(
            400,
            "Thẻ độc giả hiện không hoạt động (đang khóa hoặc danh sách đen), không thể duyệt."
        );
    }

    const now = new Date();
    const bookUpdated = await bookCol.findOneAndUpdate(
        {
            MaSach: borrow.MaSach,
            DaXoa: { $ne: true },
            SoQuyenConLai: { $gt: 0 },
        },
        {
            $inc: { SoQuyenConLai: -1 },
            $set: { UpdatedAt: now },
        },
        { returnDocument: "after" }
    );

    if (!bookUpdated) {
        throw new ApiError(400, "Sách hiện không còn quyển khả dụng trong kho để duyệt.");
    }

    const hanNhanSach = endOfDayAfterDays(now, 2);
    const updatedBorrow = await borrowCol.findOneAndUpdate(
        { _id: borrowId, TrangThai: "ChoDuyet" },
        {
            $set: {
                TrangThai: "DaDuyet",
                MSNVDuyet: authUser.code,
                NgayDuyet: now,
                HanNhanSach: hanNhanSach,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updatedBorrow) {
        await bookCol.updateOne(
            { MaSach: borrow.MaSach },
            { $inc: { SoQuyenConLai: 1 }, $set: { UpdatedAt: new Date() } }
        );
        throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi, không thể duyệt.");
    }

    await notificationService.createNotification({
        MaNguoiNhan: borrow.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: borrow._id.toString(),
        TieuDe: "Phiếu mượn đã được duyệt",
        NoiDung: `Phiếu mượn sách "${bookUpdated.TenSach}" đã được duyệt. Vui lòng đến thư viện nhận sách trước hết ngày ${formatDateVi(
            hanNhanSach
        )}.`,
        Loai: "ThanhCong",
    });

    return getBorrowById(borrow._id.toString(), authUser);
}

async function rejectBorrow(id, authUser, payload = {}) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const LyDoTuChoi = String(payload.LyDoTuChoi || payload.reason || "").trim();
    if (!LyDoTuChoi) {
        throw new ApiError(400, "Vui lòng nhập lý do từ chối phiếu mượn.");
    }

    const now = new Date();
    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");

    const updated = await borrowCol.findOneAndUpdate(
        { _id: borrowId, TrangThai: "ChoDuyet" },
        {
            $set: {
                TrangThai: "TuChoi",
                MSNVDuyet: authUser.code,
                NgayDuyet: now,
                LyDoTuChoi,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updated) {
        const exists = await borrowCol.findOne({ _id: borrowId });
        if (!exists) throw new ApiError(404, "Không tìm thấy phiếu mượn.");
        throw new ApiError(400, "Chỉ có thể từ chối phiếu đang ở trạng thái Chờ duyệt.");
    }

    const book = await MongoDB.collection("sach").findOne(
        { MaSach: updated.MaSach },
        { projection: { TenSach: 1 } }
    );

    await notificationService.createNotification({
        MaNguoiNhan: updated.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: updated._id.toString(),
        TieuDe: "Phiếu mượn bị từ chối",
        NoiDung: `Phiếu mượn sách "${book?.TenSach || updated.MaSach}" đã bị từ chối. Lý do: ${LyDoTuChoi}.`,
        Loai: "CanhBao",
    });

    return getBorrowById(updated._id.toString(), authUser);
}

async function cancelBorrow(id, authUser) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const existing = await borrowCol.findOne({ _id: borrowId });

    if (!existing) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (authUser.role === "USER" && existing.MaDocGia !== authUser.code) {
        throw new ApiError(403, "Bạn không có quyền hủy phiếu mượn này.");
    }
    if (!["ChoDuyet", "DaDuyet"].includes(existing.TrangThai)) {
        throw new ApiError(
            400,
            "Chỉ có thể hủy phiếu đang ở trạng thái Chờ duyệt hoặc Đã duyệt."
        );
    }

    const now = new Date();
    const previousDoc = await borrowCol.findOneAndUpdate(
        {
            _id: borrowId,
            TrangThai: { $in: ["ChoDuyet", "DaDuyet"] },
        },
        {
            $set: {
                TrangThai: "DaHuy",
                UpdatedAt: now,
            },
        },
        { returnDocument: "before" }
    );

    if (!previousDoc) {
        throw new ApiError(409, "Trạng thái phiếu mượn đã thay đổi, không thể hủy.");
    }

    if (previousDoc.TrangThai === "DaDuyet") {
        await MongoDB.collection("sach").updateOne(
            {
                MaSach: previousDoc.MaSach,
                $expr: { $lt: ["$SoQuyenConLai", "$SoQuyen"] },
            },
            {
                $inc: { SoQuyenConLai: 1 },
                $set: { UpdatedAt: now },
            }
        );
    }

    const book = await MongoDB.collection("sach").findOne(
        { MaSach: previousDoc.MaSach },
        { projection: { TenSach: 1 } }
    );

    const byStaff = authUser.role !== "USER";
    await notificationService.createNotification({
        MaNguoiNhan: previousDoc.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: previousDoc._id.toString(),
        TieuDe: "Phiếu mượn đã bị hủy",
        NoiDung: byStaff
            ? `Nhân viên thư viện đã hủy phiếu mượn sách "${book?.TenSach || previousDoc.MaSach}".`
            : `Bạn đã hủy phiếu mượn sách "${book?.TenSach || previousDoc.MaSach}".`,
        Loai: "ThongTin",
    });

    return getBorrowById(previousDoc._id.toString(), authUser);
}

async function handoverBorrow(id, authUser) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const now = new Date();
    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const hanTra = endOfDayAfterDays(now, 14);

    const updated = await borrowCol.findOneAndUpdate(
        {
            _id: borrowId,
            TrangThai: "DaDuyet",
            HanNhanSach: { $gte: now },
        },
        {
            $set: {
                TrangThai: "DangMuon",
                MSNVGiao: authUser.code,
                NgayMuon: now,
                HanTra: hanTra,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updated) {
        const exists = await borrowCol.findOne({ _id: borrowId });
        if (!exists) throw new ApiError(404, "Không tìm thấy phiếu mượn.");
        if (exists.TrangThai === "QuaHanNhan") {
            throw new ApiError(400, "Phiếu mượn đã quá hạn nhận sách và được hoàn kho.");
        }
        throw new ApiError(400, "Chỉ có thể giao sách cho phiếu đang ở trạng thái Đã duyệt.");
    }

    const book = await MongoDB.collection("sach").findOne(
        { MaSach: updated.MaSach },
        { projection: { TenSach: 1 } }
    );

    await notificationService.createNotification({
        MaNguoiNhan: updated.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: updated._id.toString(),
        TieuDe: "Đã giao sách mượn",
        NoiDung: `Bạn đã nhận sách "${book?.TenSach || updated.MaSach}". Hạn trả sách là hết ngày ${formatDateVi(
            hanTra
        )}.`,
        Loai: "ThanhCong",
    });

    return getBorrowById(updated._id.toString(), authUser);
}

async function extendBorrow(id, authUser) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const existing = await borrowCol.findOne({ _id: borrowId });

    if (!existing) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (authUser.role === "USER" && existing.MaDocGia !== authUser.code) {
        throw new ApiError(403, "Bạn không có quyền gia hạn phiếu mượn này.");
    }

    const reader = await MongoDB.collection("docgia").findOne({
        MaDocGia: existing.MaDocGia,
        DaXoa: { $ne: true },
    });
    if (!reader || reader.TrangThaiThe !== "HoatDong") {
        throw new ApiError(403, "Thẻ độc giả hiện không ở trạng thái hoạt động để gia hạn.");
    }

    if (existing.TrangThai !== "DangMuon") {
        throw new ApiError(400, "Chỉ có thể gia hạn phiếu đang ở trạng thái Đang mượn.");
    }
    if ((existing.SoLanGiaHan || 0) >= 1) {
        throw new ApiError(400, "Mỗi phiếu mượn chỉ được gia hạn tối đa 1 lần.");
    }

    const now = new Date();
    if (!existing.HanTra || new Date(existing.HanTra) < now || calculateOverdueDays(existing.HanTra, now) > 0) {
        throw new ApiError(400, "Phiếu mượn đã quá hạn trả, không thể gia hạn.");
    }

    const newHanTra = endOfDayAfterDays(existing.HanTra, 7);

    const updated = await borrowCol.findOneAndUpdate(
        {
            _id: borrowId,
            TrangThai: "DangMuon",
            SoLanGiaHan: 0,
        },
        {
            $set: {
                HanTra: newHanTra,
                SoLanGiaHan: 1,
                NgayGiaHan: now,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updated) {
        throw new ApiError(409, "Không thể gia hạn phiếu mượn lúc này.");
    }

    const book = await MongoDB.collection("sach").findOne(
        { MaSach: updated.MaSach },
        { projection: { TenSach: 1 } }
    );

    await notificationService.createNotification({
        MaNguoiNhan: updated.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: updated._id.toString(),
        TieuDe: "Gia hạn mượn sách thành công",
        NoiDung: `Phiếu mượn sách "${book?.TenSach || updated.MaSach}" đã được gia hạn thêm 7 ngày. Hạn trả mới: ${formatDateVi(
            newHanTra
        )}.`,
        Loai: "ThanhCong",
    });

    return getBorrowById(updated._id.toString(), authUser);
}

async function returnBorrow(id, authUser, payload = {}) {
    await syncExpiredApprovedBorrows();
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const TinhTrangTra = payload.TinhTrangTra ? String(payload.TinhTrangTra).trim() : "BinhThuong";
    if (!RETURN_CONDITIONS.has(TinhTrangTra)) {
        throw new ApiError(400, "Tình trạng trả phải là BinhThuong, Rach hoặc Mat.");
    }

    let MucRach = null;
    let LoaiBoKhoiKho = false;

    if (TinhTrangTra === "Rach") {
        MucRach = payload.MucRach ? String(payload.MucRach).trim() : "";
        if (!TEAR_LEVELS.has(MucRach)) {
            throw new ApiError(400, "Vui lòng chọn mức rách (Nhe hoặc Nang).");
        }
        LoaiBoKhoiKho = parseBoolean(payload.LoaiBoKhoiKho) === true;
    } else if (TinhTrangTra === "Mat") {
        LoaiBoKhoiKho = true;
    }

    const GhiChuPhat = payload.GhiChuPhat ? String(payload.GhiChuPhat).trim() : null;

    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");
    const bookCol = MongoDB.collection("sach");
    const readerCol = MongoDB.collection("docgia");

    const existing = await borrowCol.findOne({ _id: borrowId });
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy phiếu mượn.");
    }
    if (existing.TrangThai !== "DangMuon") {
        throw new ApiError(400, "Chỉ có thể nhận trả phiếu đang ở trạng thái Đang mượn.");
    }

    const book = await bookCol.findOne({ MaSach: existing.MaSach });
    const donGia = Number(book?.DonGia || 0);
    const now = new Date();

    const soNgayTre = calculateOverdueDays(existing.HanTra, now);
    const phiTre = soNgayTre > 0 ? Math.min(soNgayTre * 2000, donGia) : 0;

    let tienHuHong = 0;
    if (TinhTrangTra === "Rach") {
        tienHuHong = MucRach === "Nhe" ? Math.round(donGia * 0.25) : Math.round(donGia * 0.5);
    } else if (TinhTrangTra === "Mat") {
        tienHuHong = donGia + 20000;
    }

    const tienPhat = phiTre + tienHuHong;
    const trangThaiPhat = tienPhat > 0 ? "ChuaThanhToan" : "KhongPhat";

    const updatedBorrow = await borrowCol.findOneAndUpdate(
        { _id: borrowId, TrangThai: "DangMuon" },
        {
            $set: {
                TrangThai: "DaTra",
                MSNVNhanTra: authUser.code,
                NgayTra: now,
                TinhTrangTra,
                MucRach,
                LoaiBoKhoiKho,
                PhiTre: phiTre,
                TienPhat: tienPhat,
                GhiChuPhat,
                TrangThaiPhat: trangThaiPhat,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updatedBorrow) {
        throw new ApiError(409, "Phiếu mượn đã được xử lý trả trước đó.");
    }

    // Update book stock based on condition and discard decision
    if (book) {
        if (TinhTrangTra === "BinhThuong" || (TinhTrangTra === "Rach" && !LoaiBoKhoiKho)) {
            await bookCol.updateOne(
                {
                    _id: book._id,
                    $expr: { $lt: ["$SoQuyenConLai", "$SoQuyen"] },
                },
                {
                    $inc: { SoQuyenConLai: 1 },
                    $set: { UpdatedAt: now },
                }
            );
        } else {
            // Mat or Rach with LoaiBoKhoiKho = true -> reduce total SoQuyen (do not restore SoQuyenConLai)
            const nextSoQuyen = Math.max(0, (book.SoQuyen || 0) - 1);
            const nextConLai = Math.min(book.SoQuyenConLai || 0, nextSoQuyen);
            await bookCol.updateOne(
                { _id: book._id },
                {
                    $set: {
                        SoQuyen: nextSoQuyen,
                        SoQuyenConLai: nextConLai,
                        UpdatedAt: now,
                    },
                }
            );
        }
    }

    // Violation tracking & auto blacklist when SoLanViPham >= 3
    let movedToBlacklist = false;
    if (soNgayTre > 0 || TinhTrangTra === "Mat") {
        const updatedReader = await readerCol.findOneAndUpdate(
            { MaDocGia: existing.MaDocGia },
            {
                $inc: { SoLanViPham: 1 },
                $set: { UpdatedAt: now },
            },
            { returnDocument: "after" }
        );

        if (
            updatedReader &&
            updatedReader.SoLanViPham >= 3 &&
            updatedReader.TrangThaiThe !== "Khoa" &&
            updatedReader.TrangThaiThe !== "DanhSachDen"
        ) {
            await readerCol.updateOne(
                { _id: updatedReader._id },
                { $set: { TrangThaiThe: "DanhSachDen", UpdatedAt: now } }
            );
            movedToBlacklist = true;
        }
    }

    const bookName = book?.TenSach || existing.MaSach;
    const fineDetail =
        tienPhat > 0
            ? ` Tổng tiền phạt: ${formatCurrencyVi(tienPhat)} (Chưa thanh toán).`
            : " Không phát sinh tiền phạt.";

    await notificationService.createNotification({
        MaNguoiNhan: existing.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: existing._id.toString(),
        TieuDe: "Đã xác nhận trả sách",
        NoiDung: `Sách "${bookName}" đã được ghi nhận trả (${TinhTrangTra}).${fineDetail}`,
        Loai: tienPhat > 0 ? "CanhBao" : "ThanhCong",
    });

    if (movedToBlacklist) {
        await notificationService.createNotification({
            MaNguoiNhan: existing.MaDocGia,
            LoaiNguoiNhan: "docgia",
            MaPhieuMuon: existing._id.toString(),
            TieuDe: "Tài khoản bị đưa vào danh sách đen",
            NoiDung:
                "Bạn đã tích lũy đủ 3 lần vi phạm nên thẻ thư viện tự động chuyển sang trạng thái Danh sách đen. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
            Loai: "CanhBao",
        });
    }

    return getBorrowById(updatedBorrow._id.toString(), authUser);
}

async function payFine(id, authUser) {
    if (!MongoDB.isValidObjectId(id)) {
        throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
    }

    const now = new Date();
    const borrowId = MongoDB.toObjectId(id);
    const borrowCol = MongoDB.collection("theodoimuonsach");

    const updated = await borrowCol.findOneAndUpdate(
        {
            _id: borrowId,
            TrangThaiPhat: "ChuaThanhToan",
        },
        {
            $set: {
                TrangThaiPhat: "DaThanhToan",
                MSNVThuPhat: authUser.code,
                NgayThanhToanPhat: now,
                UpdatedAt: now,
            },
        },
        { returnDocument: "after" }
    );

    if (!updated) {
        const exists = await borrowCol.findOne({ _id: borrowId });
        if (!exists) throw new ApiError(404, "Không tìm thấy phiếu mượn.");
        throw new ApiError(400, "Phiếu mượn này không có khoản phạt chưa thanh toán.");
    }

    const book = await MongoDB.collection("sach").findOne(
        { MaSach: updated.MaSach },
        { projection: { TenSach: 1 } }
    );

    await notificationService.createNotification({
        MaNguoiNhan: updated.MaDocGia,
        LoaiNguoiNhan: "docgia",
        MaPhieuMuon: updated._id.toString(),
        TieuDe: "Đã thanh toán tiền phạt",
        NoiDung: `Thư viện đã thu khoản phạt ${formatCurrencyVi(updated.TienPhat)} cho phiếu mượn sách "${
            book?.TenSach || updated.MaSach
        }".`,
        Loai: "ThanhCong",
    });

    return getBorrowById(updated._id.toString(), authUser);
}

module.exports = {
    syncExpiredApprovedBorrows,
    calculateOverdueDays,
    createBorrow,
    listMyBorrows,
    listAllBorrows,
    getBorrowById,
    approveBorrow,
    rejectBorrow,
    cancelBorrow,
    handoverBorrow,
    extendBorrow,
    returnBorrow,
    payFine,
};
