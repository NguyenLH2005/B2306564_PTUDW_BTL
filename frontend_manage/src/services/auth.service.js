import api from "./api.service";

const authService = {
    async loginStaff(payload) {
        const { data } = await api.post("/auth/login/staff", payload);
        return data;
    },

    async getMe() {
        const { data } = await api.get("/auth/me");
        return data;
    },

    async updateProfile(payload) {
        const { data } = await api.put("/auth/profile", payload);
        return data;
    },

    async changePassword(payload) {
        const { data } = await api.put("/auth/change-password", payload);
        return data;
    },
};

export default authService;
