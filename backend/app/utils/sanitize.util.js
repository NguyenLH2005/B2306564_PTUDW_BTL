function sanitizeReader(doc) {
    if (!doc) return null;
    const { MatKhau, ...rest } = doc;
    return {
        ...rest,
        VaiTro: "USER",
    };
}

function sanitizeStaff(doc) {
    if (!doc) return null;
    const { Password, ...rest } = doc;
    return rest;
}

function parsePagination(query = {}, defaultLimit = 12) {
    const all = query.all === "true" || query.all === "1" || query.limit === "0";
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = all ? 0 : Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
    const skip = all ? 0 : (page - 1) * limit;
    return { all, page, limit, skip };
}

function parseBoolean(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        const lower = value.trim().toLowerCase();
        if (lower === "true" || lower === "1") return true;
        if (lower === "false" || lower === "0") return false;
    }
    return null;
}

function buildPaginationMeta(total, { all, page, limit }) {
    if (all || limit === 0) {
        return {
            page: 1,
            limit: total,
            total,
            totalPages: total > 0 ? 1 : 0,
        };
    }
    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    };
}

module.exports = {
    sanitizeReader,
    sanitizeStaff,
    parsePagination,
    parseBoolean,
    buildPaginationMeta,
};
