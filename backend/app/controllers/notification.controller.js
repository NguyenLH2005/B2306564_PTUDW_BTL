const notificationService = require("../services/notification.service");

async function list(req, res) {
    const result = await notificationService.getNotifications(req.user, req.query);
    res.json({
        success: true,
        data: result.items,
        unreadCount: result.unreadCount,
        pagination: result.pagination,
    });
}

async function markAsRead(req, res) {
    const data = await notificationService.markAsRead(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã đánh dấu đã đọc.",
        data,
    });
}

async function markAllAsRead(req, res) {
    const data = await notificationService.markAllAsRead(req.user);
    res.json({
        success: true,
        message: "Đã đánh dấu tất cả thông báo là đã đọc.",
        data,
    });
}

module.exports = {
    list,
    markAsRead,
    markAllAsRead,
};
