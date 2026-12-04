const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const {
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
} = require("../utils/code-generator.util");
const { parsePagination, buildPaginationMeta } = require("../utils/sanitize.util");

async function listPublishers(query = {}) {
    const col = MongoDB.collection("nhaxuatban");
    const pagination = parsePagination(query, 20);

    const matchStage = {};
    const search = String(query.search || query.q || "").trim();
    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        matchStage.$or = [{ MaNXB: regex }, { TenNXB: regex }, { DiaChi: regex }];
    }

    const basePipeline = [
        { $match: matchStage },
        {
            $lookup: {
                from: "sach",
                let: { maNXB: "$MaNXB" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$MaNXB", "$$maNXB"] },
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
        { $sort: { MaNXB: 1 } },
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

async function getPublisherById(idOrCode) {
    const publisher = await findByIdOrCode("nhaxuatban", idOrCode, "MaNXB");
    if (!publisher) {
        throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
    }

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaNXB: publisher.MaNXB,
        DaXoa: { $ne: true },
    });

    return { ...publisher, SoDauSach: linkedCount };
}

async function createPublisher(payload = {}) {
    const TenNXB = String(payload.TenNXB || "").trim();
    const DiaChi = String(payload.DiaChi || "").trim();

    if (!TenNXB) {
        throw new ApiError(400, "Tên nhà xuất bản không được để trống.");
    }

    const col = MongoDB.collection("nhaxuatban");
    const dup = await col.findOne({ TenNXB: new RegExp(`^${escapeRegex(TenNXB)}$`, "i") });
    if (dup) {
        throw new ApiError(409, "Tên nhà xuất bản đã tồn tại.");
    }

    const now = new Date();
    const created = await insertWithGeneratedCode({
        collectionName: "nhaxuatban",
        fieldName: "MaNXB",
        prefix: "NXB",
        padLength: 3,
        buildDoc: (MaNXB) => ({
            MaNXB,
            TenNXB,
            DiaChi,
            CreatedAt: now,
            UpdatedAt: now,
        }),
    });

    return { ...created, SoDauSach: 0 };
}

async function updatePublisher(idOrCode, payload = {}) {
    const existing = await findByIdOrCode("nhaxuatban", idOrCode, "MaNXB");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
    }

    const updates = { UpdatedAt: new Date() };
    const col = MongoDB.collection("nhaxuatban");

    if (payload.TenNXB !== undefined) {
        const TenNXB = String(payload.TenNXB).trim();
        if (!TenNXB) {
            throw new ApiError(400, "Tên nhà xuất bản không được để trống.");
        }
        const dup = await col.findOne({
            TenNXB: new RegExp(`^${escapeRegex(TenNXB)}$`, "i"),
            _id: { $ne: existing._id },
        });
        if (dup) {
            throw new ApiError(409, "Tên nhà xuất bản đã tồn tại.");
        }
        updates.TenNXB = TenNXB;
    }

    if (payload.DiaChi !== undefined) {
        updates.DiaChi = String(payload.DiaChi).trim();
    }

    const updated = await col.findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    const linkedCount = await MongoDB.collection("sach").countDocuments({
        MaNXB: updated.MaNXB,
        DaXoa: { $ne: true },
    });

    return { ...updated, SoDauSach: linkedCount };
}

async function deletePublisher(idOrCode) {
    const existing = await findByIdOrCode("nhaxuatban", idOrCode, "MaNXB");
    if (!existing) {
        throw new ApiError(404, "Không tìm thấy nhà xuất bản.");
    }

    const activeBookCount = await MongoDB.collection("sach").countDocuments({
        MaNXB: existing.MaNXB,
        DaXoa: { $ne: true },
    });
    if (activeBookCount > 0) {
        throw new ApiError(
            400,
            `Không thể xóa nhà xuất bản "${existing.TenNXB}" vì vẫn còn ${activeBookCount} đầu sách đang tham chiếu.`
        );
    }

    await MongoDB.collection("nhaxuatban").deleteOne({ _id: existing._id });
    return { deleted: existing };
}

module.exports = {
    listPublishers,
    getPublisherById,
    createPublisher,
    updatePublisher,
    deletePublisher,
};
