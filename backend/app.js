const express = require("express");
const cors = require("cors");
const config = require("./app/config");
const apiRoutes = require("./app/routes");
const { ensureUploadDirs } = require("./app/middlewares/upload.middleware");
const { notFoundHandler, errorHandler } = require("./app/middlewares/error.middleware");

ensureUploadDirs();

const app = express();

app.use(
    cors({
        origin: true,
        credentials: true,
    })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/uploads", express.static(config.uploads.rootDir));

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Chào mừng đến với Hệ thống API Quản lý Mượn Sách Thư viện (CT449)",
    });
});

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
