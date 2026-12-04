<template>
  <div class="d-flex flex-column gap-3">
    <!-- Filter Bar -->
    <div class="admin-card p-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-4 col-lg-3">
          <label class="form-label small fw-semibold text-muted mb-1">Tìm kiếm sách</label>
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-light"><i class="fa-solid fa-magnifying-glass"></i></span>
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Mã sách, tên sách, tác giả..."
              @keyup.enter="applyFilters"
            />
          </div>
        </div>

        <div class="col-6 col-md-4 col-lg-2">
          <label class="form-label small fw-semibold text-muted mb-1">Nhà xuất bản</label>
          <select v-model="filters.MaNXB" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả NXB</option>
            <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
              {{ pub.TenNXB }}
            </option>
          </select>
        </div>

        <div class="col-6 col-md-4 col-lg-2">
          <label class="form-label small fw-semibold text-muted mb-1">Thể loại</label>
          <select v-model="filters.MaTheLoai" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả thể loại</option>
            <option v-for="cat in categories" :key="cat.MaTheLoai" :value="cat.MaTheLoai">
              {{ cat.TenTheLoai }}
            </option>
          </select>
        </div>

        <div class="col-6 col-md-4 col-lg-2">
          <label class="form-label small fw-semibold text-muted mb-1">Kệ sách</label>
          <select v-model="filters.MaKe" class="form-select form-select-sm" @change="applyFilters">
            <option value="">Tất cả kệ</option>
            <option v-for="sh in shelves" :key="sh.MaKe" :value="sh.MaKe">
              {{ sh.TenKe }} ({{ sh.MaKe }})
            </option>
          </select>
        </div>

        <div class="col-6 col-md-4 col-lg-3 d-flex flex-wrap align-items-center justify-content-lg-end gap-2">
          <div class="form-check form-switch mb-0 me-1">
            <input
              id="includeDeletedBooks"
              v-model="filters.showDeleted"
              class="form-check-input"
              type="checkbox"
              @change="applyFilters"
            />
            <label class="form-check-label small fw-medium" for="includeDeletedBooks">
              Xem sách đã xóa mềm
            </label>
          </div>

          <router-link to="/books/new" class="btn btn-sm btn-library">
            <i class="fa-solid fa-plus me-1"></i>Thêm sách
          </router-link>
        </div>
      </div>

      <!-- Secondary quick chips -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2 pt-2 border-top">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <span class="small text-muted">Tình trạng kho:</span>
          <button
            type="button"
            class="btn btn-sm py-0 px-2 rounded-pill"
            :class="filters.availableOnly === '' ? 'btn-soft-primary' : 'btn-light border'"
            @click="filters.availableOnly = ''; applyFilters()"
          >
            Tất cả
          </button>
          <button
            type="button"
            class="btn btn-sm py-0 px-2 rounded-pill"
            :class="filters.availableOnly === 'true' ? 'btn-soft-success' : 'btn-light border'"
            @click="filters.availableOnly = 'true'; applyFilters()"
          >
            Còn sách
          </button>
          <button
            type="button"
            class="btn btn-sm py-0 px-2 rounded-pill"
            :class="filters.availableOnly === 'false' ? 'btn-soft-warning' : 'btn-light border'"
            @click="filters.availableOnly = 'false'; applyFilters()"
          >
            Hết hàng
          </button>
        </div>

        <div class="d-flex align-items-center gap-2">
          <button type="button" class="btn btn-sm btn-outline-library" @click="applyFilters">
            <i class="fa-solid fa-filter me-1"></i>Lọc
          </button>
          <button type="button" class="btn btn-sm btn-light border" @click="resetFilters">
            Đặt lại
          </button>
        </div>
      </div>
    </div>

    <!-- Table Card -->
    <div class="admin-card overflow-hidden">
      <div v-if="loading" class="p-5 text-center">
        <div class="spinner-border text-library"></div>
        <div class="small text-muted mt-2">Đang tải danh sách sách...</div>
      </div>

      <div v-else-if="books.length === 0" class="p-5 text-center text-muted">
        <i class="fa-solid fa-book-open fs-2 d-block mb-2 text-library opacity-50"></i>
        Không tìm thấy đầu sách phù hợp với bộ lọc.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table align-middle">
          <thead>
            <tr>
              <th>Sách</th>
              <th>NXB / Thể loại</th>
              <th>Vị trí kệ</th>
              <th class="text-end">Đơn giá</th>
              <th class="text-center">Tồn kho</th>
              <th class="text-center">Trạng thái</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="book in books" :key="book._id" :class="{ 'table-secondary opacity-75': book.DaXoa }">
              <td>
                <div class="d-flex align-items-center gap-3">
                  <img
                    :src="resolveAssetUrl(book.HinhAnh) || DEFAULT_BOOK_COVER"
                    alt="Bìa sách"
                    class="book-thumb-sm"
                    @error="onBookImgError"
                  />
                  <div class="min-w-0">
                    <div class="fw-bold text-dark text-truncate" style="max-width: 260px">
                      {{ book.TenSach }}
                    </div>
                    <div class="small text-muted">
                      <span class="badge bg-library-soft text-library me-1">{{ book.MaSach }}</span>
                      <span>{{ book.NguonGoc || "Chưa rõ tác giả" }}</span>
                      <span v-if="book.NamXuatBan"> · {{ book.NamXuatBan }}</span>
                    </div>
                  </div>
                </div>
              </td>

              <td>
                <div class="small fw-medium text-dark">{{ book.TheLoai?.TenTheLoai || book.MaTheLoai }}</div>
                <div class="small text-muted">{{ book.NhaXuatBan?.TenNXB || book.MaNXB }}</div>
              </td>

              <td>
                <div class="small fw-medium text-dark">
                  {{ book.KeSach?.TenKe || book.MaKe }}
                </div>
                <div class="small text-muted">
                  Ngăn {{ book.ViTriNgan }}
                  <span v-if="book.KeSach?.KhuVuc"> · {{ book.KeSach.KhuVuc }}</span>
                </div>
              </td>

              <td class="text-end fw-semibold tabular-nums">{{ formatCurrency(book.DonGia) }}</td>

              <td class="text-center">
                <span
                  class="badge rounded-pill px-2 py-1 tabular-nums"
                  :class="book.SoQuyenConLai > 0 ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle'"
                >
                  {{ book.SoQuyenConLai }} / {{ book.SoQuyen }}
                </span>
              </td>

              <td class="text-center">
                <span v-if="book.DaXoa" class="badge bg-secondary">Đã xóa mềm</span>
                <span v-else-if="book.SoQuyenConLai > 0" class="badge bg-primary-subtle text-primary">Đang phục vụ</span>
                <span v-else class="badge bg-warning-subtle text-warning-emphasis">Hết bản rảnh</span>
              </td>

              <td class="text-end">
                <div class="d-inline-flex gap-1">
                  <router-link
                    :to="`/books/${book.MaSach}/edit`"
                    class="btn btn-sm btn-soft-primary"
                    title="Chỉnh sửa"
                  >
                    <i class="fa-solid fa-pen-to-square"></i>
                  </router-link>

                  <template v-if="authStore.isAdmin.value">
                    <button
                      v-if="!book.DaXoa"
                      type="button"
                      class="btn btn-sm btn-soft-danger"
                      title="Xóa mềm sách"
                      :disabled="actionId === book._id"
                      @click="askSoftDelete(book)"
                    >
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                    <button
                      v-else
                      type="button"
                      class="btn btn-sm btn-soft-success"
                      title="Khôi phục sách"
                      :disabled="actionId === book._id"
                      @click="handleRestore(book)"
                    >
                      <i class="fa-solid fa-rotate-left me-1"></i>Khôi phục
                    </button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="px-4 pb-3 border-top" v-if="pagination && pagination.totalPages > 1">
        <PaginationBar :pagination="pagination" @change="changePage" />
      </div>
    </div>

    <!-- Confirm Soft Delete Modal -->
    <div v-if="deleteTarget" class="lib-modal-backdrop" @click.self="deleteTarget = null">
      <div class="lib-modal-dialog" style="max-width: 460px">
        <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 class="fw-bold mb-0 text-danger">
            <i class="fa-solid fa-triangle-exclamation me-2"></i>Xác nhận xóa mềm sách
          </h5>
          <button type="button" class="btn-close" @click="deleteTarget = null"></button>
        </div>
        <div class="p-4">
          <p class="mb-2">
            Bạn có chắc muốn xóa mềm đầu sách <strong>"{{ deleteTarget.TenSach }}"</strong> ({{ deleteTarget.MaSach }})?
          </p>
          <p class="small text-muted mb-0">
            Sách sẽ bị ẩn khỏi cổng Độc giả nhưng vẫn giữ nguyên lịch sử mượn trả và có thể khôi phục lại.
          </p>
          <div v-if="deleteError" class="alert alert-danger py-2 small mt-3 mb-0">
            <i class="fa-solid fa-circle-exclamation me-1"></i>{{ deleteError }}
          </div>
        </div>
        <div class="px-4 py-3 border-top bg-light d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" @click="deleteTarget = null">Hủy</button>
          <button type="button" class="btn btn-danger" :disabled="Boolean(actionId)" @click="confirmSoftDelete">
            <span v-if="actionId" class="spinner-border spinner-border-sm me-1"></span>
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PaginationBar from "@/components/PaginationBar.vue";
import bookService from "@/services/book.service";
import publisherService from "@/services/publisher.service";
import categoryService from "@/services/category.service";
import shelfService from "@/services/shelf.service";
import { useAuthStore } from "@/stores/auth";
import {
  DEFAULT_BOOK_COVER,
  extractErrorMessage,
  formatCurrency,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();

const loading = ref(false);
const books = ref([]);
const pagination = ref(null);
const publishers = ref([]);
const categories = ref([]);
const shelves = ref([]);
const actionId = ref("");
const deleteTarget = ref(null);
const deleteError = ref("");

const filters = reactive({
  search: "",
  MaNXB: "",
  MaTheLoai: "",
  MaKe: "",
  availableOnly: "",
  showDeleted: false,
  page: 1,
});

function syncFiltersFromRoute() {
  filters.search = String(route.query.search || "");
  filters.MaNXB = String(route.query.MaNXB || "");
  filters.MaTheLoai = String(route.query.MaTheLoai || "");
  filters.MaKe = String(route.query.MaKe || "");
  filters.availableOnly =
    route.query.availableOnly === "true" || route.query.availableOnly === "false"
      ? String(route.query.availableOnly)
      : "";
  filters.showDeleted = route.query.includeDeleted === "true";
  filters.page = Math.max(1, Number(route.query.page) || 1);
}

function buildQuery() {
  const q = {};
  if (filters.search.trim()) q.search = filters.search.trim();
  if (filters.MaNXB) q.MaNXB = filters.MaNXB;
  if (filters.MaTheLoai) q.MaTheLoai = filters.MaTheLoai;
  if (filters.MaKe) q.MaKe = filters.MaKe;
  if (filters.availableOnly !== "") q.availableOnly = filters.availableOnly;
  if (filters.showDeleted) q.includeDeleted = "true";
  if (filters.page > 1) q.page = String(filters.page);
  return q;
}

function applyFilters() {
  filters.page = 1;
  router.replace({ name: "books", query: buildQuery() });
}

function resetFilters() {
  filters.search = "";
  filters.MaNXB = "";
  filters.MaTheLoai = "";
  filters.MaKe = "";
  filters.availableOnly = "";
  filters.showDeleted = false;
  filters.page = 1;
  router.replace({ name: "books", query: {} });
}

function changePage(page) {
  filters.page = page;
  router.replace({ name: "books", query: buildQuery() });
}

async function fetchBooks() {
  loading.value = true;
  try {
    const params = {
      page: filters.page,
      limit: 12,
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.MaNXB ? { MaNXB: filters.MaNXB } : {}),
      ...(filters.MaTheLoai ? { MaTheLoai: filters.MaTheLoai } : {}),
      ...(filters.MaKe ? { MaKe: filters.MaKe } : {}),
      ...(filters.availableOnly !== "" ? { availableOnly: filters.availableOnly } : {}),
      ...(filters.showDeleted ? { includeDeleted: "true" } : {}),
    };
    const res = await bookService.list(params);
    books.value = res?.data || [];
    pagination.value = res?.pagination || null;
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể tải danh sách sách."));
  } finally {
    loading.value = false;
  }
}

