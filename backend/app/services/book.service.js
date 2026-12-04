const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const {
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
} = require("../utils/code-generator.util");
const {
    parsePagination,
    parseBoolean,
    buildPaginationMeta,
} = require("../utils/sanitize.util");
const { deleteUploadedFile } = require("../middlewares/upload.middleware");

function buildBookLookupStages() {
    return [
        {
            $lookup: {
                from: "nhaxuatban",
                localField: "MaNXB",
                foreignField: "MaNXB",
                as: "_nxb",
            },
        },
        {
            $lookup: {
                from: "theloai",
                localField: "MaTheLoai",
                foreignField: "MaTheLoai",
                as: "_theloai",
            },
        },
        {
            $lookup: {
                from: "kesach",
                localField: "MaKe",
                foreignField: "MaKe",
                as: "_kesach",
            },
        },
        {
            $addFields: {
                NhaXuatBan: { $arrayElemAt: ["$_nxb", 0] },
                TheLoai: { $arrayElemAt: ["$_theloai", 0] },
                KeSach: { $arrayElemAt: ["$_kesach", 0] },
            },
        },
        {
            $project: {
                _nxb: 0,
                _theloai: 0,
                _kesach: 0,
            },
        },
    ];
}

function buildSortStage(query = {}) {
    const sortBy = String(query.sortBy || query.sort || "").trim();
    const order = String(query.order || "desc").toLowerCase() === "asc" ? 1 : -1;

    switch (sortBy) {
        case "newest":
            return { CreatedAt: -1, MaSach: -1 };
        case "oldest":
            return { CreatedAt: 1, MaSach: 1 };
        case "price_asc":
            return { DonGia: 1, TenSach: 1 };
        case "price_desc":
            return { DonGia: -1, TenSach: 1 };
        case "title_asc":
            return { TenSach: 1 };
        case "title_desc":
            return { TenSach: -1 };
        case "available":
            return { SoQuyenConLai: -1, TenSach: 1 };
        default: {
            const allowedFields = new Set([
                "MaSach",
                "TenSach",
                "DonGia",
                "SoQuyen",
                "SoQuyenConLai",
                "NamXuatBan",
                "CreatedAt",
                "UpdatedAt",
            ]);
            if (allowedFields.has(sortBy)) {
                return { [sortBy]: order, _id: -1 };
            }
            return { CreatedAt: -1, MaSach: -1 };
        }
    }
}

async function resolveCatalogReferences({ MaNXB, MaTheLoai, MaKe, ViTriNgan }) {
    const [publisher, category, shelf] = await Promise.all([
        findByIdOrCode("nhaxuatban", MaNXB, "MaNXB"),
        findByIdOrCode("theloai", MaTheLoai, "MaTheLoai"),
        findByIdOrCode("kesach", MaKe, "MaKe"),
    ]);

    if (!publisher) {
        throw new ApiError(400, "Nhà xuất bản không tồn tại.");
    }
    if (!category) {
        throw new ApiError(400, "Thể loại sách không tồn tại.");
    }
    if (!shelf) {
        throw new ApiError(400, "Kệ sách không tồn tại.");
    }

    const slot = Number(ViTriNgan);
    if (!Number.isInteger(slot) || slot < 1 || slot > shelf.SoNgan) {
        throw new ApiError(
            400,
            `Vị trí ngăn phải là số nguyên từ 1 đến ${shelf.SoNgan} (số ngăn của kệ ${shelf.TenKe}).`
        );
    }

    return {
        MaNXB: publisher.MaNXB,
        MaTheLoai: category.MaTheLoai,
        MaKe: shelf.MaKe,
        ViTriNgan: slot,
    };
}

