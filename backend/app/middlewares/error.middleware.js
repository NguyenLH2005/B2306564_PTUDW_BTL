const fs = require("fs");
const ApiError = require("../utils/api-error");

function cleanupUploadedFile(req) {
    if (req?.file?.path) {
        fs.promises.unlink(req.file.path).catch(() => {});
    }
    if (req?.files && typeof req.files === "object") {
        for (const list of Object.values(req.files)) {
            if (Array.isArray(list)) {
                for (const file of list) {
                    if (file?.path) {
                        fs.promises.unlink(file.path).catch(() => {});
                    }
                }
            }
        }
    }
}

function mapDuplicateKeyMessage(err) {
    const keyPattern = err.keyPattern || {};
    const key = Object.keys(keyPattern)[0] || "";
    const msgMap = {
        DienThoai: "Số điện thoại đã được đăng ký.",
        SoDienThoai: "Số điện thoại đã được sử dụng.",
        Email: "Email đã được đăng ký.",
        TenNXB: "Tên nhà xuất bản đã tồn tại.",
        TenTheLoai: "Tên thể loại đã tồn tại.",
        MaDocGia: "Mã độc giả đã tồn tại.",
        MSNV: "Mã nhân viên đã tồn tại.",
        MaNXB: "Mã nhà xuất bản đã tồn tại.",
        MaTheLoai: "Mã thể loại đã tồn tại.",
        MaKe: "Mã kệ sách đã tồn tại.",
        MaSach: "Mã sách đã tồn tại.",
    };
    return msgMap[key] || "Dữ liệu bị trùng lặp với bản ghi đã tồn tại.";
}

function notFoundHandler(req, res, next) {
    next(new ApiError(404, `Không tìm thấy API: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
    cleanupUploadedFile(req);

    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(err.errors ? { errors: err.errors } : {}),
        });
    }

    if (err?.name === "MulterError") {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Kích thước tệp ảnh vượt quá giới hạn tối đa (5MB)."
                : err.code === "LIMIT_UNEXPECTED_FILE"
                ? "Trường tải tệp lên không hợp lệ."
                : err.message || "Lỗi tải tệp lên.";
        return res.status(400).json({
            success: false,
            message,
        });
    }

    if (err?.code === 11000) {
        return res.status(409).json({
            success: false,
            message: mapDuplicateKeyMessage(err),
        });
    }

    if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
        return res.status(401).json({
            success: false,
            message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
        });
    }

    if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
        return res.status(400).json({
            success: false,
            message: "Dữ liệu JSON gửi lên không hợp lệ.",
        });
    }

    console.error("[Server Error]", err);
    return res.status(err?.statusCode || 500).json({
        success: false,
        message: err?.message || "Đã xảy ra lỗi hệ thống nội bộ.",
    });
}

module.exports = {
    notFoundHandler,
    errorHandler,
};
