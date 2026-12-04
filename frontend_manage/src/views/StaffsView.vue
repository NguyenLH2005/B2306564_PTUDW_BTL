<template>
  <div class="d-flex flex-column gap-3">
    <!-- Filter & Add Toolbar -->
    <div class="admin-card p-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-4 col-lg-3">
          <label class="form-label small fw-semibold text-muted mb-1">Tìm kiếm nhân viên</label>
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-light"><i class="fa-solid fa-magnifying-glass"></i></span>
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="MSNV, họ tên, SĐT, chức vụ..."
              @keyup.enter="applyFilters"
            />
          </div>
        </div>

        <div class="col-6 col-md-3 col-lg-2">
          <label class="form-label small fw-semibold text-muted mb-1">Vai trò</label>
          <select v-model="filters.VaiTro" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả vai trò</option>
            <option value="ADMIN">ADMIN</option>
            <option value="STAFF">STAFF</option>
          </select>
        </div>

        <div class="col-6 col-md-3 col-lg-2">
          <label class="form-label small fw-semibold text-muted mb-1">Trạng thái</label>
          <select v-model="filters.TrangThaiThe" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả trạng thái</option>
            <option value="HoatDong">Hoạt động</option>
            <option value="Khoa">Đã khóa</option>
          </select>
        </div>

        <div class="col-md-12 col-lg-5 d-flex flex-wrap align-items-center justify-content-lg-end gap-2">
          <div class="form-check form-switch mb-0 me-1">
            <input
              id="showDeletedStaffs"
              v-model="filters.showDeleted"
              class="form-check-input"
              type="checkbox"
              @change="applyFilters"
            />
            <label class="form-check-label small fw-medium" for="showDeletedStaffs">
              Xem đã xóa mềm
            </label>
          </div>

          <button type="button" class="btn btn-sm btn-outline-library" @click="applyFilters">Lọc</button>
          <button type="button" class="btn btn-sm btn-library" @click="openCreateModal">
            <i class="fa-solid fa-user-plus me-1"></i>Thêm nhân viên
          </button>
        </div>
      </div>
    </div>

    <!-- Staff Table -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách nhân viên...</div>
      </div>

      <div v-else-if="staffs.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-user-shield fs-2 d-block mb-2 text-library opacity-50"></i>
        Không tìm thấy nhân viên nào phù hợp.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Chức vụ & Liên hệ</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="staff in staffs" :key="staff._id" :class="{ 'table-secondary opacity-75': staff.DaXoa }">
              <td>
                <div class="d-flex align-items-center gap-2">
                  <img
                    :src="resolveAssetUrl(staff.AnhDaiDien) || DEFAULT_AVATAR"
                    alt="Avatar"
                    class="avatar-circle"
                    @error="onAvatarImgError"
                  />
                  <div>
                    <div class="fw-bold text-dark d-flex align-items-center gap-1">
                      <span>{{ staff.HoTenNV }}</span>
                      <span v-if="isSelf(staff)" class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                        Bạn
                      </span>
                    </div>
                    <div class="small text-muted">
                      <span class="badge bg-library-soft text-library">{{ staff.MSNV }}</span>
                    </div>
                  </div>
                </div>
              </td>

              <td class="small">
                <div class="fw-semibold text-dark">{{ staff.ChucVu || "Thủ thư" }}</div>
                <div class="text-muted">{{ staff.SoDienThoai }} · {{ staff.DiaChi || "Chưa có địa chỉ" }}</div>
              </td>

              <td>
                <span
                  class="badge"
                  :class="(STAFF_ROLE_META[staff.VaiTro] || STAFF_ROLE_META.STAFF).badgeClass"
                >
                  <i :class="(STAFF_ROLE_META[staff.VaiTro] || STAFF_ROLE_META.STAFF).icon" class="me-1"></i>
                  {{ staff.VaiTro }} ({{ (STAFF_ROLE_META[staff.VaiTro] || STAFF_ROLE_META.STAFF).label }})
                </span>
              </td>

              <td>
                <span v-if="staff.DaXoa" class="badge bg-secondary">Đã xóa mềm</span>
                <span
                  v-else
                  class="badge"
                  :class="(CARD_STATUS_META[staff.TrangThaiThe] || CARD_STATUS_META.HoatDong).badgeClass"
                >
                  {{ (CARD_STATUS_META[staff.TrangThaiThe] || CARD_STATUS_META.HoatDong).label }}
                </span>
              </td>

              <td class="text-end">
                <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                  <template v-if="!staff.DaXoa">
                    <button
                      type="button"
                      class="btn btn-sm btn-soft-primary"
                      title="Sửa thông tin"
                      @click="openEditModal(staff)"
                    >
                      <i class="fa-solid fa-pen-to-square"></i>
                    </button>

                    <button
                      type="button"
                      class="btn btn-sm btn-soft-sky"
                      :disabled="isSelf(staff) || busyId === staff._id"
                      :title="isSelf(staff) ? 'Không thể tự đổi vai trò tài khoản đang đăng nhập' : 'Đổi vai trò STAFF/ADMIN'"
                      @click="openRoleModal(staff)"
                    >
                      <i class="fa-solid fa-user-gear me-1"></i>Đổi vai trò
                    </button>

                    <button
                      v-if="staff.TrangThaiThe === 'HoatDong'"
                      type="button"
                      class="btn btn-sm btn-soft-danger"
                      :disabled="isSelf(staff) || busyId === staff._id"
                      :title="isSelf(staff) ? 'Không thể tự khóa tài khoản đang đăng nhập' : 'Khóa tài khoản'"
                      @click="handleLock(staff)"
                    >
                      <i class="fa-solid fa-lock"></i>
                    </button>

                    <button
                      v-else
                      type="button"
                      class="btn btn-sm btn-soft-success"
                      :disabled="busyId === staff._id"
                      title="Mở khóa tài khoản"
                      @click="handleUnlock(staff)"
                    >
                      <i class="fa-solid fa-lock-open"></i>
                    </button>

                    <button
                      type="button"
                      class="btn btn-sm btn-soft-neutral text-danger"
                      :disabled="isSelf(staff) || busyId === staff._id"
                      :title="isSelf(staff) ? 'Không thể tự xóa tài khoản đang đăng nhập' : 'Xóa mềm nhân viên'"
                      @click="openDeleteModal(staff)"
                    >
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </template>

                  <button
                    v-else
                    type="button"
                    class="btn btn-sm btn-soft-success"
                    :disabled="busyId === staff._id"
                    @click="handleRestore(staff)"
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

    <!-- Create / Edit Staff Modal -->
    <div v-if="formModal.show" class="lib-modal-backdrop" @click.self="closeFormModal">
      <div class="lib-modal-dialog" style="max-width: 540px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-user-shield me-2"></i>
            {{ formModal.isEdit ? "Cập nhật nhân viên" : "Thêm nhân viên mới" }}
          </h5>
          <button type="button" class="btn-close" :disabled="formModal.submitting" @click="closeFormModal"></button>
        </div>

        <form class="p-4 modal-body-scroll" @submit.prevent="submitForm">
          <div v-if="formModal.error" class="alert alert-danger py-2 small mb-3">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ formModal.error }}
          </div>

          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label fw-semibold small">
                Họ tên nhân viên <span class="text-danger">*</span>
              </label>
              <input v-model.trim="formModal.HoTenNV" type="text" class="form-control" required />
            </div>

            <div class="col-md-5">
              <label class="form-label fw-semibold small">
                Vai trò <span class="text-danger">*</span>
              </label>
              <select
                v-model="formModal.VaiTro"
                class="form-select"
                :disabled="formModal.isEdit && formModal.editingSelf"
              >
                <option value="STAFF">STAFF (Thủ thư)</option>
                <option value="ADMIN">ADMIN (Quản trị viên)</option>
              </select>
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">
                Số điện thoại <span class="text-danger">*</span>
              </label>
              <input v-model.trim="formModal.SoDienThoai" type="text" class="form-control" required />
            </div>

            <div class="col-md-6">
              <label class="form-label fw-semibold small">Chức vụ</label>
              <input
                v-model.trim="formModal.ChucVu"
                type="text"
                class="form-control"
                placeholder="Ví dụ: Thủ thư / Quản trị viên"
              />
            </div>

            <div class="col-12">
              <label class="form-label fw-semibold small">Địa chỉ</label>
              <input v-model.trim="formModal.DiaChi" type="text" class="form-control" />
            </div>

            <div class="col-12">
              <label class="form-label fw-semibold small">
                {{ formModal.isEdit ? "Mật khẩu mới (để trống nếu không đổi)" : "Mật khẩu" }}
                <span v-if="!formModal.isEdit" class="text-danger">*</span>
              </label>
              <input
                v-model="formModal.Password"
                type="password"
                class="form-control"
                :required="!formModal.isEdit"
                minlength="6"
                placeholder="Tối thiểu 6 ký tự"
              />
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4">
            <button type="button" class="btn btn-light border" :disabled="formModal.submitting" @click="closeFormModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-library" :disabled="formModal.submitting">
              <span v-if="formModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              {{ formModal.isEdit ? "Lưu thay đổi" : "Tạo nhân viên" }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Change Role Modal -->
    <div v-if="roleModal.staff" class="lib-modal-backdrop" @click.self="closeRoleModal">
      <div class="lib-modal-dialog" style="max-width: 420px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-user-gear me-2"></i>Đổi vai trò nhân viên
          </h5>
          <button type="button" class="btn-close" :disabled="roleModal.submitting" @click="closeRoleModal"></button>
        </div>

        <form class="p-4" @submit.prevent="submitRoleChange">
          <p class="small mb-3">
            Nhân viên: <strong>{{ roleModal.staff.HoTenNV }}</strong> ({{ roleModal.staff.MSNV }})
          </p>

          <div class="mb-3">
            <label class="form-label fw-semibold small">Vai trò mới</label>
            <select v-model="roleModal.VaiTro" class="form-select">
              <option value="STAFF">STAFF — Thủ thư</option>
              <option value="ADMIN">ADMIN — Quản trị viên</option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">Chức vụ hiển thị</label>
            <input v-model.trim="roleModal.ChucVu" type="text" class="form-control" />
          </div>

          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-light border" :disabled="roleModal.submitting" @click="closeRoleModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-library" :disabled="roleModal.submitting">
              <span v-if="roleModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              Cập nhật vai trò
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Soft Delete Staff Modal -->
    <div v-if="deleteModal.staff" class="lib-modal-backdrop" @click.self="closeDeleteModal">
      <div class="lib-modal-dialog" style="max-width: 440px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-trash-can me-2"></i>Xác nhận xóa nhân viên
          </h5>
          <button type="button" class="btn-close" :disabled="deleteModal.submitting" @click="closeDeleteModal"></button>
        </div>
        <div class="p-4">
          <p class="mb-0">
            Bạn có chắc muốn xóa mềm tài khoản nhân viên <strong>{{ deleteModal.staff.HoTenNV }}</strong> ({{ deleteModal.staff.MSNV }})?
          </p>
        </div>
        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" :disabled="deleteModal.submitting" @click="closeDeleteModal">
            Hủy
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
  STAFF_ROLE_META,
  extractErrorMessage,
  onAvatarImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const authStore = useAuthStore();
