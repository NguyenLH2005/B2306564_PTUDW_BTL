const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const {
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
} = require("../utils/code-generator.util");
const { parsePagination, buildPaginationMeta } = require("../utils/sanitize.util");

async function listCategories(query = {}) {
    const col = MongoDB.collection("theloai");
    const pagination = parsePagination(query, 20);

    const matchStage = {};
    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [{ MaTheLoai: regex }, { TenTheLoai: regex }, { MoTa: regex }];
    }

    const basePipeline = [
        { $match: matchStage },
        {
            $lookup: {
                from: "sach",
                let: { maTheLoai: "$MaTheLoai" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$MaTheLoai", "$$maTheLoai"] },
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
        { $sort: { MaTheLoai: 1 } },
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

async function getCategoryById(idOrCode) {
    const category = await findByIdOrCode("theloai", idOrCode, "MaTheLoai");
    if (!category) {
        throw new ApiError(404, "Không tìm thấy thể loại.");
    }

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaTheLoai: category.MaTheLoai,
        DaXoa: { $ne: true },
    });

    return { ...category, SoDauSach: linkedCount };
}

async function createCategory(payload = {}) {
    const TenTheLoai = String(payload.TenTheLoai || "").trim();
    const MoTa = String(payload.MoTa || "").trim();

    if (!TenTheLoai) {
        throw new ApiError(400, "Tên thể loại không được để trống.");
    }

    const col = MongoDB.collection("theloai");
    const dup = await col.findOne({ TenTheLoai: new RegExp(`^${escapeRegex(TenTheLoai)}$`, "i") });
    if (dup) {
        throw new ApiError(409, "Tên thể loại đã tồn tại.");
    }

    const now = new Date();
    const created = await insertWithGeneratedCode({
        collectionName: "theloai",
        fieldName: "MaTheLoai",
        prefix: "TL",
        padLength: 3,
        buildDoc: (MaTheLoai) => ({
            MaTheLoai,
            TenTheLoai,
            MoTa,
            CreatedAt: now,
            UpdatedAt: now,
        }),
    });

    return { ...created, SoDauSach: 0 };
}

async function updateCategory(idOrCode, payload = {}) {
    const existing = await findByIdOrCode("theloai", idOrCode, "MaTheLoai");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy thể loại.");
    }

    const updates = { UpdatedAt: new Date() };
    const col = MongoDB.collection("theloai");

    if (payload.TenTheLoai !== undefined) {
        const TenTheLoai = String(payload.TenTheLoai).trim();
        if (!TenTheLoai) {
            throw new ApiError(400, "Tên thể loại không được để trống.");
        }
        const dup = await col.findOne({
            TenTheLoai: new RegExp(`^${escapeRegex(TenTheLoai)}$`, "i"),
            _id: { $ne: existing._id },
        });
        if (dup) {
            throw new ApiError(409, "Tên thể loại đã tồn tại.");
        }
        updates.TenTheLoai = TenTheLoai;
    }

    if (payload.MoTa !== undefined) {
        updates.MoTa = String(payload.MoTa).trim();
    }

    const updated = await col.findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaTheLoai: updated.MaTheLoai,
        DaXoa: { $ne: true },
    });

    return { ...updated, SoDauSach: linkedCount };
}

async function deleteCategory(idOrCode) {
    const existing = await findByIdOrCode("theloai", idOrCode, "MaTheLoai");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy thể loại.");
    }

    const activeBookCount = await MongoDB.collection("sach").countDocuments({
        MaTheLoai: existing.MaTheLoai,
        DaXoa: { $ne: true },
    });
    if (activeBookCount > 0) {
        throw new ApiError(
            400,
            `Không thể xóa thể loại "${existing.TenTheLoai}" vì vẫn còn ${activeBookCount} đầu sách đang tham chiếu.`
        );
    }

    await MongoDB.collection("theloai").deleteOne({ _id: existing._id });
    return { deleted: existing };
}

module.exports = {
    listCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
};
