<template>
  <div class="d-flex flex-column gap-3">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <router-link to="/readers" class="btn btn-sm btn-light border">
        <i class="fa-solid fa-arrow-left me-1"></i>Quay lại danh sách độc giả
      </router-link>

      <div v-if="reader" class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-soft-primary" @click="openEditModal">
          <i class="fa-solid fa-pen-to-square me-1"></i>Sửa thông tin
        </button>

        <template v-if="!reader.DaXoa">
          <button
            v-if="reader.TrangThaiThe === 'HoatDong'"
            type="button"
            class="btn btn-sm btn-soft-danger"
            @click="lockModal.show = true"
          >
            <i class="fa-solid fa-lock me-1"></i>Khóa thẻ
          </button>

          <button
            v-if="reader.TrangThaiThe === 'Khoa'"
            type="button"
            class="btn btn-sm btn-soft-success"
            :disabled="actionLoading"
            @click="handleUnlock"
          >
            <i class="fa-solid fa-lock-open me-1"></i>Mở khóa thẻ
          </button>

          <button
            v-if="authStore.isAdmin.value && reader.TrangThaiThe === 'DanhSachDen'"
            type="button"
            class="btn btn-sm btn-soft-warning"
            :disabled="actionLoading"
            @click="handleUnblacklist"
          >
            <i class="fa-solid fa-user-check me-1"></i>Gỡ danh sách đen (reset vi phạm)
          </button>

          <button
            v-if="authStore.isAdmin.value"
            type="button"
            class="btn btn-sm btn-soft-danger"
            @click="deleteModal.show = true; deleteModal.error = ''"
          >
            <i class="fa-solid fa-trash-can me-1"></i>Xóa mềm
          </button>
        </template>

        <button
          v-else-if="authStore.isAdmin.value"
          type="button"
          class="btn btn-sm btn-soft-success"
          :disabled="actionLoading"
          @click="handleRestore"
        >
          <i class="fa-solid fa-rotate-left me-1"></i>Khôi phục độc giả
        </button>
      </div>
    </div>

    <div v-if="loading" class="admin-card p-5 text-center">
      <div class="spinner-border text-library"></div>
      <div class="small text-muted mt-2">Đang tải hồ sơ độc giả...</div>
    </div>

    <div v-else-if="loadError" class="alert alert-danger">
      <i class="fa-solid fa-circle-exclamation me-1"></i>{{ loadError }}
    </div>

    <template v-else-if="reader">
      <!-- Profile & Stats -->
      <div class="row g-3">
        <div class="col-lg-5">
          <div class="admin-card p-4 h-100">
            <div class="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
              <img
                :src="resolveAssetUrl(reader.AnhDaiDien) || DEFAULT_AVATAR"
                alt="Avatar"
                class="avatar-circle-lg"
                @error="onAvatarImgError"
              />
              <div class="min-w-0">
                <h4 class="fw-bold mb-1 text-dark">{{ reader.HoLot }} {{ reader.Ten }}</h4>
                <div class="d-flex flex-wrap align-items-center gap-2">
                  <span class="badge bg-library-soft text-library">{{ reader.MaDocGia }}</span>
                  <span
                    class="badge"
                    :class="(CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).badgeClass"
                  >
                    {{ (CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).label }}
                  </span>
                  <span v-if="reader.DaXoa" class="badge bg-secondary">Đã xóa mềm</span>
                </div>
              </div>
            </div>

            <div class="row g-2 small">
              <div class="col-5 text-muted">Số điện thoại:</div>
              <div class="col-7 fw-semibold text-dark">{{ reader.DienThoai }}</div>

              <div class="col-5 text-muted">Email:</div>
              <div class="col-7">{{ reader.Email || "—" }}</div>

              <div class="col-5 text-muted">Giới tính:</div>
              <div class="col-7">{{ GENDER_LABELS[reader.Phai] || reader.Phai }}</div>

              <div class="col-5 text-muted">Ngày sinh:</div>
              <div class="col-7">{{ formatDate(reader.NgaySinh) }}</div>

              <div class="col-5 text-muted">Địa chỉ:</div>
              <div class="col-7">{{ reader.DiaChi || "—" }}</div>

              <div class="col-5 text-muted">Số lần vi phạm:</div>
              <div class="col-7">
                <span
                  class="badge rounded-pill"
                  :class="(reader.SoLanViPham || 0) >= 3 ? 'bg-danger' : (reader.SoLanViPham || 0) > 0 ? 'bg-warning text-dark' : 'bg-success-subtle text-success'"
                >
                  {{ reader.SoLanViPham || 0 }} / 3 lần
                </span>
              </div>

              <div class="col-5 text-muted">Ngày lập thẻ:</div>
              <div class="col-7">{{ formatDate(reader.CreatedAt) }}</div>
            </div>
          </div>
        </div>

        <div class="col-lg-7">
          <div class="row g-3 h-100">
            <div class="col-sm-6">
              <StatCard
                title="Tổng lượt mượn"
                :value="stats.totalBorrows || 0"
                subtitle="Tất cả phiếu đã tạo"
                icon="fa-solid fa-book-bookmark"
                icon-bg="#eaf3fb"
                icon-color="#0f4c81"
              />
            </div>
            <div class="col-sm-6">
              <StatCard
                title="Phiếu đang giữ chỗ"
                :value="`${stats.activeBorrows || 0} / 5`"
                subtitle="Chờ duyệt, đã duyệt, đang mượn"
                icon="fa-solid fa-hand-holding-heart"
                icon-bg="#e0f2fe"
                icon-color="#0369a1"
              />
            </div>
            <div class="col-sm-6">
              <StatCard
                title="Phiếu đang quá hạn"
                :value="stats.overdueBorrows || 0"
                subtitle="Cần nhắc thu hồi ngay"
                :value-class="(stats.overdueBorrows || 0) > 0 ? 'text-danger' : 'text-dark'"
                icon="fa-solid fa-clock"
                icon-bg="#ffe4e6"
                icon-color="#be123c"
              />
            </div>
            <div class="col-sm-6">
              <StatCard
                title="Tiền phạt chưa đóng"
                :value="formatCurrency(stats.unpaidFinesTotal || 0)"
                subtitle="Cần thanh toán tại quầy"
                :value-class="(stats.unpaidFinesTotal || 0) > 0 ? 'text-danger' : 'text-success'"
                icon="fa-solid fa-coins"
                icon-bg="#fef3c7"
                icon-color="#d97706"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Borrow History -->
      <div class="admin-card overflow-hidden">
        <div class="px-4 py-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h6 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-clock-rotate-left me-2"></i>Lịch sử mượn – trả sách ({{ borrowHistory.length }})
          </h6>
          <router-link :to="`/borrows?search=${reader.MaDocGia}`" class="btn btn-sm btn-outline-library">
            Xử lý tại Quản lý Mượn – Trả <i class="fa-solid fa-arrow-right ms-1"></i>
          </router-link>
        </div>

        <div v-if="borrowHistory.length === 0" class="p-4 text-center text-muted small">
          Độc giả chưa có lịch sử mượn sách nào.
        </div>

        <div v-else class="table-responsive">
          <table class="table admin-table align-middle">
            <thead>
              <tr>
                <th>Sách</th>
                <th>Ngày đăng ký</th>
                <th>Ngày mượn / Hạn trả</th>
                <th>Ngày trả</th>
                <th>Trạng thái</th>
                <th>Tiền phạt</th>
                <th class="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in borrowHistory" :key="b._id">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img
                      :src="resolveAssetUrl(b.Sach?.HinhAnh) || DEFAULT_BOOK_COVER"
                      alt="Bìa"
                      class="book-thumb-sm"
                      style="width: 34px; height: 48px"
                      @error="onBookImgError"
                    />
                    <div>
                      <div class="fw-semibold text-dark">{{ b.Sach?.TenSach || b.MaSach }}</div>
                      <div class="small text-muted">{{ b.MaSach }}</div>
                    </div>
                  </div>
                </td>
                <td class="small">{{ formatDate(b.NgayDangKy) }}</td>
                <td class="small">
                  <div>Mượn: {{ formatDate(b.NgayMuon) }}</div>
                  <div>Hạn trả: {{ formatDate(b.HanTra) }}</div>
                </td>
                <td class="small">{{ formatDate(b.NgayTra) }}</td>
                <td>
                  <span
                    class="badge-status"
                    :class="(BORROW_STATUS_META[b.TrangThai] || BORROW_STATUS_META.ChoDuyet).badgeClass"
                  >
                    {{ (BORROW_STATUS_META[b.TrangThai] || BORROW_STATUS_META.ChoDuyet).label }}
                  </span>
                </td>
                <td class="small">
                  <template v-if="b.TienPhat > 0">
                    <div class="fw-bold tabular-nums">{{ formatCurrency(b.TienPhat) }}</div>
                    <span class="badge" :class="(FINE_STATUS_META[b.TrangThaiPhat] || FINE_STATUS_META.KhongPhat).badgeClass">
                      {{ (FINE_STATUS_META[b.TrangThaiPhat] || FINE_STATUS_META.KhongPhat).label }}
                    </span>
                  </template>
                  <span v-else class="text-muted">—</span>
                </td>
                <td class="text-end">
                  <button
                    type="button"
                    class="btn btn-sm btn-soft-neutral"
                    @click="openBorrowDetail(b)"
                  >
                    <i class="fa-regular fa-eye"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Edit Reader Modal -->
    <div v-if="editModal.show" class="lib-modal-backdrop" @click.self="closeEditModal">
      <div class="lib-modal-dialog" style="max-width: 560px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-user-pen me-2"></i>Cập nhật thông tin độc giả
          </h5>
          <button type="button" class="btn-close" :disabled="editModal.submitting" @click="closeEditModal"></button>
        </div>

        <form class="p-4 modal-body-scroll" @submit.prevent="submitEdit">
          <div v-if="editModal.error" class="alert alert-danger py-2 small mb-3">{{ editModal.error }}</div>
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label fw-semibold small">Họ lót <span class="text-danger">*</span></label>
              <input v-model.trim="editModal.HoLot" type="text" class="form-control" required />
            </div>
            <div class="col-md-5">
              <label class="form-label fw-semibold small">Tên <span class="text-danger">*</span></label>
              <input v-model.trim="editModal.Ten" type="text" class="form-control" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold small">Số điện thoại <span class="text-danger">*</span></label>
              <input v-model.trim="editModal.DienThoai" type="text" class="form-control" required />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold small">Email</label>
              <input v-model.trim="editModal.Email" type="email" class="form-control" />
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold small">Giới tính</label>
              <select v-model="editModal.Phai" class="form-select">
                <option value="Nam">Nam</option>
                <option value="Nu">Nữ</option>
                <option value="Khac">Khác</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold small">Ngày sinh</label>
              <input v-model="editModal.NgaySinh" type="date" class="form-control" />
            </div>
            <div class="col-12">
              <label class="form-label fw-semibold small">Địa chỉ</label>
              <input v-model.trim="editModal.DiaChi" type="text" class="form-control" />
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4">
            <button type="button" class="btn btn-light border" :disabled="editModal.submitting" @click="closeEditModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-library" :disabled="editModal.submitting">
              <span v-if="editModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Lock Modal -->
    <div v-if="lockModal.show" class="lib-modal-backdrop" @click.self="lockModal.show = false">
      <div class="lib-modal-dialog" style="max-width: 440px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger"><i class="fa-solid fa-lock me-2"></i>Khóa thẻ độc giả</h5>
          <button type="button" class="btn-close" @click="lockModal.show = false"></button>
        </div>
        <form class="p-4" @submit.prevent="confirmLock">
          <div class="mb-3">
            <label class="form-label fw-semibold small">Lý do khóa thẻ (tùy chọn)</label>
            <textarea v-model.trim="lockModal.reason" class="form-control" rows="2" placeholder="Nhập lý do khóa..."></textarea>
          </div>
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-light border" @click="lockModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-danger" :disabled="actionLoading">Xác nhận khóa</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Modal -->
    <div v-if="deleteModal.show" class="lib-modal-backdrop" @click.self="deleteModal.show = false">
      <div class="lib-modal-dialog" style="max-width: 460px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger"><i class="fa-solid fa-trash-can me-2"></i>Xóa mềm độc giả</h5>
          <button type="button" class="btn-close" @click="deleteModal.show = false"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Xác nhận xóa mềm độc giả <strong>{{ reader?.HoLot }} {{ reader?.Ten }}</strong> ({{ reader?.MaDocGia }})?
          </p>
          <div v-if="deleteModal.error" class="alert alert-danger py-2 small mb-0">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ deleteModal.error }}
          </div>
        </div>
        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" @click="deleteModal.show = false">Đóng</button>
          <button type="button" class="btn btn-danger" :disabled="actionLoading" @click="confirmDelete">Xác nhận xóa</button>
        </div>
      </div>
    </div>

    <!-- Borrow Detail Modal -->
    <BorrowDetailModal
      :show="borrowDetailModal.show"
      :borrow="borrowDetailModal.borrow"
      @close="borrowDetailModal.show = false"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import StatCard from "@/components/StatCard.vue";
