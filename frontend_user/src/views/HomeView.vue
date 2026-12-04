<template>
  <div class="container py-4">
    <!-- Compact Soft Hero Banner -->
    <section class="hero-banner-soft p-3 p-md-4 mb-4">
      <div class="hero-banner-bg" :style="{ backgroundImage: `url(${bannerImg})` }"></div>
      <div class="hero-banner-overlay"></div>
      <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 position-relative" style="z-index: 1">
        <div style="max-width: 680px">
          <span class="badge bg-white text-library border border-primary-subtle rounded-pill px-3 py-1 mb-2 fw-semibold">
            <i class="fa-solid fa-book-open-reader me-1.5"></i>Thư viện Tri Thức • Cổng Độc giả
          </span>
          <h2 class="h4 fw-bold text-library mb-1 lh-sm">
            Tra cứu kho sách & đăng ký mượn sách trực tuyến dễ dàng
          </h2>
          <p class="text-secondary small mb-0">
            Tìm kiếm sách theo thể loại, nhà xuất bản, vị trí kệ, theo dõi tồn kho thực tế và quản lý phiếu mượn của bạn.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2 flex-shrink-0">
          <a href="#catalog-section" class="btn btn-library rounded-pill px-4">
            <i class="fa-solid fa-book me-1.5"></i>Duyệt kho sách
          </a>
          <router-link
            to="/rules"
            class="btn btn-outline-library rounded-pill px-4"
          >
            <i class="fa-solid fa-scale-balanced me-1.5"></i>Quy định mượn trả
          </router-link>
        </div>
      </div>
    </section>

    <!-- Newest Books Strip -->
    <section v-if="newestBooks.length > 0" class="mb-5">
      <div class="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h4 class="fw-bold text-dark mb-0">
            <i class="fa-solid fa-star text-warning me-2"></i>Sách mới thêm vào thư viện
          </h4>
          <p class="text-muted small mb-0">Những đầu sách vừa được cập nhật gần đây</p>
        </div>
        <button
          type="button"
          class="btn btn-outline-library btn-sm rounded-pill px-3"
          @click="viewAllNewest"
        >
          Xem tất cả <i class="fa-solid fa-arrow-right ms-1"></i>
        </button>
      </div>

      <div class="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-5 g-2 g-md-3">
        <div
          v-for="book in newestBooks"
          :key="`new-${book._id}`"
          class="col"
        >
          <BookCard :book="book" />
        </div>
      </div>
    </section>

    <!-- Catalog Search, Filter, Sort & Pagination -->
    <section id="catalog-section" class="pt-2">
      <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3">
        <div>
          <h4 class="fw-bold text-dark mb-0">
            <i class="fa-solid fa-book text-library me-2"></i>Kho sách thư viện
          </h4>
          <p class="text-muted small mb-0">
            Tìm thấy <strong class="text-library tabular-nums">{{ pagination.total }}</strong> đầu sách phù hợp
          </p>
        </div>

        <div class="d-flex align-items-center gap-2">
          <label for="sortSelect" class="small text-muted fw-medium text-nowrap mb-0">Sắp xếp:</label>
          <select
            id="sortSelect"
            v-model="filters.sortBy"
            class="form-select form-select-sm rounded-pill px-3"
            style="min-width: 185px"
            @change="handleFilterChange"
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="title_asc">Tên sách (A → Z)</option>
            <option value="title_desc">Tên sách (Z → A)</option>
            <option value="available">Còn nhiều nhất</option>
            <option value="price_asc">Đơn giá tăng dần</option>
            <option value="price_desc">Đơn giá giảm dần</option>
          </select>
        </div>
      </div>

      <!-- Filter Toolbar -->
      <div class="lib-card p-3 p-md-4 mb-4">
        <div class="row g-3 align-items-end">
          <div class="col-12 col-lg-4">
            <label class="form-label small fw-semibold text-secondary mb-1">
              Tìm kiếm nhanh
            </label>
            <div class="input-group">
              <span class="input-group-text bg-white text-muted">
                <i class="fa-solid fa-search"></i>
              </span>
              <input
                v-model.trim="filters.search"
                type="search"
                class="form-control"
                placeholder="Tên sách, tác giả, mã sách..."
                @input="debouncedSearch"
                @keyup.enter="handleFilterChange"
              />
            </div>
          </div>

          <div class="col-12 col-sm-4 col-lg-2">
            <label class="form-label small fw-semibold text-secondary mb-1">Thể loại</label>
            <select
              v-model="filters.MaTheLoai"
              class="form-select"
              @change="handleFilterChange"
            >
              <option value="">Tất cả thể loại</option>
              <option v-for="cat in categories" :key="cat.MaTheLoai" :value="cat.MaTheLoai">
                {{ cat.TenTheLoai }}
              </option>
            </select>
          </div>

          <div class="col-12 col-sm-4 col-lg-2">
            <label class="form-label small fw-semibold text-secondary mb-1">Nhà xuất bản</label>
            <select
              v-model="filters.MaNXB"
              class="form-select"
              @change="handleFilterChange"
            >
              <option value="">Tất cả NXB</option>
              <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
                {{ pub.TenNXB }}
              </option>
            </select>
          </div>

          <div class="col-12 col-sm-4 col-lg-2">
            <label class="form-label small fw-semibold text-secondary mb-1">Kệ sách</label>
            <select
              v-model="filters.MaKe"
              class="form-select"
              @change="handleFilterChange"
            >
              <option value="">Tất cả kệ sách</option>
              <option v-for="shelf in shelves" :key="shelf.MaKe" :value="shelf.MaKe">
                {{ shelf.TenKe }}
              </option>
            </select>
          </div>

          <div class="col-12 col-lg-2 d-flex flex-column gap-2">
            <div class="form-check form-switch mb-0">
              <input
                id="availableOnlySwitch"
                v-model="filters.availableOnly"
                class="form-check-input"
                type="checkbox"
                role="switch"
                @change="handleFilterChange"
              />
              <label class="form-check-label small fw-medium" for="availableOnlySwitch">
                Chỉ sách còn kho
              </label>
            </div>
            <button
              v-if="hasActiveFilters"
              type="button"
              class="btn btn-sm btn-outline-secondary rounded-pill"
              @click="resetFilters"
            >
              <i class="fa-solid fa-rotate-left me-1"></i>Xóa bộ lọc
            </button>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loadingBooks" class="text-center py-5">
        <div class="spinner-border text-primary mb-2" role="status"></div>
        <div class="text-muted small">Đang tải danh sách sách...</div>
      </div>

      <!-- Error -->
      <div v-else-if="errorMsg" class="alert alert-danger d-flex align-items-center justify-content-between">
        <div>
          <i class="fa-solid fa-circle-exclamation me-2"></i>{{ errorMsg }}
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger" @click="fetchBooks">
          Thử lại
        </button>
      </div>

      <!-- Empty -->
      <div v-else-if="books.length === 0" class="lib-card p-5 text-center">
        <div class="mb-3 d-flex justify-content-center">
          <i class="fa-solid fa-book-open fs-1 text-muted opacity-50"></i>
        </div>
        <h5 class="fw-bold text-dark">Không tìm thấy sách phù hợp</h5>
        <p class="text-muted small mb-3">
          Hãy thử thay đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc thể loại, nhà xuất bản, kệ sách.
        </p>
        <button type="button" class="btn btn-library rounded-pill px-4" @click="resetFilters">
          Xem tất cả sách
        </button>
      </div>

      <!-- Books Grid -->
      <template v-else>
        <div class="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-5 g-2 g-md-3">
          <div
            v-for="book in books"
            :key="book._id"
            class="col"
          >
            <BookCard :book="book" />
          </div>
        </div>

        <!-- Pagination -->
        <nav v-if="pagination.totalPages > 1" class="mt-4 d-flex justify-content-center" aria-label="Phân trang sách">
          <ul class="pagination mb-0 shadow-sm">
            <li class="page-item" :class="{ disabled: pagination.page <= 1 }">
              <button
                type="button"
                class="page-link"
                :disabled="pagination.page <= 1"
                @click="goToPage(pagination.page - 1)"
              >
                <i class="fa-solid fa-chevron-left"></i>
              </button>
            </li>

            <li
              v-for="p in pageNumbers"
              :key="p"
              class="page-item"
              :class="{ active: p === pagination.page }"
            >
              <button type="button" class="page-link tabular-nums" @click="goToPage(p)">
                {{ p }}
              </button>
            </li>

            <li class="page-item" :class="{ disabled: pagination.page >= pagination.totalPages }">
              <button
                type="button"
                class="page-link"
                :disabled="pagination.page >= pagination.totalPages"
                @click="goToPage(pagination.page + 1)"
              >
                <i class="fa-solid fa-chevron-right"></i>
              </button>
            </li>
          </ul>
        </nav>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import BookCard from "@/components/BookCard.vue";
