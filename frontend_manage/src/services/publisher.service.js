import api from "./api.service";

const publisherService = {
    async list(params = {}) {
        const { data } = await api.get("/publishers", { params });
        return data;
    },

    async getById(idOrCode) {
        const { data } = await api.get(`/publishers/${idOrCode}`);
        return data;
    },

    async create(payload) {
        const { data } = await api.post("/publishers", payload);
        return data;
    },

    async update(idOrCode, payload) {
        const { data } = await api.put(`/publishers/${idOrCode}`, payload);
        return data;
    },

    async remove(idOrCode) {
        const { data } = await api.delete(`/publishers/${idOrCode}`);
        return data;
    },
};

export default publisherService;
