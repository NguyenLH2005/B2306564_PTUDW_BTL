<template>
  <div class="d-flex flex-column gap-3">
    <!-- Filter Bar -->
    <div class="admin-card p-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-5 col-lg-4">
          <label class="form-label small fw-semibold text-muted mb-1">Tìm kiếm độc giả</label>
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-light"><i class="fa-solid fa-magnifying-glass"></i></span>
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Mã ĐG, họ tên, SĐT, email..."
              @keyup.enter="applyFilters"
            />
          </div>
        </div>

        <div class="col-md-4 col-lg-3">
          <label class="form-label small fw-semibold text-muted mb-1">Trạng thái thẻ</label>
          <select v-model="filters.TrangThaiThe" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả trạng thái</option>
            <option value="HoatDong">Hoạt động</option>
            <option value="Khoa">Đã khóa</option>
            <option value="DanhSachDen">Danh sách đen</option>
          </select>
        </div>

        <div class="col-md-3 col-lg-5 d-flex flex-wrap align-items-center justify-content-lg-end gap-3">
          <div v-if="authStore.isAdmin.value" class="form-check form-switch mb-0">
            <input
              id="showDeletedReaders"
              v-model="filters.showDeleted"
              class="form-check-input"
              type="checkbox"
              @change="applyFilters"
            />
            <label class="form-check-label small fw-medium" for="showDeletedReaders">
              Xem đã xóa mềm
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
    </div>

    <!-- Readers Table -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách độc giả...</div>
      </div>

      <div v-else-if="readers.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-users fs-2 d-block mb-2 text-library opacity-50"></i>
        Không tìm thấy độc giả phù hợp.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Độc giả</th>
              <th>Liên hệ</th>
              <th>Trạng thái thẻ</th>
              <th class="text-center">Vi phạm</th>
              <th>Hoạt động mượn</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="reader in readers" :key="reader._id" :class="{ 'table-secondary opacity-75': reader.DaXoa }">
              <td>
                <div class="d-flex align-items-center gap-2">
                  <img
                    :src="resolveAssetUrl(reader.AnhDaiDien) || DEFAULT_AVATAR"
                    alt="Avatar"
                    class="avatar-circle"
                    @error="onAvatarImgError"
                  />
                  <div class="min-w-0">
                    <router-link :to="`/readers/${reader.MaDocGia}`" class="fw-bold text-dark d-block">
                      {{ reader.HoLot }} {{ reader.Ten }}
                    </router-link>
                    <div class="small text-muted">
                      <span class="badge bg-library-soft text-library me-1">{{ reader.MaDocGia }}</span>
                      <span>{{ GENDER_LABELS[reader.Phai] || reader.Phai }}</span>
                    </div>
                  </div>
                </div>
              </td>

              <td class="small">
                <div class="fw-medium text-dark">{{ reader.DienThoai }}</div>
                <div class="text-muted">{{ reader.Email || "Chưa có email" }}</div>
              </td>

              <td>
                <div class="d-flex flex-column align-items-start gap-1">
                  <span
                    class="badge"
                    :class="(CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).badgeClass"
                  >
                    <i :class="(CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).icon" class="me-1"></i>
                    {{ (CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).label }}
                  </span>
                  <span v-if="reader.DaXoa" class="badge bg-secondary">Đã xóa mềm</span>
                </div>
              </td>

              <td class="text-center">
                <span
                  class="badge rounded-pill tabular-nums"
                  :class="(reader.SoLanViPham || 0) >= 3 ? 'bg-danger' : (reader.SoLanViPham || 0) > 0 ? 'bg-warning text-dark' : 'bg-light text-muted border'"
                >
                  {{ reader.SoLanViPham || 0 }} / 3
                </span>
              </td>

              <td class="small">
                <div>
                  Tổng: <strong>{{ reader.TongLuotMuon || 0 }}</strong> · Đang giữ:
                  <strong class="text-primary">{{ reader.SoPhieuDangGiu || 0 }}</strong>
                </div>
                <div v-if="(reader.SoPhieuQuaHan || 0) > 0" class="text-danger fw-semibold">
                  Quá hạn: {{ reader.SoPhieuQuaHan }} phiếu
                </div>
                <div v-if="(reader.TienPhatChuaThu || 0) > 0" class="text-danger fw-semibold">
                  Nợ phạt: {{ formatCurrency(reader.TienPhatChuaThu) }}
                </div>
              </td>

              <td class="text-end">
                <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                  <router-link
                    :to="`/readers/${reader.MaDocGia}`"
                    class="btn btn-sm btn-soft-primary"
                    title="Chi tiết & Lịch sử"
                  >
                    <i class="fa-regular fa-eye me-1"></i>Chi tiết
                  </router-link>

                  <template v-if="!reader.DaXoa">
                    <button
                      v-if="reader.TrangThaiThe === 'HoatDong'"
                      type="button"
                      class="btn btn-sm btn-soft-danger"
                      title="Khóa thẻ"
                      @click="openLockModal(reader)"
                    >
                      <i class="fa-solid fa-lock"></i>
                    </button>

                    <button
                      v-if="reader.TrangThaiThe === 'Khoa'"
                      type="button"
                      class="btn btn-sm btn-soft-success"
                      title="Mở khóa thẻ"
                      :disabled="busyId === reader._id"
                      @click="handleUnlock(reader)"
                    >
                      <i class="fa-solid fa-lock-open"></i>
                    </button>

                    <button
                      v-if="authStore.isAdmin.value && reader.TrangThaiThe === 'DanhSachDen'"
                      type="button"
                      class="btn btn-sm btn-soft-warning"
                      title="Gỡ danh sách đen (reset vi phạm)"
                      :disabled="busyId === reader._id"
                      @click="handleUnblacklist(reader)"
                    >
                      <i class="fa-solid fa-user-check me-1"></i>Gỡ DS đen
                    </button>

                    <button
                      v-if="authStore.isAdmin.value"
                      type="button"
                      class="btn btn-sm btn-soft-neutral text-danger"
                      title="Xóa mềm độc giả"
                      @click="openDeleteModal(reader)"
                    >
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </template>

                  <button
                    v-else-if="authStore.isAdmin.value"
                    type="button"
                    class="btn btn-sm btn-soft-success"
                    :disabled="busyId === reader._id"
                    @click="handleRestore(reader)"
                  >
                    <i class="fa-solid fa-rotate-left me-1"></i>Khôi phục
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

    <!-- Lock Reader Modal -->
    <div v-if="lockModal.reader" class="lib-modal-backdrop" @click.self="closeLockModal">
      <div class="lib-modal-dialog" style="max-width: 450px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-lock me-2"></i>Khóa thẻ độc giả
          </h5>
          <button type="button" class="btn-close" :disabled="lockModal.submitting" @click="closeLockModal"></button>
        </div>
        <form class="p-4" @submit.prevent="confirmLock">
          <p class="small mb-3">
            Bạn đang khóa thẻ của độc giả <strong>{{ lockModal.reader.HoLot }} {{ lockModal.reader.Ten }}</strong> ({{ lockModal.reader.MaDocGia }}).
          </p>
          <div class="mb-3">
            <label class="form-label fw-semibold small">Lý do khóa thẻ (tùy chọn)</label>
            <textarea
              v-model.trim="lockModal.reason"
              class="form-control"
              rows="2"
              placeholder="Ví dụ: Vi phạm nội quy thư viện hoặc chưa hoàn trả sách quá hạn..."
            ></textarea>
          </div>
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-light border" :disabled="lockModal.submitting" @click="closeLockModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-danger" :disabled="lockModal.submitting">
              <span v-if="lockModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              Xác nhận khóa
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Soft Delete Reader Modal -->
    <div v-if="deleteModal.reader" class="lib-modal-backdrop" @click.self="closeDeleteModal">
      <div class="lib-modal-dialog" style="max-width: 460px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-trash-can me-2"></i>Xác nhận xóa mềm độc giả
          </h5>
          <button type="button" class="btn-close" :disabled="deleteModal.submitting" @click="closeDeleteModal"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Xác nhận xóa mềm độc giả <strong>{{ deleteModal.reader.HoLot }} {{ deleteModal.reader.Ten }}</strong> ({{ deleteModal.reader.MaDocGia }})?
          </p>
          <div v-if="deleteModal.error" class="alert alert-danger py-2 small mt-2 mb-0">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ deleteModal.error }}
          </div>
        </div>
        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" :disabled="deleteModal.submitting" @click="closeDeleteModal">
            Đóng
          </button>
          <button type="button" class="btn btn-danger" :disabled="deleteModal.submitting" @click="confirmDelete">
            <span v-if="deleteModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import PaginationBar from "@/components/PaginationBar.vue";
