const MongoDB = require("../utils/mongodb.util");
const ApiError = require("../utils/api-error");
const { parsePagination, buildPaginationMeta } = require("../utils/sanitize.util");

async function createNotification({
    MaNguoiNhan,
    LoaiNguoiNhan = "docgia",
    MaPhieuMuon = null,
    TieuDe,
    NoiDung,
    Loai = "ThongTin",
}) {
    if (!MaNguoiNhan || !TieuDe || !NoiDung) {
        return null;
    }

    const doc = {
        MaNguoiNhan,
        LoaiNguoiNhan,
        MaPhieuMuon: MaPhieuMuon ? String(MaPhieuMuon) : null,
        TieuDe,
        NoiDung,
        Loai,
        DaDoc: false,
        ThoiGian: new Date(),
    };

    const result = await MongoDB.collection("thongbao").insertOne(doc);
    return { ...doc, _id: result.insertedId };
}

async function getNotifications(authUser, query = {}) {
    const col = MongoDB.collection("thongbao");
    const pagination = parsePagination(query, 20);

    const baseFilter = {
        MaNguoiNhan: authUser.code,
        LoaiNguoiNhan: authUser.userType,
    };

    const filter = { ...baseFilter };
    if (query.unreadOnly === "true" || query.unreadOnly === "1") {
        filter.DaDoc = false;
    }

    const cursor = col.find(filter).sort({ ThoiGian: -1 });
    if (!pagination.all) {
        cursor.skip(pagination.skip).limit(pagination.limit);
    }

    const [items, total, unreadCount] = await Promise.all([
        cursor.toArray(),
        col.countDocuments(filter),
        col.countDocuments({ ...baseFilter, DaDoc: false }),
    ]);

    return {
        items,
        unreadCount,
        pagination: buildPaginationMeta(total, pagination),
    };
}

async function markAsRead(notificationId, authUser) {
    if (!MongoDB.isValidObjectId(notificationId)) {
        throw new ApiError(400, "Mã thông báo không hợp lệ.");
    }

    const col = MongoDB.collection("thongbao");
    const updated = await col.findOneAndUpdate(
        {
            _id: MongoDB.toObjectId(notificationId),
            MaNguoiNhan: authUser.code,
            LoaiNguoiNhan: authUser.userType,
        },
        { $set: { DaDoc: true } },
        { returnDocument: "after" }
    );

    if (!updated) {
        throw new ApiError(404, "Không tìm thấy thông báo.");
    }

    return updated;
}

async function markAllAsRead(authUser) {
    const col = MongoDB.collection("thongbao");
    const result = await col.updateMany(
        {
            MaNguoiNhan: authUser.code,
            LoaiNguoiNhan: authUser.userType,
            DaDoc: false,
        },
        { $set: { DaDoc: true } }
    );

    return { modifiedCount: result.modifiedCount };
}

module.exports = {
    createNotification,
    getNotifications,
    markAsRead,
    markAllAsRead,
};