async function listBooks(query = {}, authUser = null) {
    const col = MongoDB.collection("sach");
    const pagination = parsePagination(query, 12);
    const isStaffOrAdmin = authUser && ["STAFF", "ADMIN"].includes(authUser.role);

    const matchStage = {};

    const includeDeleted = String(query.includeDeleted || "").trim().toLowerCase();
    if (isStaffOrAdmin) {
        if (includeDeleted === "only") {
            matchStage.DaXoa = true;
        } else if (includeDeleted !== "true") {
            const daXoaParam = parseBoolean(query.DaXoa);
            matchStage.DaXoa = daXoaParam === null ? { $ne: true } : daXoaParam;
        }
    } else {
        matchStage.DaXoa = { $ne: true };
    }

    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [{ MaSach: regex }, { TenSach: regex }, { NguonGoc: regex }];
    }

    const maNXB = String(query.MaNXB || query.publisher || "").trim();
    if (maNXB) matchStage.MaNXB = maNXB;

    const maTheLoai = String(query.MaTheLoai || query.category || "").trim();
    if (maTheLoai) matchStage.MaTheLoai = maTheLoai;

    const maKe = String(query.MaKe || query.shelf || "").trim();
    if (maKe) matchStage.MaKe = maKe;

    const availableOnly = parseBoolean(query.availableOnly ?? query.conHang);
    if (availableOnly === true) {
        matchStage.SoQuyenConLai = { $gt: 0 };
    } else if (availableOnly === false) {
        matchStage.SoQuyenConLai = 0;
    }

    const sortStage = buildSortStage(query);

    const pipeline = [
        { $match: matchStage },
        ...buildBookLookupStages(),
        { $sort: sortStage },
    ];

    if (!pagination.all) {
        pipeline.push({ $skip: pagination.skip }, { $limit: pagination.limit });
    }

    const [items, total] = await Promise.all([
        col.aggregate(pipeline).toArray(),
        col.countDocuments(matchStage),
    ]);

    return {
        items,
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function getBookById(idOrCode, authUser = null) {
    const isStaffOrAdmin = authUser && ["STAFF", "ADMIN"].includes(authUser.role);
    const book = await findByIdOrCode("sach", idOrCode, "MaSach");

    if (!book || (book.DaXoa === true && !isStaffOrAdmin)) {
        throw new ApiError(404, "Không tìm thấy sách.");
    }

    const enriched = await MongoDB.collection("sach")
        .aggregate([{ $match: { _id: book._id } }, ...buildBookLookupStages()])
        .toArray();

    return enriched[0];
}

async function createBook(payload = {}, file = null) {
    const TenSach = String(payload.TenSach || "").trim();
    const NguonGoc = String(payload.NguonGoc || "").trim();
    const MoTa = String(payload.MoTa || "").trim();

    if (!TenSach) {
        throw new ApiError(400, "Tên sách không được để trống.");
    }

    const DonGia = Number(payload.DonGia);
    if (Number.isNaN(DonGia) || DonGia < 0) {
        throw new ApiError(400, "Đơn giá sách phải là số lớn hơn hoặc bằng 0.");
    }

    const SoQuyen = Number(payload.SoQuyen);
    if (!Number.isInteger(SoQuyen) || SoQuyen < 0) {
        throw new ApiError(400, "Số quyển phải là số nguyên lớn hơn hoặc bằng 0.");
    }

    const SoQuyenConLai =
        payload.SoQuyenConLai !== undefined && payload.SoQuyenConLai !== ""
            ? Number(payload.SoQuyenConLai)
            : SoQuyen;
    if (!Number.isInteger(SoQuyenConLai) || SoQuyenConLai < 0 || SoQuyenConLai > SoQuyen) {
        throw new ApiError(400, "Số quyển còn lại phải từ 0 đến tổng số quyển.");
    }

    const currentYear = new Date().getFullYear() + 1;
    const NamXuatBan = Number(payload.NamXuatBan);
    if (!Number.isInteger(NamXuatBan) || NamXuatBan < 1800 || NamXuatBan > currentYear) {
        throw new ApiError(400, `Năm xuất bản phải là số nguyên từ 1800 đến ${currentYear}.`);
    }

    const refs = await resolveCatalogReferences({
        MaNXB: payload.MaNXB,
        MaTheLoai: payload.MaTheLoai,
        MaKe: payload.MaKe,
        ViTriNgan: payload.ViTriNgan,
    });

    const hinhAnh = file
        ? `/uploads/covers/${file.filename}`
        : String(payload.HinhAnh || "").trim();

    const now = new Date();
    const created = await insertWithGeneratedCode({
        collectionName: "sach",
        fieldName: "MaSach",
        prefix: "S",
        padLength: 4,
        buildDoc: (MaSach) => ({
            MaSach,
            TenSach,
            DonGia,
            SoQuyen,
            SoQuyenConLai,
            NamXuatBan,
            MaNXB: refs.MaNXB,
            MaTheLoai: refs.MaTheLoai,
            MaKe: refs.MaKe,
            ViTriNgan: refs.ViTriNgan,
            NguonGoc,
            HinhAnh: hinhAnh,
            MoTa,
            DaXoa: false,
            CreatedAt: now,
            UpdatedAt: now,
        }),
    });

    return getBookById(created._id.toString(), { role: "ADMIN" });
}

async function updateBook(idOrCode, payload = {}, file = null) {
    const existing = await findByIdOrCode("sach", idOrCode, "MaSach");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy sách.");
    }

    const updates = { UpdatedAt: new Date() };

    if (payload.TenSach !== undefined) {
        const TenSach = String(payload.TenSach).trim();
        if (!TenSach) throw new ApiError(400, "Tên sách không được để trống.");
        updates.TenSach = TenSach;
    }

    if (payload.NguonGoc !== undefined) {
        updates.NguonGoc = String(payload.NguonGoc).trim();
    }

    if (payload.MoTa !== undefined) {
        updates.MoTa = String(payload.MoTa).trim();
    }

    if (payload.DonGia !== undefined && payload.DonGia !== "") {
        const DonGia = Number(payload.DonGia);
        if (Number.isNaN(DonGia) || DonGia < 0) {
            throw new ApiError(400, "Đơn giá sách phải lớn hơn hoặc bằng 0.");
        }
        updates.DonGia = DonGia;
    }

    if (payload.NamXuatBan !== undefined && payload.NamXuatBan !== "") {
        const currentYear = new Date().getFullYear() + 1;
        const NamXuatBan = Number(payload.NamXuatBan);
        if (!Number.isInteger(NamXuatBan) || NamXuatBan < 1800 || NamXuatBan > currentYear) {
            throw new ApiError(400, `Năm xuất bản phải là số nguyên từ 1800 đến ${currentYear}.`);
        }
        updates.NamXuatBan = NamXuatBan;
    }

    const hasSoQuyen = payload.SoQuyen !== undefined && payload.SoQuyen !== "";
    const hasSoQuyenConLai =
        payload.SoQuyenConLai !== undefined && payload.SoQuyenConLai !== "";

    if (hasSoQuyen || hasSoQuyenConLai) {
        const activeHeldCount = await MongoDB.collection("theodoimuonsach").countDocuments({
            MaSach: existing.MaSach,
            TrangThai: { $in: ["DaDuyet", "DangMuon"] },
        });

        const nextSoQuyen = hasSoQuyen ? Number(payload.SoQuyen) : existing.SoQuyen;
        if (!Number.isInteger(nextSoQuyen) || nextSoQuyen < 0) {
            throw new ApiError(400, "Số quyển phải là số nguyên lớn hơn hoặc bằng 0.");
        }

        const nextSoQuyenConLai = hasSoQuyenConLai
            ? Number(payload.SoQuyenConLai)
            : existing.SoQuyenConLai + (nextSoQuyen - existing.SoQuyen);

        if (
            !Number.isInteger(nextSoQuyenConLai) ||
            nextSoQuyenConLai < 0 ||
            nextSoQuyenConLai > nextSoQuyen
        ) {
            throw new ApiError(400, "Số quyển còn lại phải nằm trong khoảng từ 0 đến tổng số quyển.");
        }

        if (nextSoQuyen - nextSoQuyenConLai < activeHeldCount) {
            throw new ApiError(
                400,
                `Hiện có ${activeHeldCount} quyển đang được duyệt hoặc đang mượn, không thể cập nhật tồn kho vượt quá ${
                    nextSoQuyen - activeHeldCount
                } quyển còn lại.`
            );
        }

        updates.SoQuyen = nextSoQuyen;
        updates.SoQuyenConLai = nextSoQuyenConLai;
    }

    const nextRefs = await resolveCatalogReferences({
        MaNXB: payload.MaNXB !== undefined ? payload.MaNXB : existing.MaNXB,
        MaTheLoai: payload.MaTheLoai !== undefined ? payload.MaTheLoai : existing.MaTheLoai,
        MaKe: payload.MaKe !== undefined ? payload.MaKe : existing.MaKe,
        ViTriNgan: payload.ViTriNgan !== undefined ? payload.ViTriNgan : existing.ViTriNgan,
    });
    Object.assign(updates, nextRefs);

    if (file) {
        updates.HinhAnh = `/uploads/covers/${file.filename}`;
    } else if (payload.removeImage === "true" || payload.removeImage === true) {
        updates.HinhAnh = "";
    } else if (typeof payload.HinhAnh === "string" && payload.HinhAnh.trim() !== "") {
        updates.HinhAnh = payload.HinhAnh.trim();
    }

    await MongoDB.collection("sach").updateOne({ _id: existing._id }, { $set: updates });

    if ((file || payload.removeImage === "true" || payload.removeImage === true) && existing.HinhAnh) {
        deleteUploadedFile(existing.HinhAnh);
    }

    return getBookById(existing._id.toString(), { role: "ADMIN" });
}

