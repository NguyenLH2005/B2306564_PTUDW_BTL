<template>
  <div class="d-flex flex-column gap-3">
    <!-- Filter Card -->
    <div class="admin-card p-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-6 col-lg-5">
          <label class="form-label small fw-semibold text-muted mb-1">Tìm theo độc giả hoặc sách</label>
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-light"><i class="fa-solid fa-magnifying-glass"></i></span>
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Mã ĐG, tên, SĐT, mã sách, tên sách..."
              @keyup.enter="applyFilters"
            />
          </div>
        </div>

        <div class="col-md-6 col-lg-7 d-flex flex-wrap align-items-center justify-content-lg-end gap-3">
          <div class="form-check form-switch mb-0">
            <input
              id="filterOverdue"
              v-model="filters.overdue"
              class="form-check-input"
              type="checkbox"
              @change="onToggleOverdue"
            />
            <label class="form-check-label small fw-medium text-danger" for="filterOverdue">
              Quá hạn trả
            </label>
          </div>

          <div class="form-check form-switch mb-0">
            <input
              id="filterUnpaidFine"
              v-model="filters.unpaidFine"
              class="form-check-input"
              type="checkbox"
              @change="applyFilters"
            />
            <label class="form-check-label small fw-medium text-warning-emphasis" for="filterUnpaidFine">
              Còn nợ phạt
            </label>
          </div>

          <div class="d-flex gap-2">
            <button type="button" class="btn btn-sm btn-outline-library" @click="applyFilters">
              <i class="fa-solid fa-filter me-1"></i>Lọc
            </button>
            <button type="button" class="btn btn-sm btn-light border" @click="resetFilters">
              Đặt lại
            </button>
          </div>
        </div>
      </div>

      <!-- Quick status pills -->
      <div class="d-flex flex-wrap gap-1 mt-3 pt-2 border-top">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="btn btn-sm py-1 px-3 rounded-pill"
          :class="isTabActive(tab) ? 'btn-soft-primary' : 'btn-light border text-muted'"
          @click="selectTab(tab)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- Borrows Table -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách phiếu mượn...</div>
      </div>

      <div v-else-if="borrows.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-inbox fs-2 d-block mb-2 text-library opacity-50"></i>
        Không tìm thấy phiếu mượn nào phù hợp.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Độc giả</th>
              <th>Sách mượn</th>
              <th>Mốc thời gian</th>
              <th>Trạng thái</th>
              <th>Phạt</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in borrows" :key="item._id">
              <td>
                <router-link :to="`/readers/${item.MaDocGia}`" class="fw-bold text-dark d-block">
                  {{ item.DocGia ? `${item.DocGia.HoLot} ${item.DocGia.Ten}` : item.MaDocGia }}
                </router-link>
                <div class="small text-muted">
                  <span class="badge bg-light text-dark border me-1">{{ item.MaDocGia }}</span>
                  <span>{{ item.DocGia?.DienThoai || "—" }}</span>
                </div>
              </td>

              <td>
                <div class="d-flex align-items-center gap-2">
                  <img
                    :src="resolveAssetUrl(item.Sach?.HinhAnh) || DEFAULT_BOOK_COVER"
                    alt="Bìa"
                    class="book-thumb-sm"
                    style="width: 36px; height: 50px"
                    @error="onBookImgError"
                  />
                  <div class="min-w-0">
                    <div class="fw-semibold text-dark text-truncate" style="max-width: 220px">
                      {{ item.Sach?.TenSach || item.MaSach }}
                    </div>
                    <div class="small text-muted">
                      {{ item.MaSach }} · {{ formatCurrency(item.Sach?.DonGia) }}
                    </div>
                  </div>
                </div>
              </td>

              <td class="small">
                <div><span class="text-muted">ĐK:</span> {{ formatDate(item.NgayDangKy) }}</div>
                <div v-if="item.TrangThai === 'DaDuyet' && item.HanNhanSach">
                  <span class="text-muted">Hạn nhận:</span> <strong class="text-primary">{{ formatDate(item.HanNhanSach) }}</strong>
                </div>
                <div v-if="item.HanTra">
                  <span class="text-muted">Hạn trả:</span> <strong :class="item.QuaHan ? 'text-danger' : 'text-dark'">{{ formatDate(item.HanTra) }}</strong>
                </div>
                <div v-if="item.NgayTra">
                  <span class="text-muted">Đã trả:</span> {{ formatDate(item.NgayTra) }}
                </div>
              </td>

              <td>
                <div class="d-flex flex-column align-items-start gap-1">
                  <span
                    class="badge-status"
                    :class="(BORROW_STATUS_META[item.TrangThai] || BORROW_STATUS_META.ChoDuyet).badgeClass"
                  >
                    <i :class="(BORROW_STATUS_META[item.TrangThai] || BORROW_STATUS_META.ChoDuyet).icon"></i>
                    {{ (BORROW_STATUS_META[item.TrangThai] || BORROW_STATUS_META.ChoDuyet).label }}
                  </span>
                  <span v-if="item.QuaHan" class="badge-status badge-status-overdue">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    Quá hạn {{ item.SoNgayQuaHan }} ngày
                  </span>
                </div>
              </td>

              <td class="small">
                <template v-if="item.TienPhat > 0">
                  <div class="fw-bold tabular-nums" :class="item.TrangThaiPhat === 'ChuaThanhToan' ? 'text-danger' : 'text-success'">
                    {{ formatCurrency(item.TienPhat) }}
                  </div>
                  <span
                    class="badge"
                    :class="(FINE_STATUS_META[item.TrangThaiPhat] || FINE_STATUS_META.KhongPhat).badgeClass"
                  >
                    {{ (FINE_STATUS_META[item.TrangThaiPhat] || FINE_STATUS_META.KhongPhat).label }}
                  </span>
                </template>
                <template v-else-if="item.QuaHan">
                  <div class="text-danger fw-semibold tabular-nums">
                    ~{{ formatCurrency(item.PhiTreTamTinh) }}
                  </div>
                  <span class="text-muted" style="font-size: 0.72rem">Phí trễ tạm tính</span>
                </template>
                <span v-else class="text-muted">—</span>
              </td>

              <td class="text-end">
                <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                  <button
                    type="button"
                    class="btn btn-sm btn-soft-neutral"
                    title="Xem chi tiết phiếu"
                    @click="openDetailModal(item)"
                  >
                    <i class="fa-regular fa-eye"></i>
                  </button>

                  <button
                    v-if="item.TrangThai === 'ChoDuyet'"
                    type="button"
                    class="btn btn-sm btn-soft-success"
                    :disabled="busyId === item._id"
                    @click="handleApprove(item)"
                  >
                    <i class="fa-solid fa-check me-1"></i>Duyệt
                  </button>

                  <button
                    v-if="item.TrangThai === 'ChoDuyet'"
                    type="button"
                    class="btn btn-sm btn-soft-danger"
                    :disabled="busyId === item._id"
                    @click="openRejectModal(item)"
                  >
                    <i class="fa-solid fa-xmark me-1"></i>Từ chối
                  </button>

                  <button
                    v-if="item.TrangThai === 'DaDuyet'"
                    type="button"
                    class="btn btn-sm btn-soft-primary"
                    :disabled="busyId === item._id"
                    @click="handleHandover(item)"
                  >
                    <i class="fa-solid fa-hand-holding-hand me-1"></i>Giao sách
                  </button>

                  <button
                    v-if="item.TrangThai === 'DangMuon'"
                    type="button"
                    class="btn btn-sm btn-soft-sky"
                    :disabled="busyId === item._id"
                    @click="openReturnModal(item)"
                  >
                    <i class="fa-solid fa-rotate-left me-1"></i>Nhận trả
                  </button>

                  <button
                    v-if="item.TrangThaiPhat === 'ChuaThanhToan'"
                    type="button"
                    class="btn btn-sm btn-soft-warning"
                    :disabled="busyId === item._id"
                    @click="openPayFineConfirm(item)"
                  >
                    <i class="fa-solid fa-money-bill-wave me-1"></i>Thu phạt
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="pagination && pagination.totalPages > 1" class="px-4 pb-3 border-top">
        <PaginationBar :pagination="pagination" @change="changePage" />
      </div>
    </div>

    <!-- Detail Modal -->
    <BorrowDetailModal
      :show="detailModal.show"
      :borrow="detailModal.borrow"
      show-actions
      @close="detailModal.show = false"
      @approve="handleApprove"
      @reject="(b) => { detailModal.show = false; openRejectModal(b); }"
      @handover="handleHandover"
      @return="(b) => { detailModal.show = false; openReturnModal(b); }"
      @pay-fine="(b) => { detailModal.show = false; openPayFineConfirm(b); }"
    />

    <!-- Return Book Modal -->
    <ReturnBookModal
      :show="returnModal.show"
      :borrow="returnModal.borrow"
      :submitting="returnModal.submitting"
      @close="returnModal.show = false"
      @submit="submitReturn"
    />

    <!-- Reject Reason Modal -->
    <div v-if="rejectModal.show" class="lib-modal-backdrop" @click.self="closeRejectModal">
      <div class="lib-modal-dialog" style="max-width: 460px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-circle-xmark me-2"></i>Từ chối phiếu mượn
          </h5>
          <button type="button" class="btn-close" :disabled="rejectModal.submitting" @click="closeRejectModal"></button>
        </div>
        <form class="p-4" @submit.prevent="submitReject">
          <div class="small text-muted mb-3">
            Sách: <strong class="text-dark">{{ rejectModal.borrow?.Sach?.TenSach || rejectModal.borrow?.MaSach }}</strong><br />
            Độc giả: <strong class="text-dark">{{ rejectModal.borrow?.MaDocGia }}</strong>
          </div>
          <div v-if="rejectModal.error" class="alert alert-danger py-2 small mb-3">{{ rejectModal.error }}</div>
          <div class="mb-3">
            <label class="form-label fw-semibold small">
              Lý do từ chối <span class="text-danger">*</span>
            </label>
            <textarea
              v-model.trim="rejectModal.reason"
              class="form-control"
              rows="3"
              required
              placeholder="Ví dụ: Sách đang kiểm kê định kỳ hoặc cần giữ phục vụ tại chỗ..."
            ></textarea>
          </div>
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-light border" :disabled="rejectModal.submitting" @click="closeRejectModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-danger" :disabled="rejectModal.submitting">
              <span v-if="rejectModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              Xác nhận từ chối
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Pay Fine Confirm Modal -->
    <div v-if="payFineModal.borrow" class="lib-modal-backdrop" @click.self="closePayFineModal">
      <div class="lib-modal-dialog" style="max-width: 440px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-warning-emphasis">
            <i class="fa-solid fa-money-bill-wave me-2"></i>Xác nhận thu tiền phạt
          </h5>
          <button type="button" class="btn-close" :disabled="payFineModal.submitting" @click="closePayFineModal"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Xác nhận độc giả <strong>{{ payFineModal.borrow.MaDocGia }}</strong> đã thanh toán đủ tiền phạt tại quầy?
          </p>
          <div class="p-3 rounded-3 bg-light border d-flex justify-content-between align-items-center">
            <span class="small text-muted">Số tiền cần thu:</span>
            <strong class="fs-5 text-danger tabular-nums">{{ formatCurrency(payFineModal.borrow.TienPhat) }}</strong>
          </div>
        </div>
        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" :disabled="payFineModal.submitting" @click="closePayFineModal">
            Hủy
          </button>
          <button type="button" class="btn btn-warning fw-semibold" :disabled="payFineModal.submitting" @click="confirmPayFine">
            <span v-if="payFineModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
            Đã thu tiền phạt
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PaginationBar from "@/components/PaginationBar.vue";
import BorrowDetailModal from "@/components/BorrowDetailModal.vue";
import ReturnBookModal from "@/components/ReturnBookModal.vue";
import borrowService from "@/services/borrow.service";
import {
  BORROW_STATUS_META,
  DEFAULT_BOOK_COVER,
  FINE_STATUS_META,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const route = useRoute();
const router = useRouter();
const toast = useToast();

const loading = ref(false);
const borrows = ref([]);
const pagination = ref(null);
const busyId = ref("");

const filters = reactive({
  search: "",
  status: "",
  overdue: false,
  unpaidFine: false,
  page: 1,
});

const statusTabs = [
  { label: "Tất cả", value: "", overdue: false },
  { label: "Chờ duyệt", value: "ChoDuyet", overdue: false },
  { label: "Đã duyệt", value: "DaDuyet", overdue: false },
  { label: "Đang mượn", value: "DangMuon", overdue: false },
  { label: "Đã trả", value: "DaTra", overdue: false },
  { label: "Từ chối", value: "TuChoi", overdue: false },
  { label: "Quá hạn nhận", value: "QuaHanNhan", overdue: false },
  { label: "Đã hủy", value: "DaHuy", overdue: false },
];

const detailModal = reactive({ show: false, borrow: null });
const returnModal = reactive({ show: false, borrow: null, submitting: false });
const rejectModal = reactive({ show: false, borrow: null, reason: "", submitting: false, error: "" });
const payFineModal = reactive({ borrow: null, submitting: false });

function syncFiltersFromRoute() {
  filters.search = String(route.query.search || "");
  filters.overdue = route.query.overdue === "true";
  filters.unpaidFine = route.query.unpaidFine === "true";
  filters.status = filters.overdue ? "" : String(route.query.status || route.query.TrangThai || "");
  filters.page = Math.max(1, Number(route.query.page) || 1);
}

function buildQuery() {
  const q = {};
  if (filters.search.trim()) q.search = filters.search.trim();
  if (filters.overdue) {
    q.overdue = "true";
  } else if (filters.status) {
    q.status = filters.status;
  }
  if (filters.unpaidFine) q.unpaidFine = "true";
  if (filters.page > 1) q.page = String(filters.page);
  return q;
}

function isTabActive(tab) {
  if (tab.overdue) return filters.overdue;
  return !filters.overdue && filters.status === tab.value;
}

function selectTab(tab) {
  if (tab.overdue) {
    filters.overdue = true;
    filters.status = "";
  } else {
    filters.overdue = false;
    filters.status = tab.value;
  }
  applyFilters();
}

function onToggleOverdue() {
  if (filters.overdue) {
    filters.status = "";
  }
  applyFilters();
}

function applyFilters() {
  filters.page = 1;
  router.replace({ name: "borrows", query: buildQuery() });
}

function resetFilters() {
  filters.search = "";
  filters.status = "";
  filters.overdue = false;
  filters.unpaidFine = false;
  filters.page = 1;
  router.replace({ name: "borrows", query: {} });
}

function changePage(nextPage) {
  filters.page = nextPage;
  router.replace({ name: "borrows", query: buildQuery() });
}

async function fetchBorrows() {
  loading.value = true;
  try {
    const params = {
      page: filters.page,
      limit: 15,
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.overdue ? { overdue: "true" } : {}),
      ...(!filters.overdue && filters.status ? { TrangThai: filters.status } : {}),
      ...(filters.unpaidFine ? { unpaidFine: "true" } : {}),
    };
    const res = await borrowService.listAll(params);
    borrows.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách phiếu mượn."));
  } finally {
    loading.value = false;
  }
}