import userService from "@/services/user.service";
import { useAuthStore } from "@/stores/auth";
import {
  CARD_STATUS_META,
  DEFAULT_AVATAR,
  GENDER_LABELS,
  extractErrorMessage,
  formatCurrency,
  onAvatarImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const authStore = useAuthStore();
const toast = useToast();

const loading = ref(false);
const readers = ref([]);
const pagination = ref(null);
const busyId = ref("");

const filters = reactive({
  search: "",
  TrangThaiThe: "",
  showDeleted: false,
  page: 1,
});

const lockModal = reactive({ reader: null, reason: "", submitting: false });
const deleteModal = reactive({ reader: null, submitting: false, error: "" });

async function fetchReaders() {
  loading.value = true;
  try {
    const res = await userService.listReaders({
      page: filters.page,
      limit: 15,
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.TrangThaiThe ? { TrangThaiThe: filters.TrangThaiThe } : {}),
      ...(filters.showDeleted ? { includeDeleted: "true" } : {}),
    });
    readers.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách độc giả."));
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  filters.page = 1;
  fetchReaders();
}

function resetFilters() {
  filters.search = "";
  filters.TrangThaiThe = "";
  filters.showDeleted = false;
  filters.page = 1;
  fetchReaders();
}

function changePage(page) {
  filters.page = page;
  fetchReaders();
}

function openLockModal(reader) {
  lockModal.reader = reader;
  lockModal.reason = "";
}

function closeLockModal() {
  if (!lockModal.submitting) lockModal.reader = null;
}

async function confirmLock() {
  if (!lockModal.reader) return;
  lockModal.submitting = true;
  try {
    await userService.lockReader(lockModal.reader._id, { LyDo: lockModal.reason });
    toast.success(`Đã khóa thẻ độc giả ${lockModal.reader.MaDocGia}.`);
    lockModal.reader = null;
    await fetchReaders();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khóa thẻ độc giả."));
  } finally {
    lockModal.submitting = false;
  }
}

async function handleUnlock(reader) {
  busyId.value = reader._id;
  try {
    await userService.unlockReader(reader._id);
    toast.success(`Đã mở khóa thẻ độc giả ${reader.MaDocGia}.`);
    await fetchReaders();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể mở khóa thẻ."));
  } finally {
    busyId.value = "";
  }
}

async function handleUnblacklist(reader) {
  busyId.value = reader._id;
  try {
    await userService.unblacklistReader(reader._id);
    toast.success(`Đã gỡ ${reader.MaDocGia} khỏi danh sách đen và đặt lại vi phạm về 0.`);
    await fetchReaders();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể gỡ khỏi danh sách đen."));
  } finally {
    busyId.value = "";
  }
}

function openDeleteModal(reader) {
  deleteModal.reader = reader;
  deleteModal.error = "";
}

function closeDeleteModal() {
  if (!deleteModal.submitting) deleteModal.reader = null;
}

async function confirmDelete() {
  if (!deleteModal.reader) return;
  deleteModal.submitting = true;
  deleteModal.error = "";
  try {
    await userService.softDeleteReader(deleteModal.reader._id);
    toast.success(`Đã xóa mềm độc giả ${deleteModal.reader.MaDocGia}.`);
    deleteModal.reader = null;
    await fetchReaders();
  } catch (error) {
    const msg = extractErrorMessage(error, "Không thể xóa độc giả.");
    deleteModal.error = msg;
    toast.error(msg);
  } finally {
    deleteModal.submitting = false;
  }
}

async function handleRestore(reader) {
  busyId.value = reader._id;
  try {
    await userService.restoreReader(reader._id);
    toast.success(`Đã khôi phục độc giả ${reader.MaDocGia}.`);
    await fetchReaders();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khôi phục độc giả."));
  } finally {
    busyId.value = "";
  }
}

onMounted(fetchReaders);
</script>
