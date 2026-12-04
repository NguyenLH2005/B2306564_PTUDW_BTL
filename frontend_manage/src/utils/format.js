import bookPlaceholder from "@/assets/book-placeholder.svg";
import avatarPlaceholder from "@/assets/avatar-placeholder.svg";

export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
export const BACKEND_ORIGIN =
    import.meta.env.VITE_BACKEND_ORIGIN || "http://localhost:3000";

export const DEFAULT_BOOK_COVER = bookPlaceholder;
export const DEFAULT_AVATAR = avatarPlaceholder;

export function resolveAssetUrl(path) {
    if (!path || typeof path !== "string") return "";
    const trimmed = path.trim();
    if (!trimmed) return "";
    if (
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("data:") ||
        trimmed.startsWith("blob:")
    ) {
        return trimmed;
    }
    const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${BACKEND_ORIGIN}${normalized}`;
}

export function onBookImgError(event) {
    if (event?.target && event.target.src !== DEFAULT_BOOK_COVER) {
        event.target.src = DEFAULT_BOOK_COVER;
    }
}

export function onAvatarImgError(event) {
    if (event?.target && event.target.src !== DEFAULT_AVATAR) {
        event.target.src = DEFAULT_AVATAR;
    }
}

export function formatCurrency(value) {
    return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

export function formatDate(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
}

export function formatDateTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const mins = String(d.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${mins}`;
}

export function formatDateInput(value) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function startOfLocalDay(date) {
    const d = new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function calculateOverdueDays(hanTra, referenceDate = new Date()) {
    if (!hanTra) return 0;
    const diffMs = startOfLocalDay(referenceDate).getTime() - startOfLocalDay(hanTra).getTime();
    const diffDays = Math.round(diffMs / 86400000);
    return diffDays > 0 ? diffDays : 0;
}

export const BORROW_STATUS_META = {
    ChoDuyet: {
        label: "Chờ duyệt",
        badgeClass: "badge-status-pending",
        icon: "fa-regular fa-clock",
        accent: "#d97706",
        softBg: "#fef3c7",
    },
    DaDuyet: {
        label: "Đã duyệt",
        badgeClass: "badge-status-approved",
        icon: "fa-solid fa-check-double",
        accent: "#1d4ed8",
        softBg: "#dbeafe",
    },
    DangMuon: {
        label: "Đang mượn",
        badgeClass: "badge-status-borrowing",
        icon: "fa-solid fa-book-open-reader",
        accent: "#0369a1",
        softBg: "#e0f2fe",
    },
    DaTra: {
        label: "Đã trả",
        badgeClass: "badge-status-returned",
        icon: "fa-solid fa-circle-check",
        accent: "#15803d",
        softBg: "#dcfce7",
    },
    TuChoi: {
        label: "Từ chối",
        badgeClass: "badge-status-rejected",
        icon: "fa-solid fa-circle-xmark",
        accent: "#b91c1c",
        softBg: "#fee2e2",
    },
    DaHuy: {
        label: "Đã hủy",
        badgeClass: "badge-status-cancelled",
        icon: "fa-solid fa-ban",
        accent: "#475569",
        softBg: "#f1f5f9",
    },
    QuaHanNhan: {
        label: "Quá hạn nhận",
        badgeClass: "badge-status-expired",
        icon: "fa-solid fa-hourglass-end",
        accent: "#c2410c",
        softBg: "#ffedd5",
    },
};

export const CARD_STATUS_META = {
    HoatDong: {
        label: "Hoạt động",
        badgeClass: "bg-success-subtle text-success border border-success-subtle",
        icon: "fa-solid fa-circle-check",
    },
    Khoa: {
        label: "Đã khóa",
        badgeClass: "bg-danger-subtle text-danger border border-danger-subtle",
        icon: "fa-solid fa-lock",
    },
    DanhSachDen: {
        label: "Danh sách đen",
        badgeClass: "bg-dark text-white",
        icon: "fa-solid fa-triangle-exclamation",
    },
};

export const FINE_STATUS_META = {
    KhongPhat: {
        label: "Không phạt",
        badgeClass: "bg-light text-muted border",
    },
    ChuaThanhToan: {
        label: "Chưa thu phạt",
        badgeClass: "bg-danger-subtle text-danger border border-danger-subtle",
    },
    DaThanhToan: {
        label: "Đã thu phạt",
        badgeClass: "bg-success-subtle text-success border border-success-subtle",
    },
};

export const STAFF_ROLE_META = {
    ADMIN: {
        label: "Quản trị viên",
        badgeClass: "bg-primary-subtle text-primary border border-primary-subtle",
        icon: "fa-solid fa-shield-halved",
    },
    STAFF: {
        label: "Thủ thư",
        badgeClass: "bg-info-subtle text-info-emphasis border border-info-subtle",
        icon: "fa-solid fa-user-tie",
    },
};

export const GENDER_LABELS = {
    Nam: "Nam",
    Nu: "Nữ",
    Khac: "Khác",
};

export const RETURN_CONDITION_LABELS = {
    BinhThuong: "Bình thường",
    Rach: "Rách / Hư hỏng",
    Mat: "Mất sách",
};

export const TEAR_LEVEL_LABELS = {
    Nhe: "Nhẹ (25% giá sách)",
    Nang: "Nặng (50% giá sách)",
};

export function extractErrorMessage(error, fallback = "Đã xảy ra lỗi. Vui lòng thử lại.") {
    return error?.response?.data?.message || error?.message || fallback;
}
