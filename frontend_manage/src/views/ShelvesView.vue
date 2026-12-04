<template>
  <div class="d-flex flex-column gap-3">
    <!-- Toolbar -->
    <div class="admin-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2 flex-grow-1" style="max-width: 420px">
        <div class="input-group input-group-sm">
          <span class="input-group-text bg-light"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input
            v-model="search"
            type="text"
            class="form-control"
            placeholder="Tìm theo mã kệ, tên kệ, khu vực..."
            @keyup.enter="applySearch"
          />
          <button type="button" class="btn btn-outline-library" @click="applySearch">Tìm</button>
        </div>
        <button v-if="search" type="button" class="btn btn-sm btn-light border" @click="resetSearch">
          Xóa lọc
        </button>
      </div>

      <button type="button" class="btn btn-sm btn-library" @click="openCreateModal">
        <i class="fa-solid fa-plus me-1"></i>Thêm kệ sách
      </button>
    </div>

    <!-- List Table -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách kệ sách...</div>
      </div>

      <div v-else-if="items.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-layer-group fs-2 d-block mb-2 text-library opacity-50"></i>
        Không có kệ sách nào phù hợp.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Mã kệ</th>
              <th>Tên kệ</th>
              <th>Khu vực</th>
              <th class="text-center">Số ngăn</th>
              <th class="text-center">Đầu sách liên kết</th>
              <th class="text-center">Tổng quyển</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item._id">
              <td>
                <span class="badge bg-library-soft text-library">{{ item.MaKe }}</span>
              </td>
              <td class="fw-bold text-dark">{{ item.TenKe }}</td>
              <td class="text-muted">{{ item.KhuVuc || "—" }}</td>
              <td class="text-center tabular-nums">
                <span class="badge bg-light text-dark border">{{ item.SoNgan }} ngăn</span>
              </td>
              <td class="text-center">
                <span class="badge rounded-pill bg-primary-subtle text-primary tabular-nums px-2 py-1">
                  {{ item.SoDauSach ?? 0 }} đầu sách
                </span>
              </td>
              <td class="text-center tabular-nums fw-medium">{{ item.TongSoQuyen ?? 0 }}</td>
              <td class="text-end">
                <div class="d-inline-flex gap-1">
                  <button
                    type="button"
                    class="btn btn-sm btn-soft-primary"
                    title="Chỉnh sửa"
                    @click="openEditModal(item)"
                  >
                    <i class="fa-solid fa-pen-to-square"></i>
                  </button>
                  <button
                    v-if="authStore.isAdmin.value"
                    type="button"
                    class="btn btn-sm btn-soft-danger"
                    title="Xóa kệ sách"
                    @click="openDeleteModal(item)"
                  >
                    <i class="fa-solid fa-trash-can"></i>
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

    <!-- Add/Edit Modal -->
    <div v-if="formModal.show" class="lib-modal-backdrop" @click.self="closeFormModal">
      <div class="lib-modal-dialog" style="max-width: 480px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-layer-group me-2"></i>
            {{ formModal.isEdit ? "Cập nhật Kệ sách" : "Thêm Kệ sách mới" }}
          </h5>
          <button type="button" class="btn-close" :disabled="formModal.submitting" @click="closeFormModal"></button>
        </div>

        <form class="p-4" @submit.prevent="submitForm">
          <div v-if="formModal.error" class="alert alert-danger py-2 small mb-3">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ formModal.error }}
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">
              Tên kệ sách <span class="text-danger">*</span>
            </label>
            <input
              v-model.trim="formModal.TenKe"
              type="text"
              class="form-control"
              required
              placeholder="Ví dụ: Kệ Công nghệ A1"
            />
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">
              Khu vực <span class="text-danger">*</span>
            </label>
            <input
              v-model.trim="formModal.KhuVuc"
              type="text"
              class="form-control"
              required
              placeholder="Ví dụ: Tầng 1 - Khu A"
            />
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">
              Số ngăn <span class="text-danger">*</span>
            </label>
            <input
              v-model.number="formModal.SoNgan"
              type="number"
              class="form-control"
              min="1"
              required
            />
            <div class="form-text">Số ngăn tối thiểu là 1. Nếu giảm số ngăn cần đảm bảo không còn sách ở ngăn bị bỏ.</div>
          </div>

          <div class="d-flex justify-content-end gap-2 pt-2">
            <button type="button" class="btn btn-light border" :disabled="formModal.submitting" @click="closeFormModal">
              Hủy
            </button>
            <button type="submit" class="btn btn-library" :disabled="formModal.submitting">
              <span v-if="formModal.submitting" class="spinner-border spinner-border-sm me-1"></span>
              {{ formModal.isEdit ? "Lưu thay đổi" : "Thêm mới" }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Modal -->
    <div v-if="deleteModal.item" class="lib-modal-backdrop" @click.self="closeDeleteModal">
      <div class="lib-modal-dialog" style="max-width: 460px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-trash-can me-2"></i>Xác nhận xóa Kệ sách
          </h5>
          <button type="button" class="btn-close" :disabled="deleteModal.submitting" @click="closeDeleteModal"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Bạn có chắc muốn xóa kệ sách <strong>"{{ deleteModal.item.TenKe }}"</strong> ({{ deleteModal.item.MaKe }})?
          </p>
          <p v-if="(deleteModal.item.SoDauSach || 0) > 0" class="small text-warning-emphasis mb-2">
            <i class="fa-solid fa-circle-info me-1"></i>
            Lưu ý: Kệ này hiện đang chứa {{ deleteModal.item.SoDauSach }} đầu sách.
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
import shelfService from "@/services/shelf.service";
import { useAuthStore } from "@/stores/auth";
import { extractErrorMessage } from "@/utils/format";
import { useToast } from "@/utils/toast";

const authStore = useAuthStore();
const toast = useToast();

const loading = ref(false);
const items = ref([]);
const pagination = ref(null);
const search = ref("");
const page = ref(1);

const formModal = reactive({
  show: false,
  isEdit: false,
  id: "",
  TenKe: "",
  KhuVuc: "",
  SoNgan: 4,
  submitting: false,
  error: "",
});

const deleteModal = reactive({
  item: null,
  submitting: false,
  error: "",
});

async function fetchList() {
  loading.value = true;
  try {
    const res = await shelfService.list({
      page: page.value,
      limit: 15,
      ...(search.value.trim() ? { search: search.value.trim() } : {}),
    });
    items.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách kệ sách."));
  } finally {
    loading.value = false;
  }
}

function applySearch() {
  page.value = 1;
  fetchList();
}

function resetSearch() {
  search.value = "";
  page.value = 1;
  fetchList();
}

function changePage(nextPage) {
  page.value = nextPage;
  fetchList();
}

function openCreateModal() {
  formModal.show = true;
  formModal.isEdit = false;
  formModal.id = "";
  formModal.TenKe = "";
  formModal.KhuVuc = "";
  formModal.SoNgan = 4;
  formModal.error = "";
}

function openEditModal(item) {
  formModal.show = true;
  formModal.isEdit = true;
  formModal.id = item._id;
  formModal.TenKe = item.TenKe || "";
  formModal.KhuVuc = item.KhuVuc || "";
  formModal.SoNgan = item.SoNgan || 1;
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
      TenKe: formModal.TenKe,
      KhuVuc: formModal.KhuVuc,
      SoNgan: Number(formModal.SoNgan),
    };
    if (formModal.isEdit) {
      await shelfService.update(formModal.id, payload);
      toast.success("Cập nhật kệ sách thành công.");
    } else {
      await shelfService.create(payload);
      toast.success("Thêm kệ sách thành công.");
    }
    formModal.show = false;
    await fetchList();
  } catch (error) {
    formModal.error = extractErrorMessage(error, "Không thể lưu kệ sách.");
  } finally {
    formModal.submitting = false;
  }
}

function openDeleteModal(item) {
  deleteModal.item = item;
  deleteModal.error = "";
}

function closeDeleteModal() {
  if (!deleteModal.submitting) deleteModal.item = null;
}

async function confirmDelete() {
  if (!deleteModal.item) return;
  deleteModal.submitting = true;
  deleteModal.error = "";
  try {
    await shelfService.remove(deleteModal.item._id);
    toast.success(`Đã xóa kệ sách "${deleteModal.item.TenKe}".`);
    deleteModal.item = null;
    await fetchList();
  } catch (error) {
    const msg = extractErrorMessage(error, "Không thể xóa kệ sách.");
    deleteModal.error = msg;
    toast.error(msg);
  } finally {
    deleteModal.submitting = false;
  }
}

onMounted(fetchList);
</script>
