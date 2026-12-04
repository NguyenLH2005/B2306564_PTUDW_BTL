const jwt = require("jsonwebtoken");
const config = require("../config");
const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const { sanitizeReader, sanitizeStaff } = require("../utils/sanitize.util");

function extractBearerToken(req) {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader || typeof authHeader !== "string") {
        return null;
    }
    const [scheme, token] = authHeader.split(" ");
    if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
        return null;
    }
    return token.trim();
}

async function resolveAuthenticatedUser(decoded) {
    if (!decoded || !decoded.id || !decoded.userType) {
        throw new ApiError(401, "Token xác thực không hợp lệ.");
    }

    if (!MongoDB.isValidObjectId(decoded.id)) {
        throw new ApiError(401, "Token xác thực không hợp lệ.");
    }

    const objectId = MongoDB.toObjectId(decoded.id);

    if (decoded.userType === "docgia") {
        const reader = await MongoDB.collection("docgia").findOne({ _id: objectId });
        if (!reader || reader.DaXoa === true) {
            throw new ApiError(401, "Tài khoản độc giả không tồn tại hoặc đã bị xóa.");
        }
        if (reader.TrangThaiThe === "Khoa") {
            throw new ApiError(403, "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ thủ thư.");
        }
        return {
            id: reader._id.toString(),
            code: reader.MaDocGia,
            role: "USER",
            userType: "docgia",
            doc: sanitizeReader(reader),
        };
    }

    if (decoded.userType === "nhanvien") {
        const staff = await MongoDB.collection("nhanvien").findOne({ _id: objectId });
        if (!staff || staff.DaXoa === true) {
            throw new ApiError(401, "Tài khoản nhân viên không tồn tại hoặc đã bị xóa.");
        }
        if (staff.TrangThaiThe === "Khoa") {
            throw new ApiError(403, "Tài khoản nhân viên đã bị khóa.");
        }
        return {
            id: staff._id.toString(),
            code: staff.MSNV,
            role: staff.VaiTro,
            userType: "nhanvien",
            doc: sanitizeStaff(staff),
        };
    }

    throw new ApiError(401, "Loại tài khoản không hợp lệ.");
}

async function verifyToken(req, res, next) {
    try {
        const token = extractBearerToken(req);
        if (!token) {
            throw new ApiError(401, "Vui lòng đăng nhập để tiếp tục.");
        }

        const decoded = jwt.verify(token, config.jwt.secret);
        req.user = await resolveAuthenticatedUser(decoded);
        next();
    } catch (error) {
        if (error instanceof ApiError) {
            return next(error);
        }
        if (error.name === "TokenExpiredError") {
            return next(new ApiError(401, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."));
        }
        if (error.name === "JsonWebTokenError") {
            return next(new ApiError(401, "Token xác thực không hợp lệ."));
        }
        next(error);
    }
}

async function optionalAuth(req, res, next) {
    try {
        const token = extractBearerToken(req);
        if (!token) {
            req.user = null;
            return next();
        }
        const decoded = jwt.verify(token, config.jwt.secret);
        req.user = await resolveAuthenticatedUser(decoded);
        next();
    } catch {
        req.user = null;
        next();
    }
}

function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, "Vui lòng đăng nhập để tiếp tục."));
        }
        if (!allowedRoles.includes(req.user.role)) {
            return next(new ApiError(403, "Bạn không có quyền thực hiện thao tác này."));
        }
        next();
    };
}

module.exports = {
    verifyToken,
    optionalAuth,
    authorize,
};