import bookService from "@/services/book.service";
import { extractErrorMessage } from "@/utils/format";
import bannerImg from "@/assets/banner.jpg";

const PAGE_LIMIT = 10;

const filters = reactive({
  search: "",
  MaNXB: "",
  MaTheLoai: "",
  MaKe: "",
  availableOnly: false,
  sortBy: "newest",
  page: 1,
});

const books = ref([]);
const newestBooks = ref([]);
const publishers = ref([]);
const categories = ref([]);
const shelves = ref([]);
const pagination = reactive({
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
});

const loadingBooks = ref(false);
const errorMsg = ref("");
let searchTimeout = null;

const hasActiveFilters = computed(() =>
  Boolean(
    filters.search ||
      filters.MaNXB ||
      filters.MaTheLoai ||
      filters.MaKe ||
      filters.availableOnly ||
      filters.sortBy !== "newest"
  )
);

const pageNumbers = computed(() => {
  const total = pagination.totalPages || 0;
  const current = pagination.page || 1;
  const start = Math.max(1, current - 2);
  const end = Math.min(total, current + 2);
  const list = [];
  for (let i = start; i <= end; i += 1) {
    list.push(i);
  }
  return list;
});

async function loadMetadata() {
  try {
    const [pubRes, catRes, shelfRes, newestRes] = await Promise.all([
      bookService.getPublishers({ all: true }),
      bookService.getCategories({ all: true }),
      bookService.getShelves({ all: true }),
      bookService.getBooks({ sortBy: "newest", limit: 5 }),
    ]);
    publishers.value = pubRes?.data || [];
    categories.value = catRes?.data || [];
    shelves.value = shelfRes?.data || [];
    newestBooks.value = newestRes?.data || [];
  } catch {
    // Catalog filters remain usable even if one metadata endpoint fails temporarily
  }
}

