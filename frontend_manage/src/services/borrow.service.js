import api from "./api.service";

const borrowService = {
    async listAll(params = {}) {
        const { data } = await api.get("/borrows", { params });
        return data;
    },

    async getById(id) {
        const { data } = await api.get(`/borrows/${id}`);
        return data;
    },

    async approve(id) {
        const { data } = await api.patch(`/borrows/${id}/approve`);
        return data;
    },

    async reject(id, LyDoTuChoi) {
        const { data } = await api.patch(`/borrows/${id}/reject`, { LyDoTuChoi });
        return data;
    },

    async handover(id) {
        const { data } = await api.patch(`/borrows/${id}/handover`);
        return data;
    },

    async returnBook(id, payload) {
        const { data } = await api.patch(`/borrows/${id}/return`, payload);
        return data;
    },

    async payFine(id) {
        const { data } = await api.patch(`/borrows/${id}/pay-fine`);
        return data;
    },

    async cancel(id) {
        const { data } = await api.patch(`/borrows/${id}/cancel`);
        return data;
    },
};

export default borrowService;