async function softDeleteBook(idOrCode) {
    const existing = await findByIdOrCode("sach", idOrCode, "MaSach");
    if (!existing || existing.DaXoa === true) {
        throw new ApiError(404, "Không tìm thấy sách.");
    }

    const blockingBorrows = await MongoDB.collection("theodoimuonsach").countDocuments({
        MaSach: existing.MaSach,
        TrangThai: { $in: ["ChoDuyet", "DaDuyet", "DangMuon"] },
    });

    if (blockingBorrows > 0) {
        throw new ApiError(
            400,
            `Không thể xóa sách "${existing.TenSach}" vì còn ${blockingBorrows} phiếu đang chờ duyệt, đã duyệt hoặc đang mượn.`
        );
    }

    await MongoDB.collection("sach").updateOne(
        { _id: existing._id },
        { $set: { DaXoa: true, UpdatedAt: new Date() } }
    );

    return getBookById(existing._id.toString(), { role: "ADMIN" });
}

async function restoreBook(idOrCode) {
    const existing = await findByIdOrCode("sach", idOrCode, "MaSach");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy sách.");
    }
    if (existing.DaXoa !== true) {
        throw new ApiError(400, "Sách này hiện không ở trạng thái đã xóa.");
    }

    await resolveCatalogReferences({
        MaNXB: existing.MaNXB,
        MaTheLoai: existing.MaTheLoai,
        MaKe: existing.MaKe,
        ViTriNgan: existing.ViTriNgan,
    });

    await MongoDB.collection("sach").updateOne(
        { _id: existing._id },
        { $set: { DaXoa: false, UpdatedAt: new Date() } }
    );

    return getBookById(existing._id.toString(), { role: "ADMIN" });
}

module.exports = {
    listBooks,
    getBookById,
    createBook,
    updateBook,
    softDeleteBook,
    restoreBook,
};
