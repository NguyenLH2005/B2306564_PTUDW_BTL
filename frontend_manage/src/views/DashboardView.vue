<template>
  <div class="d-flex flex-column gap-4">
    <!-- Loading -->
    <div v-if="loading" class="admin-card p-5 text-center">
      <div class="spinner-border text-library"></div>
      <div class="small text-muted mt-2">Đang tổng hợp số liệu thư viện...</div>
    </div>

    <div v-else-if="loadError" class="alert alert-danger d-flex align-items-center justify-content-between">
      <span><i class="fa-solid fa-circle-exclamation me-2"></i>{{ loadError }}</span>
      <button type="button" class="btn btn-sm btn-outline-danger" @click="fetchDashboard">Thử lại</button>
    </div>

    <template v-else>
      <!-- 4 StatCards -->
      <div class="row g-3">
        <div class="col-sm-6 col-xl-3">
          <StatCard
            title="Đầu sách & Tổng quyển"
            :value="`${totals.totalBookTitles} đầu sách`"
            :subtitle="`Tổng ${totals.totalBookCopies} quyển · ${totals.availableBookCopies} khả dụng`"
            icon="fa-solid fa-book"
            icon-bg="#eaf3fb"
            icon-color="#0f4c81"
            clickable
            @click="router.push('/books')"
          />
        </div>

        <div class="col-sm-6 col-xl-3">
          <StatCard
            title="Sách hết hàng trong kho"
            :value="`${outOfStockCount} đầu sách`"
            subtitle="Số quyển còn lại bằng 0"
            :badge-text="outOfStockCount > 0 ? 'Hết bản rảnh' : 'Đủ sách'"
            :badge-class="outOfStockCount > 0 ? 'bg-warning-subtle text-warning-emphasis' : 'bg-success-subtle text-success'"
            :value-class="outOfStockCount > 0 ? 'text-warning-emphasis' : 'text-dark'"
            icon="fa-solid fa-box-open"
            icon-bg="#fef3c7"
            icon-color="#d97706"
            clickable
            @click="router.push('/books?availableOnly=false')"
          />
        </div>

        <div class="col-sm-6 col-xl-3">
          <StatCard
            title="Độc giả thư viện"
            :value="`${totals.totalReaders} thẻ`"
            :subtitle="`${totals.activeReaders} hoạt động · ${totals.blacklistedReaders} danh sách đen`"
            icon="fa-solid fa-users"
            icon-bg="#e0f2fe"
            icon-color="#0369a1"
            clickable
            @click="router.push('/readers')"
          />
        </div>

        <div class="col-sm-6 col-xl-3">
          <StatCard
            title="Tiền phạt chưa thu"
            :value="formatCurrency(totals.unpaidFinesTotal)"
            :subtitle="`${totals.unpaidFinesCount} phiếu · Đã thu ${formatCurrency(totals.paidFinesTotal)}`"
            :value-class="totals.unpaidFinesTotal > 0 ? 'text-danger' : 'text-success'"
            icon="fa-solid fa-sack-dollar"
            icon-bg="#fee2e2"
            icon-color="#b91c1c"
            clickable
            @click="router.push('/borrows?unpaidFine=true')"
          />
        </div>
      </div>

      <!-- 6 Borrow Status Cards -->
      <div class="admin-card p-3 p-md-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h6 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-tags me-2"></i>Thống kê phiếu mượn theo trạng thái
          </h6>
          <span class="small text-muted">Nhấn vào từng thẻ để lọc nhanh danh sách phiếu mượn</span>
        </div>

        <div class="row g-3">
          <div
            v-for="card in statusCards"
            :key="card.key"
            class="col-6 col-md-4 col-xl-2"
          >
            <div
              class="status-quick-card p-3 h-100 d-flex flex-column justify-content-between"
              @click="navigateToBorrowFilter(card.query)"
            >
              <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span
                  class="rounded-circle d-inline-flex align-items-center justify-content-center"
                  :style="{ width: '34px', height: '34px', backgroundColor: card.softBg, color: card.accent }"
                >
                  <i :class="card.icon"></i>
                </span>
                <i class="fa-solid fa-arrow-right small text-muted"></i>
              </div>
              <div>
                <div class="fs-4 fw-bold tabular-nums" :style="{ color: card.accent }">
                  {{ card.count }}
                </div>
                <div class="fw-semibold small text-dark">{{ card.label }}</div>
                <div v-if="card.note" class="text-muted" style="font-size: 0.72rem">{{ card.note }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 2 Bar Charts with Year Selector -->
      <div class="admin-card p-3 p-md-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-2 border-bottom">
          <div>
            <h6 class="fw-bold mb-0 text-library">
              <i class="fa-solid fa-chart-column me-2"></i>Biểu đồ hoạt động theo tháng
            </h6>
            <div class="small text-muted">
              Thống kê lượt mượn – trả và tình hình tiền phạt trong năm {{ selectedYear }}
            </div>
          </div>

          <div class="d-flex align-items-center gap-2">
            <label for="dashboardYearSelect" class="small fw-semibold text-muted mb-0">Chọn năm:</label>
            <select
              id="dashboardYearSelect"
              v-model="selectedYear"
              class="form-select form-select-sm"
              style="width: 120px"
            >
              <option v-for="y in availableYears" :key="y" :value="y">Năm {{ y }}</option>
            </select>
          </div>
        </div>

        <div class="row g-4">
          <div class="col-lg-6">
            <div class="p-3 rounded-3 border bg-light bg-opacity-50 h-100">
              <div class="fw-semibold small text-dark mb-3">
                <i class="fa-solid fa-book-reader me-1 text-library"></i>
                Thống kê mượn – trả sách theo tháng ({{ selectedYear }})
              </div>
              <div style="height: 280px">
                <Bar :data="borrowChartData" :options="borrowChartOptions" />
              </div>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="p-3 rounded-3 border bg-light bg-opacity-50 h-100">
              <div class="fw-semibold small text-dark mb-3">
                <i class="fa-solid fa-coins me-1 text-warning"></i>
                Thống kê tiền phạt theo tháng ({{ selectedYear }})
              </div>
              <div style="height: 280px">
                <Bar :data="fineChartData" :options="fineChartOptions" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Overdue Borrows Warning Table -->
      <div class="admin-card overflow-hidden">
        <div class="px-4 py-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2 bg-danger-subtle bg-opacity-25">
          <div>
            <h6 class="fw-bold mb-0 text-danger">
              <i class="fa-solid fa-triangle-exclamation me-2"></i>
              Cảnh báo phiếu mượn quá hạn cần thu hồi ({{ overdueBorrows.length }})
            </h6>
            <div class="small text-muted">Các phiếu đang mượn đã quá hạn trả, cần liên hệ độc giả thu hồi sách.</div>
          </div>
          <router-link to="/borrows?overdue=true" class="btn btn-sm btn-outline-danger">
            Xem tất cả quá hạn <i class="fa-solid fa-arrow-right ms-1"></i>
          </router-link>
        </div>

        <div v-if="overdueBorrows.length === 0" class="p-4 text-center text-muted small">
          <i class="fa-solid fa-circle-check text-success fs-4 d-block mb-2"></i>
          Hiện không có phiếu mượn nào quá hạn trả.
        </div>

        <div v-else class="table-responsive">
          <table class="table admin-table align-middle">
            <thead>
              <tr>
                <th>Độc giả</th>
                <th>Sách đang giữ</th>
                <th>Hạn trả</th>
                <th>Quá hạn</th>
                <th>Phí trễ tạm tính</th>
                <th class="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in overdueBorrows" :key="item._id">
                <td>
                  <div class="fw-semibold text-dark">
                    {{ item.DocGia ? `${item.DocGia.HoLot} ${item.DocGia.Ten}` : item.MaDocGia }}
                  </div>
                  <div class="small text-muted">
                    {{ item.MaDocGia }} · {{ item.DocGia?.DienThoai || "—" }}
                  </div>
                </td>
                <td>
                  <div class="fw-medium text-dark">{{ item.Sach?.TenSach || item.MaSach }}</div>
                  <div class="small text-muted">{{ item.MaSach }}</div>
                </td>
                <td>{{ formatDate(item.HanTra) }}</td>
                <td>
                  <span class="badge-status badge-status-overdue">
                    {{ item.SoNgayQuaHan }} ngày
                  </span>
                </td>
                <td class="fw-bold text-danger tabular-nums">
                  {{ formatCurrency(item.PhiTreTamTinh) }}
                </td>
                <td class="text-end">
                  <div class="d-inline-flex gap-1">
                    <button
                      type="button"
                      class="btn btn-sm btn-soft-neutral"
                      title="Chi tiết phiếu"
                      @click="openDetail(item)"
                    >
                      <i class="fa-regular fa-eye"></i>
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-soft-sky"
                      @click="openReturn(item)"
                    >
                      <i class="fa-solid fa-rotate-left me-1"></i>Nhận trả
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Top Books & Top Readers -->
      <div class="row g-4">
        <div class="col-lg-6">
          <div class="admin-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
              <h6 class="fw-bold mb-0 text-library">
                <i class="fa-solid fa-fire me-2 text-warning"></i>Top 5 sách được mượn nhiều nhất
              </h6>
              <router-link to="/books" class="small text-library fw-semibold">Xem kho sách</router-link>
            </div>

            <div v-if="topBooks.length === 0" class="p-4 text-center text-muted small">
              Chưa có dữ liệu mượn sách.
            </div>

            <div v-else class="table-responsive">
              <table class="table admin-table align-middle">
                <thead>
                  <tr>
                    <th style="width: 52px">#</th>
                    <th>Đầu sách</th>
                    <th class="text-center">Còn lại</th>
                    <th class="text-end">Lượt mượn</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(book, idx) in topBooks" :key="book.MaSach">
                    <td>
                      <span
                        class="badge rounded-pill"
                        :class="idx === 0 ? 'bg-warning text-dark' : idx < 3 ? 'bg-primary-subtle text-primary' : 'bg-light text-muted border'"
                      >
                        #{{ idx + 1 }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <img
                          :src="resolveAssetUrl(book.HinhAnh) || DEFAULT_BOOK_COVER"
                          alt="Bìa"
                          class="book-thumb-sm"
                          style="width: 34px; height: 46px"
                          @error="onBookImgError"
                        />
                        <div class="min-w-0">
                          <div class="fw-semibold text-dark text-truncate" style="max-width: 240px">
                            {{ book.TenSach }}
                          </div>
                          <div class="small text-muted">{{ book.MaSach }} · {{ book.NguonGoc || "—" }}</div>
                        </div>
                      </div>
                    </td>
                    <td class="text-center tabular-nums">
                      <span
                        class="badge"
                        :class="book.SoQuyenConLai > 0 ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                      >
                        {{ book.SoQuyenConLai }}
                      </span>
                    </td>
                    <td class="text-end fw-bold text-library tabular-nums">{{ book.borrowCount }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="admin-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between">
              <h6 class="fw-bold mb-0 text-library">
                <i class="fa-solid fa-award me-2 text-primary"></i>Top 5 độc giả mượn tích cực
              </h6>
              <router-link to="/readers" class="small text-library fw-semibold">Quản lý độc giả</router-link>
            </div>

            <div v-if="topReaders.length === 0" class="p-4 text-center text-muted small">
              Chưa có dữ liệu độc giả.
            </div>

            <div v-else class="table-responsive">
              <table class="table admin-table align-middle">
                <thead>
                  <tr>
                    <th style="width: 52px">#</th>
                    <th>Độc giả</th>
                    <th>Trạng thái thẻ</th>
                    <th class="text-end">Lượt mượn</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(reader, idx) in topReaders" :key="reader.MaDocGia">
                    <td>
                      <span
                        class="badge rounded-pill"
                        :class="idx === 0 ? 'bg-warning text-dark' : idx < 3 ? 'bg-primary-subtle text-primary' : 'bg-light text-muted border'"
                      >
                        #{{ idx + 1 }}
                      </span>
                    </td>
                    <td>
                      <router-link :to="`/readers/${reader.MaDocGia}`" class="fw-semibold text-dark d-block">
                        {{ reader.HoTen }}
                      </router-link>
                      <div class="small text-muted">{{ reader.MaDocGia }} · {{ reader.DienThoai || "—" }}</div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        :class="(CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).badgeClass"
                      >
                        {{ (CARD_STATUS_META[reader.TrangThaiThe] || CARD_STATUS_META.HoatDong).label }}
                      </span>
                    </td>
                    <td class="text-end fw-bold text-library tabular-nums">{{ reader.borrowCount }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Modals for quick overdue handling -->
    <BorrowDetailModal
      :show="detailModal.show"
      :borrow="detailModal.borrow"
      show-actions
      @close="detailModal.show = false"
      @return="(b) => { detailModal.show = false; openReturn(b); }"
    />

    <ReturnBookModal
      :show="returnModal.show"
      :borrow="returnModal.borrow"
      :submitting="returnModal.submitting"
      @close="returnModal.show = false"
      @submit="submitReturn"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { Bar } from "vue-chartjs";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from "chart.js";
import StatCard from "@/components/StatCard.vue";
import BorrowDetailModal from "@/components/BorrowDetailModal.vue";
import ReturnBookModal from "@/components/ReturnBookModal.vue";
import dashboardService from "@/services/dashboard.service";
import bookService from "@/services/book.service";
import borrowService from "@/services/borrow.service";
import {
  BORROW_STATUS_META,
  CARD_STATUS_META,
  DEFAULT_BOOK_COVER,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";
import { useToast } from "@/utils/toast";

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

const router = useRouter();
const toast = useToast();

const loading = ref(true);
const loadError = ref("");
const summary = ref(null);
const outOfStockCount = ref(0);
const allBorrows = ref([]);
const selectedYear = ref(new Date().getFullYear());

const detailModal = reactive({ show: false, borrow: null });
const returnModal = reactive({ show: false, borrow: null, submitting: false });

const totals = computed(
  () =>
    summary.value?.totals || {
      totalBookTitles: 0,
      totalBookCopies: 0,
      availableBookCopies: 0,
      totalReaders: 0,
      activeReaders: 0,
      blacklistedReaders: 0,
      unpaidFinesTotal: 0,
      unpaidFinesCount: 0,
      paidFinesTotal: 0,
      overdueBorrowsCount: 0,
    }
);

const statusCounts = computed(() => summary.value?.statusCounts || {});
const overdueBorrows = computed(() => summary.value?.overdueBorrows || []);
const topBooks = computed(() => summary.value?.topBooks || []);
const topReaders = computed(() => summary.value?.topReaders || []);

const statusCards = computed(() => {
  const counts = statusCounts.value;
  return [
    {
      key: "ChoDuyet",
      label: BORROW_STATUS_META.ChoDuyet.label,
      count: counts.ChoDuyet || 0,
      icon: BORROW_STATUS_META.ChoDuyet.icon,
      accent: BORROW_STATUS_META.ChoDuyet.accent,
      softBg: BORROW_STATUS_META.ChoDuyet.softBg,
      query: { status: "ChoDuyet" },
    },
    {
      key: "DaDuyet",
      label: BORROW_STATUS_META.DaDuyet.label,
      count: counts.DaDuyet || 0,
      icon: BORROW_STATUS_META.DaDuyet.icon,
      accent: BORROW_STATUS_META.DaDuyet.accent,
      softBg: BORROW_STATUS_META.DaDuyet.softBg,
      query: { status: "DaDuyet" },
    },
    {
      key: "DangMuon",
      label: BORROW_STATUS_META.DangMuon.label,
      count: counts.DangMuon || 0,
      icon: BORROW_STATUS_META.DangMuon.icon,
      accent: BORROW_STATUS_META.DangMuon.accent,
      softBg: BORROW_STATUS_META.DangMuon.softBg,
      query: { status: "DangMuon" },
    },
    {
      key: "DaTra",
      label: BORROW_STATUS_META.DaTra.label,
      count: counts.DaTra || 0,
      icon: BORROW_STATUS_META.DaTra.icon,
      accent: BORROW_STATUS_META.DaTra.accent,
      softBg: BORROW_STATUS_META.DaTra.softBg,
      query: { status: "DaTra" },
    },
    {
      key: "TuChoi",
      label: BORROW_STATUS_META.TuChoi.label,
      count: counts.TuChoi || 0,
      icon: BORROW_STATUS_META.TuChoi.icon,
      accent: BORROW_STATUS_META.TuChoi.accent,
      softBg: BORROW_STATUS_META.TuChoi.softBg,
      query: { status: "TuChoi" },
    },
    {
      key: "QuaHan",
      label: "Quá hạn",
      count: counts.QuaHanTra || 0,
      note: counts.QuaHanNhan ? `+${counts.QuaHanNhan} quá hạn nhận` : "",
      icon: "fa-solid fa-triangle-exclamation",
      accent: "#be123c",
      softBg: "#ffe4e6",
      query: { overdue: "true" },
    },
  ];
});

const availableYears = computed(() => {
  const currentYear = new Date().getFullYear();
  const years = new Set([currentYear, currentYear - 1]);
  for (const b of allBorrows.value) {
    for (const field of ["NgayDangKy", "NgayTra", "NgayThanhToanPhat"]) {
      if (b[field]) {
        const y = new Date(b[field]).getFullYear();
        if (!Number.isNaN(y)) years.add(y);
      }
    }
  }
  return Array.from(years).sort((a, b) => b - a);
});

const yearlyMonthlyStats = computed(() => {
  const year = Number(selectedYear.value);
  const months = Array.from({ length: 12 }, (_, idx) => ({
    monthIndex: idx,
    label: `T${idx + 1}`,
    borrowCount: 0,
    returnCount: 0,
    fineIssued: 0,
    fineCollected: 0,
  }));

  for (const b of allBorrows.value) {
    if (b.NgayDangKy) {
      const d = new Date(b.NgayDangKy);
      if (d.getFullYear() === year) {
        months[d.getMonth()].borrowCount += 1;
      }
    }
    if (b.NgayTra) {
      const d = new Date(b.NgayTra);
      if (d.getFullYear() === year) {
        months[d.getMonth()].returnCount += 1;
        if (Number(b.TienPhat || 0) > 0) {
          months[d.getMonth()].fineIssued += Number(b.TienPhat);
        }
      }
    }
    if (b.TrangThaiPhat === "DaThanhToan" && b.NgayThanhToanPhat) {
      const d = new Date(b.NgayThanhToanPhat);
      if (d.getFullYear() === year) {
        months[d.getMonth()].fineCollected += Number(b.TienPhat || 0);
      }
    }
  }

  return months;
});

const borrowChartData = computed(() => ({
  labels: yearlyMonthlyStats.value.map((m) => m.label),
  datasets: [
    {
      label: "Lượt đăng ký mượn",
      backgroundColor: "#0f4c81",
      borderRadius: 6,
      data: yearlyMonthlyStats.value.map((m) => m.borrowCount),
    },
    {
      label: "Lượt đã trả",
      backgroundColor: "#38bdf8",
      borderRadius: 6,
      data: yearlyMonthlyStats.value.map((m) => m.returnCount),
    },
  ],
}));

const fineChartData = computed(() => ({
  labels: yearlyMonthlyStats.value.map((m) => m.label),
  datasets: [
    {
      label: "Phạt phát sinh (đ)",
      backgroundColor: "#f59e0b",
      borderRadius: 6,
      data: yearlyMonthlyStats.value.map((m) => m.fineIssued),
    },
    {
      label: "Phạt đã thu (đ)",
      backgroundColor: "#10b981",
      borderRadius: 6,
      data: yearlyMonthlyStats.value.map((m) => m.fineCollected),
    },
  ],
}));

const borrowChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "bottom" },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { stepSize: 1, precision: 0 },
      grid: { color: "#e2e8f0" },
    },
    x: { grid: { display: false } },
  },
};

const fineChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: "bottom" },
    tooltip: {
      callbacks: {
        label(ctx) {
          return `${ctx.dataset.label}: ${Number(ctx.parsed.y || 0).toLocaleString("vi-VN")} đ`;
        },
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        callback(val) {
          return Number(val).toLocaleString("vi-VN");
        },
      },
      grid: { color: "#e2e8f0" },
    },
    x: { grid: { display: false } },
  },
};

function navigateToBorrowFilter(query) {
  router.push({ name: "borrows", query });
}

function openDetail(item) {
  detailModal.borrow = item;
  detailModal.show = true;
}

function openReturn(item) {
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
    await fetchDashboard();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Không thể nhận trả sách."));
  } finally {
    returnModal.submitting = false;
  }
}

async function fetchDashboard() {
  loading.value = true;
  loadError.value = "";
  try {
    const [summaryRes, outOfStockRes, borrowsRes] = await Promise.all([
      dashboardService.getSummary(),
      bookService.list({ availableOnly: false, limit: 1 }),
      borrowService.listAll({ all: true }),
    ]);

    summary.value = summaryRes?.data || null;
    outOfStockCount.value = outOfStockRes?.pagination?.total || 0;
    allBorrows.value = borrowsRes?.data || [];

    if (!availableYears.value.includes(Number(selectedYear.value))) {
      selectedYear.value = availableYears.value[0] || new Date().getFullYear();
    }
  } catch (error) {
    loadError.value = extractErrorMessage(error, "Không thể tải dữ liệu bảng điều khiển.");
  } finally {
    loading.value = false;
  }
}

onMounted(fetchDashboard);
</script>
