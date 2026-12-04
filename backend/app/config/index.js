const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

module.exports = {
    app: {
        port: Number(process.env.PORT) || 3000,
    },
    db: {
        uri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/quanlymuonsach",
    },
    jwt: {
        secret: process.env.JWT_SECRET || "ct449_library_secret_key",
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
    uploads: {
        rootDir: path.resolve(__dirname, "../../uploads"),
        coversDir: path.resolve(__dirname, "../../uploads/covers"),
        avatarsDir: path.resolve(__dirname, "../../uploads/avatars"),
    },
};
