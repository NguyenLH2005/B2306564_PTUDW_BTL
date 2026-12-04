import api from "./api.service";

const userService = {
    // Readers
    async listReaders(params = {}) {
        const { data } = await api.get("/users/readers", { params });
        return data;
    },

    async getReaderDetail(idOrCode) {
        const { data } = await api.get(`/users/readers/${idOrCode}`);
        return data;
    },

    async updateReader(idOrCode, payload) {
        const { data } = await api.put(`/users/readers/${idOrCode}`, payload);
        return data;
    },

    async lockReader(idOrCode, payload = {}) {
        const { data } = await api.patch(`/users/readers/${idOrCode}/lock`, payload);
        return data;
    },

    async unlockReader(idOrCode) {
        const { data } = await api.patch(`/users/readers/${idOrCode}/unlock`);
        return data;
    },

    async unblacklistReader(idOrCode) {
        const { data } = await api.patch(`/users/readers/${idOrCode}/unblacklist`);
        return data;
    },

    async softDeleteReader(idOrCode) {
        const { data } = await api.delete(`/users/readers/${idOrCode}`);
        return data;
    },

    async restoreReader(idOrCode) {
        const { data } = await api.patch(`/users/readers/${idOrCode}/restore`);
        return data;
    },

    // Staffs (ADMIN only)
    async listStaffs(params = {}) {
        const { data } = await api.get("/users/staffs", { params });
        return data;
    },

    async getStaffDetail(idOrCode) {
        const { data } = await api.get(`/users/staffs/${idOrCode}`);
        return data;
    },

    async createStaff(payload) {
        const { data } = await api.post("/users/staffs", payload);
        return data;
    },

    async updateStaff(idOrCode, payload) {
        const { data } = await api.put(`/users/staffs/${idOrCode}`, payload);
        return data;
    },

    async changeStaffRole(idOrCode, payload) {
        const { data } = await api.patch(`/users/staffs/${idOrCode}/role`, payload);
        return data;
    },

    async lockStaff(idOrCode) {
        const { data } = await api.patch(`/users/staffs/${idOrCode}/lock`);
        return data;
    },

    async unlockStaff(idOrCode) {
        const { data } = await api.patch(`/users/staffs/${idOrCode}/unlock`);
        return data;
    },

    async softDeleteStaff(idOrCode) {
        const { data } = await api.delete(`/users/staffs/${idOrCode}`);
        return data;
    },

    async restoreStaff(idOrCode) {
        const { data } = await api.patch(`/users/staffs/${idOrCode}/restore`);
        return data;
    },
};

export default userService;
