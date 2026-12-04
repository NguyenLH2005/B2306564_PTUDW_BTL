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
            placeholder="Tìm theo mã thể loại, tên, mô tả..."
            @keyup.enter="applySearch"
          />
          <button type="button" class="btn btn-outline-library" @click="applySearch">Tìm</button>
        </div>
        <button v-if="search" type="button" class="btn btn-sm btn-light border" @click="resetSearch">
          Xóa lọc
        </button>
      </div>

      <button type="button" class="btn btn-sm btn-library" @click="openCreateModal">
        <i class="fa-solid fa-plus me-1"></i>Thêm thể loại
      </button>
    </div>

    <!-- List Table -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách thể loại...</div>
      </div>

      <div v-else-if="items.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-tags fs-2 d-block mb-2 text-library opacity-50"></i>
        Không có thể loại sách nào phù hợp.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Mã thể loại</th>
              <th>Tên thể loại</th>
              <th>Mô tả</th>
              <th class="text-center">Đầu sách liên kết</th>
              <th class="text-center">Tổng quyển</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item._id">
              <td>
                <span class="badge bg-library-soft text-library">{{ item.MaTheLoai }}</span>
              </td>
              <td class="fw-bold text-dark">{{ item.TenTheLoai }}</td>
              <td class="text-muted">{{ item.MoTa || "—" }}</td>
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
                    title="Xóa thể loại"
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
            <i class="fa-solid fa-tags me-2"></i>
            {{ formModal.isEdit ? "Cập nhật Thể loại" : "Thêm Thể loại mới" }}
          </h5>
          <button type="button" class="btn-close" :disabled="formModal.submitting" @click="closeFormModal"></button>
        </div>

        <form class="p-4" @submit.prevent="submitForm">
          <div v-if="formModal.error" class="alert alert-danger py-2 small mb-3">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ formModal.error }}
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">
              Tên thể loại <span class="text-danger">*</span>
            </label>
            <input
              v-model.trim="formModal.TenTheLoai"
              type="text"
              class="form-control"
              required
              placeholder="Ví dụ: Công nghệ thông tin"
            />
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold small">Mô tả</label>
            <textarea
              v-model.trim="formModal.MoTa"
              class="form-control"
              rows="3"
              placeholder="Mô tả ngắn gọn về thể loại này"
            ></textarea>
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
            <i class="fa-solid fa-trash-can me-2"></i>Xác nhận xóa Thể loại
          </h5>
          <button type="button" class="btn-close" :disabled="deleteModal.submitting" @click="closeDeleteModal"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Bạn có chắc muốn xóa thể loại <strong>"{{ deleteModal.item.TenTheLoai }}"</strong> ({{ deleteModal.item.MaTheLoai }})?
          </p>
          <p v-if="(deleteModal.item.SoDauSach || 0) > 0" class="small text-warning-emphasis mb-2">
            <i class="fa-solid fa-circle-info me-1"></i>
            Lưu ý: Thể loại này hiện có {{ deleteModal.item.SoDauSach }} đầu sách đang tham chiếu.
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
import categoryService from "@/services/category.service";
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
  TenTheLoai: "",
  MoTa: "",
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
    const res = await categoryService.list({
      page: page.value,
      limit: 15,
      ...(search.value.trim() ? { search: search.value.trim() } : {}),
    });
    items.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách thể loại."));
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
  formModal.TenTheLoai = "";
  formModal.MoTa = "";
  formModal.error = "";
}

function openEditModal(item) {
  formModal.show = true;
  formModal.isEdit = true;
  formModal.id = item._id;
  formModal.TenTheLoai = item.TenTheLoai || "";
  formModal.MoTa = item.MoTa || "";
  formModal.error = "";
}

function closeFormModal() {
  if (!formModal.submitting) formModal.show = false;
}

async function submitForm() {
  formModal.error = "";
  formModal.submitting = true;
  try {
    const payload = { TenTheLoai: formModal.TenTheLoai, MoTa: formModal.MoTa };
    if (formModal.isEdit) {
      await categoryService.update(formModal.id, payload);
      toast.success("Cập nhật thể loại thành công.");
    } else {
      await categoryService.create(payload);
      toast.success("Thêm thể loại thành công.");
    }
    formModal.show = false;
    await fetchList();
  } catch (error) {
    formModal.error = extractErrorMessage(error, "Không thể lưu thể loại.");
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
    await categoryService.remove(deleteModal.item._id);
    toast.success(`Đã xóa thể loại "${deleteModal.item.TenTheLoai}".`);
    deleteModal.item = null;
    await fetchList();
  } catch (error) {
    const msg = extractErrorMessage(error, "Không thể xóa thể loại.");
    deleteModal.error = msg;
    toast.error(msg);
  } finally {
    deleteModal.submitting = false;
  }
}

onMounted(fetchList);
</script>
