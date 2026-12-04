const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const {
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
} = require("../utils/code-generator.util");
const { parsePagination, buildPaginationMeta } = require("../utils/sanitize.util");

async function listShelves(query = {}) {
    const col = MongoDB.collection("kesach");
    const pagination = parsePagination(query, 20);

    const matchStage = {};
    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [{ MaKe: regex }, { TenKe: regex }, { KhuVuc: regex }];
    }

    const basePipeline = [
        { $match: matchStage },
        {
            $lookup: {
                from: "sach",
                let: { maKe: "$MaKe" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$MaKe", "$$maKe"] },
                                    { $ne: ["$DaXoa", true] },
                                ],
                            },
                        },
                    },
                    { $project: { _id: 1, SoQuyen: 1 } },
                ],
                as: "_books",
            },
        },
        {
            $addFields: {
                SoDauSach: { $size: "$_books" },
                TongSoQuyen: { $sum: "$_books.SoQuyen" },
            },
        },
        { $project: { _books: 0 } },
        { $sort: { MaKe: 1 } },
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

async function getShelfById(idOrCode) {
    const shelf = await findByIdOrCode("kesach", idOrCode, "MaKe");
    if (!shelf) {
        throw new ApiError(404, "Không tìm thấy kệ sách.");
    }

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaKe: shelf.MaKe,
        DaXoa: { $ne: true },
    });

    return { ...shelf, SoDauSach: linkedCount };
}

async function createShelf(payload = {}) {
    const TenKe = String(payload.TenKe || "").trim();
    const KhuVuc = String(payload.KhuVuc || "").trim();
    const SoNgan = Number(payload.SoNgan);

    if (!TenKe) {
        throw new ApiError(400, "Tên kệ sách không được để trống.");
    }
    if (!KhuVuc) {
        throw new ApiError(400, "Khu vực kệ sách không được để trống.");
    }
    if (!Number.isInteger(SoNgan) || SoNgan < 1) {
        throw new ApiError(400, "Số ngăn phải là số nguyên lớn hơn hoặc bằng 1.");
    }

    const now = new Date();
    const created = await insertWithGeneratedCode({
        collectionName: "kesach",
        fieldName: "MaKe",
        prefix: "KE",
        padLength: 3,
        buildDoc: (MaKe) => ({
            MaKe,
            TenKe,
            KhuVuc,
            SoNgan,
            CreatedAt: now,
            UpdatedAt: now,
        }),
    });

    return { ...created, SoDauSach: 0 };
}

async function updateShelf(idOrCode, payload = {}) {
    const existing = await findByIdOrCode("kesach", idOrCode, "MaKe");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy kệ sách.");
    }

    const updates = { UpdatedAt: new Date() };

    if (payload.TenKe !== undefined) {
        const TenKe = String(payload.TenKe).trim();
        if (!TenKe) throw new ApiError(400, "Tên kệ sách không được để trống.");
        updates.TenKe = TenKe;
    }

    if (payload.KhuVuc !== undefined) {
        const KhuVuc = String(payload.KhuVuc).trim();
        if (!KhuVuc) throw new ApiError(400, "Khu vực kệ sách không được để trống.");
        updates.KhuVuc = KhuVuc;
    }

    if (payload.SoNgan !== undefined) {
        const SoNgan = Number(payload.SoNgan);
        if (!Number.isInteger(SoNgan) || SoNgan < 1) {
            throw new ApiError(400, "Số ngăn phải là số nguyên lớn hơn hoặc bằng 1.");
        }
        if (SoNgan < existing.SoNgan) {
            const conflictingBook = await MongoDB.collection("sach").findOne({
                MaKe: existing.MaKe,
                DaXoa: { $ne: true },
                ViTriNgan: { $gt: SoNgan },
            });
            if (conflictingBook) {
                throw new ApiError(
                    400,
                    `Không thể giảm số ngăn xuống ${SoNgan} vì sách "${conflictingBook.TenSach}" đang ở ngăn ${conflictingBook.ViTriNgan}.`
                );
            }
        }
        updates.SoNgan = SoNgan;
    }

    const updated = await MongoDB.collection("kesach").findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaKe: updated.MaKe,
        DaXoa: { $ne: true },
    });

    return { ...updated, SoDauSach: linkedCount };
}

async function deleteShelf(idOrCode) {
    const existing = await findByIdOrCode("kesach", idOrCode, "MaKe");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy kệ sách.");
    }

    const activeBookCount = await MongoDB.collection("sach").countDocuments({
        MaKe: existing.MaKe,
        DaXoa: { $ne: true },
    });
    if (activeBookCount > 0) {
        throw new ApiError(
            400,
            `Không thể xóa kệ "${existing.TenKe}" vì vẫn còn ${activeBookCount} đầu sách đang xếp trên kệ.`
        );
    }

    await MongoDB.collection("kesach").deleteOne({ _id: existing._id });
    return { deleted: existing };
}

module.exports = {
    listShelves,
    getShelfById,
    createShelf,
    updateShelf,
    deleteShelf,
};