async function fetchBooks() {
  loadingBooks.value = true;
  errorMsg.value = "";
  try {
    const params = {
      page: filters.page,
      limit: PAGE_LIMIT,
      sortBy: filters.sortBy,
    };
    if (filters.search) params.search = filters.search;
    if (filters.MaNXB) params.MaNXB = filters.MaNXB;
    if (filters.MaTheLoai) params.MaTheLoai = filters.MaTheLoai;
    if (filters.MaKe) params.MaKe = filters.MaKe;
    if (filters.availableOnly) params.availableOnly = "true";

    const res = await bookService.getBooks(params);
    books.value = res?.data || [];
    Object.assign(pagination, res?.pagination || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 });
  } catch (error) {
    errorMsg.value = extractErrorMessage(error, "Không thể tải danh sách sách từ máy chủ.");
  } finally {
    loadingBooks.value = false;
  }
}

function handleFilterChange() {
  filters.page = 1;
  fetchBooks();
}

function debouncedSearch() {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    filters.page = 1;
    fetchBooks();
  }, 350);
}

function viewAllNewest() {
  resetFilters();
  const el = document.getElementById("catalog-section");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function resetFilters() {
  filters.search = "";
  filters.MaNXB = "";
  filters.MaTheLoai = "";
  filters.MaKe = "";
  filters.availableOnly = false;
  filters.sortBy = "newest";
  filters.page = 1;
  fetchBooks();
}

function goToPage(page) {
  if (page < 1 || page > pagination.totalPages || page === pagination.page) return;
  filters.page = page;
  fetchBooks();
  const el = document.getElementById("catalog-section");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

onMounted(() => {
  loadMetadata();
  fetchBooks();
});

onBeforeUnmount(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
});
</script>

<style scoped>
.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
