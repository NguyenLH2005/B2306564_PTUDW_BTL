import api from "./api.service";

const bookService = {
    async list(params = {}) {
        const { data } = await api.get("/books", { params });
        return data;
    },

    async getById(idOrCode) {
        const { data } = await api.get(`/books/${idOrCode}`);
        return data;
    },

    async create(payload) {
        const { data } = await api.post("/books", payload);
        return data;
    },

    async update(idOrCode, payload) {
        const { data } = await api.put(`/books/${idOrCode}`, payload);
        return data;
    },

    async softDelete(idOrCode) {
        const { data } = await api.delete(`/books/${idOrCode}`);
        return data;
    },

    async restore(idOrCode) {
        const { data } = await api.patch(`/books/${idOrCode}/restore`);
        return data;
    },
};

export default bookService;