function openDetailModal(item) {
  detailModal.borrow = item;
  detailModal.show = true;
}

async function handleApprove(item) {
  busyId.value = item._id;
  try {
    await borrowService.approve(item._id);
    toast.success(`Đã duyệt phiếu mượn sách "${item.Sach?.TenSach || item.MaSach}".`);
    detailModal.show = false;
    await fetchBorrows();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể duyệt phiếu mượn."));
  } finally {
    busyId.value = "";
  }
}

function openRejectModal(item) {
  rejectModal.borrow = item;
  rejectModal.reason = "";
  rejectModal.error = "";
  rejectModal.show = true;
}

function closeRejectModal() {
  if (!rejectModal.submitting) rejectModal.show = false;
}

async function submitReject() {
  if (!rejectModal.borrow) return;
  rejectModal.submitting = true;
  rejectModal.error = "";
  try {
    await borrowService.reject(rejectModal.borrow._id, rejectModal.reason);
    toast.success("Đã từ chối phiếu mượn.");
    rejectModal.show = false;
    await fetchBorrows();
  } catch (error) {
    rejectModal.error = extractErrorMessage(error, "Không thể từ chối phiếu mượn.");
  } finally {
    rejectModal.submitting = false;
  }
}

async function handleHandover(item) {
  busyId.value = item._id;
  try {
    await borrowService.handover(item._id);
    toast.success(`Đã giao sách "${item.Sach?.TenSach || item.MaSach}" cho độc giả.`);
    detailModal.show = false;
    await fetchBorrows();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể xác nhận giao sách."));
  } finally {
    busyId.value = "";
  }
}

function openReturnModal(item) {
  returnModal.borrow = item;
  returnModal.show = true;
}

async function submitReturn(payload) {
  if (!returnModal.borrow?._id) return;
  returnModal.submitting = true;
  try {
    await borrowService.returnBook(returnModal.borrow._id, payload);
    toast.success("Đã xác nhận nhận trả sách thành công.");
    returnModal.show = false;
    await fetchBorrows();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể nhận trả sách."));
  } finally {
    returnModal.submitting = false;
  }
}

function openPayFineConfirm(item) {
  payFineModal.borrow = item;
}

function closePayFineModal() {
  if (!payFineModal.submitting) payFineModal.borrow = null;
}

async function confirmPayFine() {
  if (!payFineModal.borrow?._id) return;
  payFineModal.submitting = true;
  try {
    await borrowService.payFine(payFineModal.borrow._id);
    toast.success("Đã xác nhận thu tiền phạt tại quầy.");
    payFineModal.borrow = null;
    await fetchBorrows();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể thu tiền phạt."));
  } finally {
    payFineModal.submitting = false;
  }
}

watch(
  () => route.query,
  () => {
    syncFiltersFromRoute();
    fetchBorrows();
  },
  { immediate: true }
);
</script>