const toast = useToast();

const loading = ref(false);
const staffs = ref([]);
const pagination = ref(null);
const busyId = ref("");

const filters = reactive({
  search: "",
  VaiTro: "",
  TrangThaiThe: "",
  showDeleted: false,
  page: 1,
});

const formModal = reactive({
  show: false,
  isEdit: false,
  editingSelf: false,
  id: "",
  HoTenNV: "",
  VaiTro: "STAFF",
  SoDienThoai: "",
  ChucVu: "Thủ thư",
  DiaChi: "",
  Password: "",
  submitting: false,
  error: "",
});

const roleModal = reactive({
  staff: null,
  VaiTro: "STAFF",
  ChucVu: "",
  submitting: false,
});

const deleteModal = reactive({
  staff: null,
  submitting: false,
});

function isSelf(staff) {
  const me = authStore.state.user;
  if (!me || !staff) return false;
  return staff._id === me._id || staff.MSNV === me.MSNV;
}

async function fetchStaffs() {
  loading.value = true;
  try {
    const res = await userService.listStaffs({
      page: filters.page,
      limit: 15,
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.VaiTro ? { VaiTro: filters.VaiTro } : {}),
      ...(filters.TrangThaiThe ? { TrangThaiThe: filters.TrangThaiThe } : {}),
      ...(filters.showDeleted ? { includeDeleted: "true" } : {}),
    });
    staffs.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách nhân viên."));
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  filters.page = 1;
  fetchStaffs();
}

