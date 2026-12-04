import api from "./api.service";

const notificationService = {
    async getNotifications(params = {}) {
        const { data } = await api.get("/notifications", { params });
        return data;
    },

    async markAsRead(id) {
        const { data } = await api.patch(`/notifications/${encodeURIComponent(id)}/read`);
        return data;
    },

    async markAllAsRead() {
        const { data } = await api.patch("/notifications/read-all");
        return data;
    },
};

export default notificationService;
