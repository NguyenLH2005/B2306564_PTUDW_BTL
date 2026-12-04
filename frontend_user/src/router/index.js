import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";

import HomeView from "@/views/HomeView.vue";
import BookDetailView from "@/views/BookDetailView.vue";
import BorrowHistoryView from "@/views/BorrowHistoryView.vue";
import RulesView from "@/views/RulesView.vue";
import ProfileView from "@/views/ProfileView.vue";
import LoginView from "@/views/LoginView.vue";
import RegisterView from "@/views/RegisterView.vue";

const routes = [
    {
        path: "/",
        name: "home",
        component: HomeView,
        meta: { title: "Trang chủ — Thư viện Tri Thức" },
    },
    {
        path: "/books/:id",
        name: "book-detail",
        component: BookDetailView,
        meta: { title: "Chi tiết sách — Thư viện Tri Thức" },
    },
    {
        path: "/rules",
        name: "rules",
        component: RulesView,
        meta: { title: "Quy định mượn sách — Thư viện Tri Thức" },
    },
    {
        path: "/history",
        name: "history",
        component: BorrowHistoryView,
        meta: {
            requiresAuth: true,
            title: "Lịch sử mượn sách — Thư viện Tri Thức",
        },
    },
    {
        path: "/profile",
        name: "profile",
        component: ProfileView,
        meta: {
            requiresAuth: true,
            title: "Hồ sơ cá nhân — Thư viện Tri Thức",
        },
    },
    {
        path: "/login",
        name: "login",
        component: LoginView,
        meta: {
            guestOnly: true,
            title: "Đăng nhập độc giả — Thư viện Tri Thức",
        },
    },
    {
        path: "/register",
        name: "register",
        component: RegisterView,
        meta: {
            guestOnly: true,
            title: "Đăng ký thẻ độc giả — Thư viện Tri Thức",
        },
    },
    {
        path: "/:pathMatch(.*)*",
        redirect: { name: "home" },
    },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) return savedPosition;
        return { top: 0, behavior: "smooth" };
    },
});

router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    if (authStore.state.token && !authStore.state.initialized) {
        await authStore.initAuth();
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated.value) {
        return {
            name: "login",
            query: { redirect: to.fullPath },
        };
    }

    if (to.meta.guestOnly && authStore.isAuthenticated.value) {
        return { name: "home" };
    }

    return true;
});

router.afterEach((to) => {
    if (to.meta?.title) {
        document.title = to.meta.title;
    }
});

export default router;
