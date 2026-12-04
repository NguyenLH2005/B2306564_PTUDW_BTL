const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const config = require("../config");
const ApiError = require("../utils/api-error");

function ensureUploadDirs() {
    fs.mkdirSync(config.uploads.coversDir, { recursive: true });
    fs.mkdirSync(config.uploads.avatarsDir, { recursive: true });
}

ensureUploadDirs();

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

function createImageFilter() {
    return (req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
            return cb(null, true);
        }
        return cb(
            new ApiError(400, "Chỉ chấp nhận tệp hình ảnh định dạng JPG, JPEG, PNG, WEBP hoặc GIF.")
        );
    };
}

function createStorage(targetDir, prefix) {
    return multer.diskStorage({
        destination(req, file, cb) {
            ensureUploadDirs();
            cb(null, targetDir);
        },
        filename(req, file, cb) {
            const ext = path.extname(file.originalname || ".jpg").toLowerCase();
            const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
            cb(null, `${prefix}-${uniqueSuffix}${ext}`);
        },
    });
}

function makeSingleImageUpload(targetDir, prefix, fieldNames) {
    const upload = multer({
        storage: createStorage(targetDir, prefix),
        fileFilter: createImageFilter(),
        limits: {
            fileSize: 5 * 1024 * 1024,
        },
    }).fields(fieldNames.map((name) => ({ name, maxCount: 1 })));

    return (req, res, next) => {
        upload(req, res, (err) => {
            if (err) {
                return next(err);
            }
            if (req.files && !req.file) {
                for (const name of fieldNames) {
                    if (Array.isArray(req.files[name]) && req.files[name][0]) {
                        req.file = req.files[name][0];
                        break;
                    }
                }
            }
            next();
        });
    };
}

const uploadCover = makeSingleImageUpload(config.uploads.coversDir, "cover", [
    "HinhAnh",
    "cover",
    "image",
]);

const uploadAvatar = makeSingleImageUpload(config.uploads.avatarsDir, "avatar", [
    "AnhDaiDien",
    "avatar",
    "image",
]);

function deleteUploadedFile(publicUrlPath) {
    if (!publicUrlPath || typeof publicUrlPath !== "string") return;
    if (!publicUrlPath.startsWith("/uploads/")) return;

    const relativePath = publicUrlPath.replace(/^\/uploads\//, "");
    const resolvedPath = path.resolve(config.uploads.rootDir, relativePath);
    const normalizedRoot = path.resolve(config.uploads.rootDir) + path.sep;

    if (!resolvedPath.startsWith(normalizedRoot)) {
        return;
    }

    fs.promises.unlink(resolvedPath).catch(() => {});
}

module.exports = {
    ensureUploadDirs,
    uploadCover,
    uploadAvatar,
    deleteUploadedFile,
};
