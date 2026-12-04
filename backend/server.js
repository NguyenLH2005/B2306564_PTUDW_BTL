const app = require("./app");
const config = require("./app/config");
const MongoDB = require("./app/utils/mongodb.util");
const borrowService = require("./app/services/borrow.service");

async function startServer() {
    try {
        await MongoDB.connect(config.db.uri);
        await MongoDB.ensureIndexes();
        console.log("Đã kết nối MongoDB thành công:", config.db.uri);

        await borrowService.syncExpiredApprovedBorrows();

        const expiryInterval = setInterval(() => {
            borrowService.syncExpiredApprovedBorrows().catch((err) => {
                console.error("[Sync Expired Borrows Error]", err.message);
            });
        }, 15 * 60 * 1000);
        expiryInterval.unref();

        const server = app.listen(config.app.port, () => {
            console.log(`Server đang chạy tại http://localhost:${config.app.port}`);
        });

        const shutdown = async () => {
            console.log("Đang tắt server...");
            clearInterval(expiryInterval);
            server.close(async () => {
                await MongoDB.close();
                process.exit(0);
            });
        };

        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
    } catch (error) {
        console.error("Không thể khởi động server:", error);
        process.exit(1);
    }
}

startServer();
