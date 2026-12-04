import api from "./api.service";

const categoryService = {
    async list(params = {}) {
        const { data } = await api.get("/categories", { params });
        return data;
    },

    async getById(idOrCode) {
        const { data } = await api.get(`/categories/${idOrCode}`);
        return data;
    },

    async create(payload) {
        const { data } = await api.post("/categories", payload);
        return data;
    },

    async update(idOrCode, payload) {
        const { data } = await api.put(`/categories/${idOrCode}`, payload);
        return data;
    },

    async remove(idOrCode) {
        const { data } = await api.delete(`/categories/${idOrCode}`);
        return data;
    },
};

export default categoryService;
