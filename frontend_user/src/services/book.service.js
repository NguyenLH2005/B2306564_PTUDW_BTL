import api from "./api.service";

const bookService = {
    async getBooks(params = {}) {
        const { data } = await api.get("/books", { params });
        return data;
    },

    async getBookById(idOrCode) {
        const { data } = await api.get(`/books/${encodeURIComponent(idOrCode)}`);
        return data;
    },

    async getPublishers(params = { all: true }) {
        const { data } = await api.get("/publishers", { params });
        return data;
    },

    async getCategories(params = { all: true }) {
        const { data } = await api.get("/categories", { params });
        return data;
    },

    async getShelves(params = { all: true }) {
        const { data } = await api.get("/shelves", { params });
        return data;
    },
};

export default bookService;