async function loadCatalogOptions() {
  try {
    const [pubRes, catRes, shRes] = await Promise.all([
      publisherService.list({ all: true }),
      categoryService.list({ all: true }),
      shelfService.list({ all: true }),
    ]);
    publishers.value = pubRes?.data || [];
    categories.value = catRes?.data || [];
    shelves.value = shRes?.data || [];
  } catch {
    // Non-blocking
  }
}

function askSoftDelete(book) {
  deleteError.value = "";
  deleteTarget.value = book;
}

async function confirmSoftDelete() {
  if (!deleteTarget.value) return;
  actionId.value = deleteTarget.value._id;
  deleteError.value = "";
  try {
    await bookService.softDelete(deleteTarget.value._id);
    toast.success(`Đã xóa mềm sách "${deleteTarget.value.TenSach}".`);
    deleteTarget.value = null;
    await fetchBooks();
  } catch (error) {
    deleteError.value = extractErrorMessage(error, "Không thể xóa sách.");
  } finally {
    actionId.value = "";
  }
}

async function handleRestore(book) {
  actionId.value = book._id;
  try {
    await bookService.restore(book._id);
    toast.success(`Đã khôi phục sách "${book.TenSach}".`);
    await fetchBooks();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể khôi phục sách."));
  } finally {
    actionId.value = "";
  }
}

watch(
  () => route.query,
  () => {
    syncFiltersFromRoute();
    fetchBooks();
  },
  { immediate: true }
);

onMounted(loadCatalogOptions);
</script>