function changePage(page) {
  filters.page = page;
  fetchStaffs();
}

function openCreateModal() {
  formModal.show = true;
  formModal.isEdit = false;
  formModal.editingSelf = false;
  formModal.id = "";
  formModal.HoTenNV = "";
  formModal.VaiTro = "STAFF";
  formModal.SoDienThoai = "";
  formModal.ChucVu = "Thủ thư";
  formModal.DiaChi = "";
  formModal.Password = "";
  formModal.error = "";
}

function openEditModal(staff) {
  formModal.show = true;
  formModal.isEdit = true;
  formModal.editingSelf = isSelf(staff);
  formModal.id = staff._id;
  formModal.HoTenNV = staff.HoTenNV || "";
  formModal.VaiTro = staff.VaiTro || "STAFF";
  formModal.SoDienThoai = staff.SoDienThoai || "";
  formModal.ChucVu = staff.ChucVu || "";
  formModal.DiaChi = staff.DiaChi || "";
  formModal.Password = "";
  formModal.error = "";
}

function closeFormModal() {
  if (!formModal.submitting) formModal.show = false;
}

async function submitForm() {
  formModal.error = "";
  formModal.submitting = true;
  try {
    const payload = {
      HoTenNV: formModal.HoTenNV,
      SoDienThoai: formModal.SoDienThoai,
      ChucVu: formModal.ChucVu || (formModal.VaiTro === "ADMIN" ? "Quản trị viên" : "Thủ thư"),
      DiaChi: formModal.DiaChi,
      VaiTro: formModal.VaiTro,
    };
    if (formModal.Password) {
      payload.Password = formModal.Password;
    }

    if (formModal.isEdit) {
      const res = await userService.updateStaff(formModal.id, payload);
      if (formModal.editingSelf && res?.data) {
        authStore.setUser(res.data);
      }
      toast.success("Cập nhật nhân viên thành công.");
    } else {
      await userService.createStaff(payload);
      toast.success("Thêm nhân viên mới thành công.");
    }
    formModal.show = false;
    await fetchStaffs();
  } catch (error) {
    formModal.error = extractErrorMessage(error, "Không thể lưu thông tin nhân viên.");
  } finally {
    formModal.submitting = false;
  }
}

