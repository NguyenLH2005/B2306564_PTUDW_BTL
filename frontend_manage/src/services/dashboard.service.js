import api from "./api.service";

const dashboardService = {
    async getSummary() {
        const { data } = await api.get("/dashboard/summary");
        return data;
    },
};

export default dashboardService;
