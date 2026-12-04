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

export function formatRelativeTime(value) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    return formatDateTime(value);
}

export const BORROW_STATUS_META = {
    ChoDuyet: {
        label: "Chờ duyệt",
        badgeClass: "badge-status-pending",
        icon: "fa-regular fa-clock",
        description: "Phiếu đang chờ thủ thư xét duyệt.",
    },
    DaDuyet: {
        label: "Đã duyệt",
        badgeClass: "badge-status-approved",
        icon: "fa-solid fa-check-double",
        description: "Sách đã được giữ cho bạn, vui lòng đến nhận đúng hạn.",
    },
    DangMuon: {
        label: "Đang mượn",
        badgeClass: "badge-status-borrowing",
        icon: "fa-solid fa-book-open-reader",
        description: "Bạn đang giữ sách, lưu ý hạn trả sách.",
    },
    DaTra: {
        label: "Đã trả",
        badgeClass: "badge-status-returned",
        icon: "fa-solid fa-circle-check",
        description: "Sách đã được bàn giao lại cho thư viện.",
    },
    TuChoi: {
        label: "Từ chối",
        badgeClass: "badge-status-rejected",
        icon: "fa-solid fa-circle-xmark",
        description: "Phiếu đăng ký không được duyệt.",
    },
    DaHuy: {
        label: "Đã hủy",
        badgeClass: "badge-status-cancelled",
        icon: "fa-solid fa-ban",
        description: "Phiếu đã được hủy.",
    },
    QuaHanNhan: {
        label: "Quá hạn nhận",
        badgeClass: "badge-status-expired",
        icon: "fa-solid fa-hourglass-end",
        description: "Đã quá thời hạn 2 ngày đến quầy nhận sách.",
    },
};

export const CARD_STATUS_META = {
    HoatDong: {
        label: "Đang hoạt động",
        badgeClass: "bg-success-subtle text-success border border-success-subtle",
        icon: "fa-solid fa-circle-check",
    },
    Khoa: {
        label: "Đã bị khóa",
        badgeClass: "bg-danger-subtle text-danger border border-danger-subtle",
        icon: "fa-solid fa-lock",
    },
    DanhSachDen: {
        label: "Danh sách đen",
        badgeClass: "bg-dark text-white",
        icon: "fa-solid fa-triangle-exclamation",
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
