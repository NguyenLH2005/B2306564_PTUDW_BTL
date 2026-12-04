import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useToast } from "@/utils/toast";

const LoginView = () => import("@/views/LoginView.vue");
const DashboardView = () => import("@/views/DashboardView.vue");
const BooksView = () => import("@/views/BooksView.vue");
const BookFormView = () => import("@/views/BookFormView.vue");
const PublishersView = () => import("@/views/PublishersView.vue");
const CategoriesView = () => import("@/views/CategoriesView.vue");
const ShelvesView = () => import("@/views/ShelvesView.vue");
const BorrowsView = () => import("@/views/BorrowsView.vue");
const ReadersView = () => import("@/views/ReadersView.vue");
const ReaderDetailView = () => import("@/views/ReaderDetailView.vue");
const StaffsView = () => import("@/views/StaffsView.vue");

const routes = [
    {
        path: "/login",
        name: "login",
        component: LoginView,
        meta: { public: true, title: "Đăng nhập Quản trị" },
    },
    {
        path: "/",
        name: "dashboard",
        component: DashboardView,
        meta: { requiresAuth: true, title: "Tổng quan hệ thống", subtitle: "Theo dõi hoạt động thư viện và thống kê mượn trả" },
    },
    {
        path: "/books",
        name: "books",
        component: BooksView,
        meta: { requiresAuth: true, title: "Quản lý Sách", subtitle: "Danh mục đầu sách, tồn kho và vị trí lưu trữ" },
    },
    {
        path: "/books/new",
        name: "book-create",
        component: BookFormView,
        meta: { requiresAuth: true, title: "Thêm đầu sách mới", subtitle: "Nhập thông tin chi tiết, vị trí kệ và ảnh bìa" },
    },
    {
        path: "/books/:id/edit",
        name: "book-edit",
        component: BookFormView,
        meta: { requiresAuth: true, title: "Chỉnh sửa thông tin sách", subtitle: "Cập nhật thông tin đầu sách và số lượng tồn kho" },
    },
    {
        path: "/publishers",
        name: "publishers",
        component: PublishersView,
        meta: { requiresAuth: true, title: "Nhà xuất bản", subtitle: "Quản lý danh sách nhà xuất bản liên kết với đầu sách" },
    },
    {
        path: "/categories",
        name: "categories",
        component: CategoriesView,
        meta: { requiresAuth: true, title: "Thể loại sách", subtitle: "Phân loại chủ đề và quản lý danh mục thể loại" },
    },
    {
        path: "/shelves",
        name: "shelves",
        component: ShelvesView,
        meta: { requiresAuth: true, title: "Kệ sách", subtitle: "Quản lý khu vực, tên kệ và số ngăn chứa sách" },
    },
    {
        path: "/borrows",
        name: "borrows",
        component: BorrowsView,
        meta: { requiresAuth: true, title: "Quản lý Mượn – Trả", subtitle: "Duyệt phiếu, giao sách, nhận trả và thu tiền phạt" },
    },
    {
        path: "/readers",
        name: "readers",
        component: ReadersView,
        meta: { requiresAuth: true, title: "Quản lý Độc giả", subtitle: "Tra cứu thẻ độc giả, khóa/mở khóa và xử lý vi phạm" },
    },
    {
        path: "/readers/:id",
        name: "reader-detail",
        component: ReaderDetailView,
        meta: { requiresAuth: true, title: "Chi tiết Độc giả", subtitle: "Hồ sơ thẻ thư viện và lịch sử mượn trả" },
    },
    {
        path: "/staffs",
        name: "staffs",
        component: StaffsView,
        meta: {
            requiresAuth: true,
            requiresAdmin: true,
            title: "Quản lý Nhân viên",
            subtitle: "Phân quyền Thủ thư / Quản trị viên và trạng thái tài khoản",
        },
    },
    {
        path: "/:pathMatch(.*)*",
        redirect: "/",
    },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior() {
        return { top: 0 };
    },
});

router.beforeEach(async (to) => {
    const authStore = useAuthStore();
    await authStore.initAuth();

    const isLoggedIn = authStore.isAuthenticated.value;

    if (!to.meta.public && !isLoggedIn) {
        return {
            name: "login",
            query: to.fullPath && to.fullPath !== "/" ? { redirect: to.fullPath } : {},
        };
    }

    if (to.name === "login" && isLoggedIn) {
        return { name: "dashboard" };
    }

    if (to.meta.requiresAdmin && !authStore.isAdmin.value) {
        const toast = useToast();
        toast.warning("Chỉ Quản trị viên (ADMIN) mới có quyền truy cập mục Nhân viên.");
        return { name: "dashboard" };
    }

    return true;
});

router.afterEach((to) => {
    const pageTitle = to.meta?.title ? `${to.meta.title} | Cổng Quản trị Thư viện` : "Cổng Quản trị Thư viện";
    document.title = pageTitle;
});

export default router;
