import api from "./api.service";

const shelfService = {
    async list(params = {}) {
        const { data } = await api.get("/shelves", { params });
        return data;
    },

    async getById(idOrCode) {
        const { data } = await api.get(`/shelves/${idOrCode}`);
        return data;
    },

    async create(payload) {
        const { data } = await api.post("/shelves", payload);
        return data;
    },

    async update(idOrCode, payload) {
        const { data } = await api.put(`/shelves/${idOrCode}`, payload);
        return data;
    },

    async remove(idOrCode) {
        const { data } = await api.delete(`/shelves/${idOrCode}`);
        return data;
    },
};

export default shelfService;
