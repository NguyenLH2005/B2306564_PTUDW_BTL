import api from "./api.service";

const borrowService = {
    async createBorrow(MaSach) {
        const { data } = await api.post("/borrows", { MaSach });
        return data;
    },

    async getMyBorrows(params = {}) {
        const { data } = await api.get("/borrows/my", { params });
        return data;
    },

    async getBorrowById(id) {
        const { data } = await api.get(`/borrows/${encodeURIComponent(id)}`);
        return data;
    },

    async cancelBorrow(id) {
        const { data } = await api.patch(`/borrows/${encodeURIComponent(id)}/cancel`);
        return data;
    },

    async extendBorrow(id) {
        const { data } = await api.patch(`/borrows/${encodeURIComponent(id)}/extend`);
        return data;
    },
};

export default borrowService;