import BorrowDetailModal from "@/components/BorrowDetailModal.vue";
import userService from "@/services/user.service";
import { useAuthStore } from "@/stores/auth";
import {
  BORROW_STATUS_META,
  CARD_STATUS_META,
  DEFAULT_AVATAR,
  DEFAULT_BOOK_COVER,
  FINE_STATUS_META,
  GENDER_LABELS,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateInput,
  onAvatarImgError,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const route = useRoute();
const authStore = useAuthStore();
const toast = useToast();

const loading = ref(true);
const loadError = ref("");
const actionLoading = ref(false);

const reader = ref(null);
const borrowHistory = ref([]);
const stats = ref({});

const editModal = reactive({
  show: false,
  submitting: false,
  error: "",
  HoLot: "",
  Ten: "",
  DienThoai: "",
  Email: "",
  Phai: "Khac",
  NgaySinh: "",
  DiaChi: "",
});

const lockModal = reactive({ show: false, reason: "" });
const deleteModal = reactive({ show: false, error: "" });
const borrowDetailModal = reactive({ show: false, borrow: null });

async function fetchDetail() {
  loading.value = true;
  loadError.value = "";
  try {
    const res = await userService.getReaderDetail(route.params.id);
    reader.value = res?.data?.reader || null;
    borrowHistory.value = res?.data?.borrowHistory || [];
    stats.value = res?.data?.stats || {};
  } catch (error) {
    loadError.value = extractErrorMessage(error, "Không thể tải thông tin độc giả.");
  } finally {
    loading.value = false;
  }
}

function openEditModal() {
  if (!reader.value) return;
  editModal.HoLot = reader.value.HoLot || "";
  editModal.Ten = reader.value.Ten || "";
  editModal.DienThoai = reader.value.DienThoai || "";
  editModal.Email = reader.value.Email || "";
  editModal.Phai = reader.value.Phai || "Khac";
  editModal.NgaySinh = formatDateInput(reader.value.NgaySinh);
  editModal.DiaChi = reader.value.DiaChi || "";
  editModal.error = "";
  editModal.show = true;
}

function closeEditModal() {
  if (!editModal.submitting) editModal.show = false;
}

async function submitEdit() {
  editModal.error = "";
  editModal.submitting = true;
  try {
    await userService.updateReader(reader.value._id, {
      HoLot: editModal.HoLot,
      Ten: editModal.Ten,
      DienThoai: editModal.DienThoai,
      Email: editModal.Email,
      Phai: editModal.Phai,
      NgaySinh: editModal.NgaySinh || null,
      DiaChi: editModal.DiaChi,
    });
    toast.success("Cập nhật thông tin độc giả thành công.");
    editModal.show = false;
    await fetchDetail();
  } catch (error) {
    editModal.error = extractErrorMessage(error, "Không thể cập nhật thông tin.");
  } finally {
    editModal.submitting = false;
  }
}

async function confirmLock() {
  actionLoading.value = true;
  try {
    await userService.lockReader(reader.value._id, { LyDo: lockModal.reason });
    toast.success("Đã khóa thẻ độc giả.");
    lockModal.show = false;
    await fetchDetail();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khóa thẻ."));
  } finally {
    actionLoading.value = false;
  }
}

async function handleUnlock() {
  actionLoading.value = true;
  try {
    await userService.unlockReader(reader.value._id);
    toast.success("Đã mở khóa thẻ độc giả.");
    await fetchDetail();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể mở khóa thẻ."));
  } finally {
    actionLoading.value = false;
  }
}

async function handleUnblacklist() {
  actionLoading.value = true;
  try {
    await userService.unblacklistReader(reader.value._id);
    toast.success("Đã gỡ độc giả khỏi danh sách đen và đặt lại vi phạm về 0.");
    await fetchDetail();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể gỡ khỏi danh sách đen."));
  } finally {
    actionLoading.value = false;
  }
}

async function confirmDelete() {
  actionLoading.value = true;
  deleteModal.error = "";
  try {
    await userService.softDeleteReader(reader.value._id);
    toast.success("Đã xóa mềm độc giả.");
    deleteModal.show = false;
    await fetchDetail();
  } catch (error) {
    const msg = extractErrorMessage(error, "Không thể xóa độc giả.");
    deleteModal.error = msg;
    toast.error(msg);
  } finally {
    actionLoading.value = false;
  }
}

async function handleRestore() {
  actionLoading.value = true;
  try {
    await userService.restoreReader(reader.value._id);
    toast.success("Đã khôi phục độc giả.");
    await fetchDetail();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khôi phục độc giả."));
  } finally {
    actionLoading.value = false;
  }
}

function openBorrowDetail(b) {
  borrowDetailModal.borrow = {
    ...b,
    DocGia: reader.value,
  };
  borrowDetailModal.show = true;
}

onMounted(fetchDetail);
</script>