function openRoleModal(staff) {
  roleModal.staff = staff;
  roleModal.VaiTro = staff.VaiTro === "ADMIN" ? "STAFF" : "ADMIN";
  roleModal.ChucVu = roleModal.VaiTro === "ADMIN" ? "Quản trị viên" : "Thủ thư";
}

function closeRoleModal() {
  if (!roleModal.submitting) roleModal.staff = null;
}

async function submitRoleChange() {
  if (!roleModal.staff) return;
  roleModal.submitting = true;
  try {
    await userService.changeStaffRole(roleModal.staff._id, {
      VaiTro: roleModal.VaiTro,
      ChucVu: roleModal.ChucVu,
    });
    toast.success(`Đã cập nhật vai trò cho ${roleModal.staff.HoTenNV}.`);
    roleModal.staff = null;
    await fetchStaffs();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể đổi vai trò nhân viên."));
  } finally {
    roleModal.submitting = false;
  }
}

async function handleLock(staff) {
  busyId.value = staff._id;
  try {
    await userService.lockStaff(staff._id);
    toast.success(`Đã khóa tài khoản ${staff.MSNV}.`);
    await fetchStaffs();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khóa tài khoản."));
  } finally {
    busyId.value = "";
  }
}

async function handleUnlock(staff) {
  busyId.value = staff._id;
  try {
    await userService.unlockStaff(staff._id);
    toast.success(`Đã mở khóa tài khoản ${staff.MSNV}.`);
    await fetchStaffs();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể mở khóa tài khoản."));
  } finally {
    busyId.value = "";
  }
}

function openDeleteModal(staff) {
  deleteModal.staff = staff;
}

function closeDeleteModal() {
  if (!deleteModal.submitting) deleteModal.staff = null;
}

async function confirmDelete() {
  if (!deleteModal.staff) return;
  deleteModal.submitting = true;
  try {
    await userService.softDeleteStaff(deleteModal.staff._id);
    toast.success(`Đã xóa mềm nhân viên ${deleteModal.staff.MSNV}.`);
    deleteModal.staff = null;
    await fetchStaffs();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể xóa nhân viên."));
  } finally {
    deleteModal.submitting = false;
  }
}

async function handleRestore(staff) {
  busyId.value = staff._id;
  try {
    await userService.restoreStaff(staff._id);
    toast.success(`Đã khôi phục nhân viên ${staff.MSNV}.`);
    await fetchStaffs();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khôi phục nhân viên."));
  } finally {
    busyId.value = "";
  }
}

onMounted(fetchStaffs);
</script>
