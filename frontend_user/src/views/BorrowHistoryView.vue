<template>
  <div class="container py-4">
    <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
      <div>
        <h3 class="fw-bold text-dark mb-1">
          <i class="fa-solid fa-clock-rotate-left text-library me-2"></i>Lịch sử mượn sách
        </h3>
        <p class="text-muted small mb-0">
          Theo dõi trạng thái giữ chỗ, thời hạn nhận/trả sách, gia hạn và các khoản phí phạt.
        </p>
      </div>
      <router-link to="/" class="btn btn-library rounded-pill px-4 align-self-start align-self-md-auto">
        <i class="fa-solid fa-plus me-1.5"></i>Đăng ký mượn thêm sách
      </router-link>
    </div>

    <!-- Card Status Alert -->
    <div
      v-if="authStore.cardStatus.value !== 'HoatDong'"
      class="alert alert-danger d-flex align-items-center gap-2 mb-4 rounded-4"
    >
      <i class="fa-solid fa-triangle-exclamation fs-5"></i>
      <div>
        <strong>Trạng thái thẻ: {{ authStore.cardStatus.value === 'DanhSachDen' ? 'Danh sách đen' : 'Đã khóa' }}</strong> —
        Tài khoản hiện tạm ngưng quyền đăng ký mượn hoặc gia hạn sách. Vui lòng liên hệ thủ thư.
      </div>
    </div>

    <!-- Quick Stat Cards -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 h-100">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="small text-muted fw-medium">Đang giữ chỗ</span>
            <span class="stat-icon bg-primary-subtle text-primary">
              <i class="fa-solid fa-bookmark"></i>
            </span>
          </div>
          <div class="fs-4 fw-bold text-library tabular-nums">{{ activeSlotCount }} / 5</div>
          <div class="progress mt-2" style="height: 6px">
            <div
              class="progress-bar"
              :class="activeSlotCount >= 5 ? 'bg-danger' : 'bg-primary'"
              :style="{ width: `${Math.min(100, (activeSlotCount / 5) * 100)}%` }"
            ></div>
          </div>
          <small class="text-muted d-block mt-1">Chờ duyệt, Đã duyệt, Đang mượn</small>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 h-100">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="small text-muted fw-medium">Còn được mượn</span>
            <span class="stat-icon bg-success-subtle text-success">
              <i class="fa-solid fa-book-open"></i>
            </span>
          </div>
          <div class="fs-4 fw-bold text-success tabular-nums">{{ remainingQuota }} cuốn</div>
          <small class="text-muted d-block mt-2">
            <template v-if="overdueCount > 0 || unpaidFineTotal > 0">
              Cần xử lý quá hạn / phạt trước khi mượn mới
            </template>
            <template v-else>
              Hạn mức tối đa 5 cuốn / độc giả
            </template>
          </small>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 h-100">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="small text-muted fw-medium">Sách quá hạn</span>
            <span class="stat-icon" :class="overdueCount > 0 ? 'bg-danger-subtle text-danger' : 'bg-light text-secondary'">
              <i class="fa-solid fa-calendar-xmark"></i>
            </span>
          </div>
          <div class="fs-4 fw-bold tabular-nums" :class="overdueCount > 0 ? 'text-danger' : 'text-dark'">
            {{ overdueCount }} phiếu
          </div>
          <small class="text-muted d-block mt-2">Phí trễ hạn: 2.000 đ/ngày</small>
        </div>
      </div>

      <div class="col-6 col-lg-3">
        <div class="lib-card p-3 h-100">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="small text-muted fw-medium">Tiền phạt chưa trả</span>
            <span class="stat-icon" :class="unpaidFineTotal > 0 ? 'bg-warning-subtle text-warning' : 'bg-light text-secondary'">
              <i class="fa-solid fa-coins"></i>
            </span>
          </div>
          <div class="fs-4 fw-bold tabular-nums" :class="unpaidFineTotal > 0 ? 'text-danger' : 'text-dark'">
            {{ formatCurrency(unpaidFineTotal) }}
          </div>
          <small class="text-muted d-block mt-2">
            <template v-if="estimatedOverdueFee > 0">
              + {{ formatCurrency(estimatedOverdueFee) }} tạm tính đang mượn
            </template>
            <template v-else>Thanh toán tiền mặt tại quầy</template>
          </small>
        </div>
      </div>
    </div>

    <!-- Status Tabs -->
    <div class="lib-card p-2 mb-4">
      <div class="d-flex flex-wrap gap-1.5">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="btn btn-sm rounded-pill px-3 py-2 fw-medium d-flex align-items-center gap-2"
          :class="activeTab === tab.value ? 'btn-library' : 'btn-light text-secondary'"
          @click="activeTab = tab.value"
        >
          <span>{{ tab.label }}</span>
          <span
            class="badge rounded-pill tabular-nums"
            :class="activeTab === tab.value ? 'bg-white text-library' : 'bg-secondary-subtle text-dark'"
          >
            {{ tabCount(tab.value) }}
          </span>
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="lib-card p-5 text-center">
      <div class="spinner-border text-primary mb-2"></div>
      <div class="text-muted small">Đang tải lịch sử mượn sách...</div>
    </div>

    <!-- Error -->
    <div v-else-if="errorMsg" class="alert alert-danger d-flex align-items-center justify-content-between">
      <span><i class="fa-solid fa-circle-exclamation me-2"></i>{{ errorMsg }}</span>
      <button type="button" class="btn btn-sm btn-outline-danger" @click="fetchBorrows">Thử lại</button>
    </div>

    <!-- Empty -->
    <div v-else-if="filteredBorrows.length === 0" class="lib-card p-5 text-center">
      <div class="mb-3 d-flex justify-content-center">
        <i class="fa-regular fa-folder-open fs-1 text-muted opacity-50"></i>
      </div>
      <h5 class="fw-bold text-dark">Không có phiếu mượn nào trong mục này</h5>
      <p class="text-muted small mb-3">
        Bạn có thể tra cứu sách tại trang chủ và đăng ký giữ chỗ trực tuyến ngay.
      </p>
      <router-link to="/" class="btn btn-library rounded-pill px-4">
        Khám phá kho sách
      </router-link>
    </div>

    <!-- Borrow Records List -->
    <div v-else class="d-flex flex-column gap-3">
      <article v-for="item in filteredBorrows" :key="item._id" class="lib-card p-3 p-md-4">
        <div class="row g-3 align-items-center">
          <!-- Book Thumbnail + Main Info -->
          <div class="col-12 col-lg-5">
            <div class="d-flex gap-3 align-items-start">
              <router-link :to="bookRoute(item)" class="flex-shrink-0">
                <img
                  :src="coverFor(item)"
                  :alt="item.Sach?.TenSach || item.MaSach"
                  class="rounded-3 border object-fit-cover"
                  width="74"
                  height="100"
                  @error="markCoverFailed(item._id)"
                />
              </router-link>

              <div class="min-w-0 flex-grow-1">
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1.5">
                  <span class="badge-status" :class="statusMeta(item.TrangThai).badgeClass">
                    <i :class="statusMeta(item.TrangThai).icon"></i>
                    {{ statusMeta(item.TrangThai).label }}
                  </span>
                  <span v-if="item.QuaHan" class="badge rounded-pill bg-danger text-white">
                    <i class="fa-solid fa-triangle-exclamation me-1"></i>
                    Quá hạn {{ item.SoNgayQuaHan }} ngày
                  </span>
                  <span
                    v-if="item.SoLanGiaHan > 0"
                    class="badge rounded-pill bg-info-subtle text-info-emphasis border border-info-subtle"
                  >
                    Đã gia hạn (+7 ngày)
                  </span>
                </div>

                <router-link :to="bookRoute(item)" class="text-dark">
                  <h6 class="fw-bold mb-1">{{ item.Sach?.TenSach || item.MaSach }}</h6>
                </router-link>

                <div class="small text-muted">
                  Mã sách: <strong class="text-dark tabular-nums">{{ item.MaSach }}</strong>
                  <span v-if="item.Sach?.NguonGoc"> • {{ item.Sach.NguonGoc }}</span>
                </div>
                <div class="small text-muted mt-0.5">
                  Đơn giá: <span class="tabular-nums">{{ formatCurrency(item.Sach?.DonGia) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Dates & Fine Info -->
          <div class="col-12 col-lg-4">
            <div class="small d-flex flex-column gap-1 text-secondary">
              <div>
                <i class="fa-regular fa-calendar-plus me-1.5 text-library"></i>
                Ngày đăng ký: <strong class="text-dark tabular-nums">{{ formatDateTime(item.NgayDangKy) }}</strong>
              </div>
              <div v-if="item.NgayDuyet">
                <i class="fa-solid fa-check me-1.5 text-primary"></i>
                Ngày duyệt: <strong class="text-dark tabular-nums">{{ formatDateTime(item.NgayDuyet) }}</strong>
              </div>
              <div v-if="item.HanNhanSach && ['DaDuyet', 'QuaHanNhan'].includes(item.TrangThai)">
                <i class="fa-solid fa-hourglass-half me-1.5 text-warning"></i>
                Hạn nhận sách:
                <strong class="tabular-nums" :class="item.TrangThai === 'QuaHanNhan' ? 'text-danger' : 'text-primary'">
                  {{ formatDateTime(item.HanNhanSach) }}
                </strong>
              </div>
              <div v-if="item.NgayMuon">
                <i class="fa-solid fa-hand-holding-heart me-1.5 text-info"></i>
                Ngày nhận sách: <strong class="text-dark tabular-nums">{{ formatDateTime(item.NgayMuon) }}</strong>
              </div>
              <div v-if="item.HanTra">
                <i class="fa-regular fa-calendar-check me-1.5 text-library"></i>
                Hạn trả sách:
                <strong class="tabular-nums" :class="item.QuaHan ? 'text-danger' : 'text-dark'">
                  {{ formatDate(item.HanTra) }}
                </strong>
              </div>
              <div v-if="item.NgayTra">
                <i class="fa-solid fa-rotate-left me-1.5 text-success"></i>
                Ngày đã trả: <strong class="text-dark tabular-nums">{{ formatDateTime(item.NgayTra) }}</strong>
              </div>
            </div>

            <!-- Rejection Reason -->
            <div v-if="item.TrangThai === 'TuChoi' && item.LyDoTuChoi" class="alert alert-danger py-2 px-3 small mt-2 mb-0">
              <strong>Lý do từ chối:</strong> {{ item.LyDoTuChoi }}
            </div>

            <!-- Overdue ongoing estimate -->
            <div v-if="item.QuaHan" class="alert alert-warning py-2 px-3 small mt-2 mb-0">
              Phí trễ hạn tạm tính: <strong class="tabular-nums">{{ formatCurrency(item.PhiTreTamTinh) }}</strong>. Vui lòng trả sách sớm!
            </div>

            <!-- Return & Fine details -->
            <div
              v-if="item.TrangThai === 'DaTra'"
              class="mt-2 p-2.5 rounded-3 bg-light border small"
            >
              <div>
                Tình trạng trả:
                <strong>{{ RETURN_CONDITION_LABELS[item.TinhTrangTra] || item.TinhTrangTra }}</strong>
                <span v-if="item.MucRach"> ({{ TEAR_LEVEL_LABELS[item.MucRach] || item.MucRach }})</span>
              </div>
              <div v-if="item.TienPhat > 0" class="mt-1">
                Tổng tiền phạt:
                <strong class="text-danger tabular-nums">{{ formatCurrency(item.TienPhat) }}</strong>
                <span
                  class="badge ms-1.5 rounded-pill"
                  :class="item.TrangThaiPhat === 'DaThanhToan' ? 'bg-success-subtle text-success' : 'bg-danger text-white'"
                >
                  {{ item.TrangThaiPhat === "DaThanhToan" ? "Đã thanh toán" : "Chưa thanh toán" }}
                </span>
                <div v-if="item.GhiChuPhat" class="text-muted mt-0.5">{{ item.GhiChuPhat }}</div>
              </div>
              <div v-else class="text-success mt-0.5">
                <i class="fa-solid fa-check me-1"></i>Không phát sinh tiền phạt
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="col-12 col-lg-3 d-flex flex-column align-items-lg-end gap-2">
            <button
              v-if="['ChoDuyet', 'DaDuyet'].includes(item.TrangThai)"
              type="button"
              class="btn btn-outline-danger rounded-pill px-3 btn-sm"
              @click="openActionModal('cancel', item)"
            >
              <i class="fa-solid fa-ban me-1.5"></i>Hủy phiếu mượn
            </button>

            <button
              v-if="canExtend(item)"
              type="button"
              class="btn btn-library rounded-pill px-3 btn-sm"
              @click="openActionModal('extend', item)"
            >
              <i class="fa-solid fa-calendar-plus me-1.5"></i>Gia hạn +7 ngày
            </button>

            <span
              v-else-if="item.TrangThai === 'DangMuon' && item.SoLanGiaHan >= 1"
              class="small text-muted"
            >
              <i class="fa-solid fa-circle-info me-1"></i>Đã hết lượt gia hạn
            </span>

            <span
              v-else-if="item.TrangThai === 'DangMuon' && item.QuaHan"
              class="small text-danger fw-medium"
            >
              <i class="fa-solid fa-lock me-1"></i>Không thể gia hạn do quá hạn
            </span>
          </div>
        </div>
      </article>
    </div>

    <!-- Confirmation Modal for Cancel / Extend -->
    <div v-if="actionModal.visible" class="lib-modal-backdrop" @click.self="closeActionModal">
      <div class="lib-modal-dialog" role="dialog" aria-modal="true">
        <div class="d-flex align-items-center justify-content-between px-4 py-3 border-bottom bg-light">
          <h5 class="mb-0 fw-bold" :class="actionModal.type === 'cancel' ? 'text-danger' : 'text-library'">
            <i
              class="fa-solid me-2"
              :class="actionModal.type === 'cancel' ? 'fa-ban' : 'fa-calendar-plus'"
            ></i>
            {{ actionModal.type === "cancel" ? "Xác nhận hủy phiếu mượn" : "Xác nhận gia hạn mượn sách" }}
          </h5>
          <button
            type="button"
            class="btn-close"
            :disabled="actionModal.submitting"
            @click="closeActionModal"
          ></button>
        </div>

        <div class="p-4">
          <p class="mb-2">
            Sách: <strong>{{ actionModal.item?.Sach?.TenSach || actionModal.item?.MaSach }}</strong>
          </p>

          <p v-if="actionModal.type === 'cancel'" class="text-secondary small mb-0">
            Bạn có chắc chắn muốn hủy phiếu mượn này?
            <span v-if="actionModal.item?.TrangThai === 'DaDuyet'">
              Vì phiếu đã được duyệt, số lượng sách giữ chỗ sẽ được hoàn trả lại vào kho.
            </span>
          </p>

          <div v-else class="small text-secondary">
            <p class="mb-2">
              Hạn trả hiện tại:
              <strong class="text-dark tabular-nums">{{ formatDate(actionModal.item?.HanTra) }}</strong>
            </p>
            <p class="mb-0">
              Sau khi gia hạn thành công (+7 ngày), hạn trả mới dự kiến là
              <strong class="text-library tabular-nums">{{ previewExtendedDate(actionModal.item?.HanTra) }}</strong>.
              Lưu ý mỗi phiếu chỉ được gia hạn tối đa <strong>1 lần</strong>.
            </p>
          </div>
        </div>

        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button
            type="button"
            class="btn btn-outline-secondary rounded-pill px-4"
            :disabled="actionModal.submitting"
            @click="closeActionModal"
          >
            Đóng
          </button>
          <button
            type="button"
            class="btn rounded-pill px-4"
            :class="actionModal.type === 'cancel' ? 'btn-danger' : 'btn-library'"
            :disabled="actionModal.submitting"
            @click="confirmAction"
          >
            <span v-if="actionModal.submitting" class="spinner-border spinner-border-sm me-2"></span>
            {{ actionModal.type === "cancel" ? "Xác nhận hủy" : "Xác nhận gia hạn" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import borrowService from "@/services/borrow.service";
import { useAuthStore } from "@/stores/auth";
import {
  BORROW_STATUS_META,
  DEFAULT_BOOK_COVER,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  resolveAssetUrl,
  RETURN_CONDITION_LABELS,
  TEAR_LEVEL_LABELS,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const authStore = useAuthStore();
const toast = useToast();

const borrows = ref([]);
const loading = ref(true);
const errorMsg = ref("");
const activeTab = ref("ALL");
const failedCovers = reactive({});

const actionModal = reactive({
  visible: false,
  type: "cancel",
  item: null,
  submitting: false,
});

const statusTabs = [
  { value: "ALL", label: "Tất cả" },
  { value: "ChoDuyet", label: "Chờ duyệt" },
  { value: "DaDuyet", label: "Đã duyệt" },
  { value: "DangMuon", label: "Đang mượn" },
  { value: "DaTra", label: "Đã trả" },
  { value: "TuChoi", label: "Từ chối" },
  { value: "DaHuy", label: "Đã hủy" },
  { value: "QuaHanNhan", label: "Quá hạn nhận" },
];

const activeSlotCount = computed(
  () =>
    borrows.value.filter((b) => ["ChoDuyet", "DaDuyet", "DangMuon"].includes(b.TrangThai)).length
);

const remainingQuota = computed(() => Math.max(0, 5 - activeSlotCount.value));

const overdueCount = computed(() => borrows.value.filter((b) => b.QuaHan).length);

const unpaidFineTotal = computed(() =>
  borrows.value
    .filter((b) => b.TrangThaiPhat === "ChuaThanhToan")
    .reduce((sum, b) => sum + Number(b.TienPhat || 0), 0)
);

const estimatedOverdueFee = computed(() =>
  borrows.value.reduce((sum, b) => sum + Number(b.PhiTreTamTinh || 0), 0)
);

const filteredBorrows = computed(() => {
  if (activeTab.value === "ALL") return borrows.value;
  return borrows.value.filter((b) => b.TrangThai === activeTab.value);
});

function tabCount(status) {
  if (status === "ALL") return borrows.value.length;
  return borrows.value.filter((b) => b.TrangThai === status).length;
}

function statusMeta(status) {
  return (
    BORROW_STATUS_META[status] || {
      label: status,
      badgeClass: "badge-status-cancelled",
      icon: "fa-solid fa-circle-info",
    }
  );
}

function bookRoute(item) {
  return {
    name: "book-detail",
    params: { id: item.MaSach || item.Sach?._id },
  };
}

function coverFor(item) {
  if (failedCovers[item._id]) return DEFAULT_BOOK_COVER;
  return resolveAssetUrl(item.Sach?.HinhAnh) || DEFAULT_BOOK_COVER;
}

function markCoverFailed(id) {
  failedCovers[id] = true;
}

function canExtend(item) {
  return (
    item.TrangThai === "DangMuon" &&
    !item.QuaHan &&
    Number(item.SoLanGiaHan || 0) < 1 &&
    authStore.cardStatus.value === "HoatDong"
  );
}

function previewExtendedDate(hanTra) {
  if (!hanTra) return "—";
  const d = new Date(hanTra);
  d.setDate(d.getDate() + 7);
  return formatDate(d);
}

async function fetchBorrows() {
  loading.value = true;
  errorMsg.value = "";
  try {
    const res = await borrowService.getMyBorrows({ all: true });
    borrows.value = res?.data || [];
  } catch (error) {
    errorMsg.value = extractErrorMessage(error, "Không thể tải lịch sử mượn sách.");
  } finally {
    loading.value = false;
  }
}

function openActionModal(type, item) {
  actionModal.type = type;
  actionModal.item = item;
  actionModal.submitting = false;
  actionModal.visible = true;
}

function closeActionModal() {
  if (actionModal.submitting) return;
  actionModal.visible = false;
  actionModal.item = null;
}

async function confirmAction() {
  if (!actionModal.item || actionModal.submitting) return;
  actionModal.submitting = true;
  try {
    if (actionModal.type === "cancel") {
      const res = await borrowService.cancelBorrow(actionModal.item._id);
      toast.success(res?.message || "Đã hủy phiếu mượn.");
    } else {
      const res = await borrowService.extendBorrow(actionModal.item._id);
      toast.success(res?.message || "Gia hạn mượn sách (+7 ngày) thành công.");
    }
    actionModal.visible = false;
    actionModal.item = null;
    await fetchBorrows();
  } catch (error) {
    toast.error(extractErrorMessage(error));
  } finally {
    actionModal.submitting = false;
  }
}

onMounted(() => {
  fetchBorrows();
});
</script>

<style scoped>
.stat-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.gap-1\.5 {
  gap: 0.4rem;
}

.mb-1\.5 {
  margin-bottom: 0.35rem;
}

.me-1\.5 {
  margin-right: 0.35rem;
}

.ms-1\.5 {
  margin-left: 0.35rem;
}

.p-2\.5 {
  padding: 0.65rem;
}
</style>
