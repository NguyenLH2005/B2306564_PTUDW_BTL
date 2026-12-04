<template>
  <div v-if="show" class="lib-modal-backdrop" @click.self="$emit('close')">
    <div class="lib-modal-dialog modal-lg-custom">
      <div class="px-4 py-3 border-bottom d-flex align-items-center justify-content-between bg-light">
        <div>
          <h5 class="fw-bold mb-0 text-library">
            <i class="fa-solid fa-file-lines me-2"></i>Chi tiết phiếu mượn
          </h5>
          <div v-if="detail?._id" class="small text-muted">Mã phiếu: {{ detail._id }}</div>
        </div>
        <button type="button" class="btn-close" @click="$emit('close')"></button>
      </div>

      <div class="p-4 modal-body-scroll">
        <div v-if="loadingDetail && !detail" class="text-center py-5">
          <div class="spinner-border text-library"></div>
          <div class="small text-muted mt-2">Đang tải thông tin phiếu mượn...</div>
        </div>

        <template v-else-if="detail">
          <!-- Status Header -->
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="badge-status" :class="statusMeta.badgeClass">
                <i :class="statusMeta.icon"></i>
                {{ statusMeta.label }}
              </span>
              <span v-if="detail.QuaHan" class="badge-status badge-status-overdue">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Quá hạn {{ detail.SoNgayQuaHan }} ngày
              </span>
              <span
                v-if="detail.TrangThaiPhat && detail.TrangThaiPhat !== 'KhongPhat'"
                class="badge rounded-pill px-2 py-1"
                :class="fineMeta.badgeClass"
              >
                {{ fineMeta.label }} ({{ formatCurrency(detail.TienPhat) }})
              </span>
            </div>
            <div class="small text-muted">
              Ngày tạo: {{ formatDateTime(detail.NgayDangKy) }}
            </div>
          </div>

          <!-- Book & Reader Cards -->
          <div class="row g-3 mb-4">
            <div class="col-md-6">
              <div class="p-3 rounded-3 border bg-light bg-opacity-50 h-100">
                <div class="text-uppercase text-muted fw-bold mb-2" style="font-size: 0.72rem">
                  Thông tin sách
                </div>
                <div class="d-flex gap-3">
                  <img
                    :src="resolveAssetUrl(detail.Sach?.HinhAnh) || DEFAULT_BOOK_COVER"
                    alt="Bìa sách"
                    class="book-thumb-sm"
                    style="width: 56px; height: 78px"
                    @error="onBookImgError"
                  />
                  <div class="min-w-0">
                    <div class="fw-bold text-dark">{{ detail.Sach?.TenSach || detail.MaSach }}</div>
                    <div class="small text-muted mt-1">Mã sách: <strong>{{ detail.MaSach }}</strong></div>
                    <div class="small text-muted">Đơn giá: <strong>{{ formatCurrency(detail.Sach?.DonGia) }}</strong></div>
                    <div v-if="detail.Sach" class="small text-muted">
                      Tồn kho: <strong>{{ detail.Sach.SoQuyenConLai }} / {{ detail.Sach.SoQuyen }}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-md-6">
              <div class="p-3 rounded-3 border bg-light bg-opacity-50 h-100">
                <div class="text-uppercase text-muted fw-bold mb-2" style="font-size: 0.72rem">
                  Thông tin độc giả
                </div>
                <div class="d-flex gap-3 align-items-start">
                  <img
                    :src="resolveAssetUrl(detail.DocGia?.AnhDaiDien) || DEFAULT_AVATAR"
                    alt="Độc giả"
                    class="avatar-circle"
                    style="width: 48px; height: 48px"
                    @error="onAvatarImgError"
                  />
                  <div class="min-w-0">
                    <div class="fw-bold text-dark">
                      {{ readerFullName }}
                    </div>
                    <div class="small text-muted mt-1">Mã thẻ: <strong>{{ detail.MaDocGia }}</strong></div>
                    <div class="small text-muted">SĐT: {{ detail.DocGia?.DienThoai || "—" }}</div>
                    <div class="mt-1">
                      <span
                        v-if="detail.DocGia?.TrangThaiThe"
                        class="badge"
                        :class="cardStatusMeta.badgeClass"
                      >
                        {{ cardStatusMeta.label }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Timeline & Staff Audit -->
          <div class="mb-4">
            <h6 class="fw-bold text-library mb-2">
              <i class="fa-solid fa-clock-rotate-left me-1"></i>Lịch sử xử lý phiếu
            </h6>
            <div class="table-responsive border rounded-3">
              <table class="table table-sm mb-0 small">
                <tbody>
                  <tr>
                    <td class="text-muted bg-light fw-semibold" style="width: 34%">Ngày đăng ký mượn</td>
                    <td>{{ formatDateTime(detail.NgayDangKy) }}</td>
                  </tr>
                  <tr v-if="detail.NgayDuyet">
                    <td class="text-muted bg-light fw-semibold">
                      {{ detail.TrangThai === "TuChoi" ? "Ngày từ chối" : "Ngày duyệt phiếu" }}
                    </td>
                    <td>
                      {{ formatDateTime(detail.NgayDuyet) }}
                      <span v-if="detail.MSNVDuyet" class="text-muted ms-2">
                        (NV: {{ formatStaff(detail.NhanVienDuyet, detail.MSNVDuyet) }})
                      </span>
                    </td>
                  </tr>
                  <tr v-if="detail.HanNhanSach">
                    <td class="text-muted bg-light fw-semibold">Hạn nhận sách</td>
                    <td>{{ formatDateTime(detail.HanNhanSach) }}</td>
                  </tr>
                  <tr v-if="detail.LyDoTuChoi">
                    <td class="text-muted bg-light fw-semibold">Lý do từ chối</td>
                    <td class="text-danger fw-medium">{{ detail.LyDoTuChoi }}</td>
                  </tr>
                  <tr v-if="detail.NgayMuon">
                    <td class="text-muted bg-light fw-semibold">Ngày giao sách</td>
                    <td>
                      {{ formatDateTime(detail.NgayMuon) }}
                      <span v-if="detail.MSNVGiao" class="text-muted ms-2">
                        (NV: {{ formatStaff(detail.NhanVienGiao, detail.MSNVGiao) }})
                      </span>
                    </td>
                  </tr>
                  <tr v-if="detail.HanTra">
                    <td class="text-muted bg-light fw-semibold">Hạn trả sách</td>
                    <td :class="detail.QuaHan ? 'text-danger fw-bold' : ''">
                      {{ formatDateTime(detail.HanTra) }}
                      <span v-if="detail.SoLanGiaHan > 0" class="badge bg-info-subtle text-info-emphasis ms-2">
                        Đã gia hạn 1 lần ({{ formatDate(detail.NgayGiaHan) }})
                      </span>
                    </td>
                  </tr>
                  <tr v-if="detail.NgayTra">
                    <td class="text-muted bg-light fw-semibold">Ngày nhận trả</td>
                    <td>
                      {{ formatDateTime(detail.NgayTra) }}
                      <span v-if="detail.MSNVNhanTra" class="text-muted ms-2">
                        (NV: {{ formatStaff(detail.NhanVienNhanTra, detail.MSNVNhanTra) }})
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Return Condition & Fine Info -->
          <div v-if="detail.TrangThai === 'DaTra' || detail.QuaHan || detail.TienPhat > 0" class="p-3 rounded-3 border bg-light">
            <h6 class="fw-bold text-dark mb-2">
              <i class="fa-solid fa-coins me-1 text-warning"></i>Tình trạng trả & Tiền phạt
            </h6>
            <div class="row g-2 small">
              <div class="col-sm-6">
                <span class="text-muted">Tình trạng trả: </span>
                <strong>{{ returnConditionText }}</strong>
                <span v-if="detail.LoaiBoKhoiKho" class="badge bg-secondary ms-1">Đã loại khỏi kho</span>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Phí trễ hạn: </span>
                <strong>
                  {{ detail.TrangThai === "DangMuon" ? formatCurrency(detail.PhiTreTamTinh) + " (tạm tính)" : formatCurrency(detail.PhiTre) }}
                </strong>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Tổng tiền phạt: </span>
                <strong class="text-danger">{{ formatCurrency(detail.TienPhat) }}</strong>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Trạng thái phạt: </span>
                <span class="badge" :class="fineMeta.badgeClass">{{ fineMeta.label }}</span>
              </div>
              <div v-if="detail.NgayThanhToanPhat" class="col-12">
                <span class="text-muted">Ngày thu phạt: </span>
                <strong>{{ formatDateTime(detail.NgayThanhToanPhat) }}</strong>
                <span v-if="detail.MSNVThuPhat" class="text-muted ms-2">
                  (NV: {{ formatStaff(detail.NhanVienThuPhat, detail.MSNVThuPhat) }})
                </span>
              </div>
              <div v-if="detail.GhiChuPhat" class="col-12">
                <span class="text-muted">Ghi chú phạt: </span>
                <span>{{ detail.GhiChuPhat }}</span>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="px-4 py-3 border-top bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div v-if="showActions" class="d-flex flex-wrap gap-2">
          <button
            v-if="detail?.TrangThai === 'ChoDuyet'"
            type="button"
            class="btn btn-sm btn-soft-success"
            @click="$emit('approve', detail)"
          >
            <i class="fa-solid fa-check me-1"></i>Duyệt phiếu
          </button>
          <button
            v-if="detail?.TrangThai === 'ChoDuyet'"
            type="button"
            class="btn btn-sm btn-soft-danger"
            @click="$emit('reject', detail)"
          >
            <i class="fa-solid fa-xmark me-1"></i>Từ chối
          </button>
          <button
            v-if="detail?.TrangThai === 'DaDuyet'"
            type="button"
            class="btn btn-sm btn-soft-primary"
            @click="$emit('handover', detail)"
          >
            <i class="fa-solid fa-hand-holding-hand me-1"></i>Giao sách
          </button>
          <button
            v-if="detail?.TrangThai === 'DangMuon'"
            type="button"
            class="btn btn-sm btn-soft-sky"
            @click="$emit('return', detail)"
          >
            <i class="fa-solid fa-rotate-left me-1"></i>Nhận trả sách
          </button>
          <button
            v-if="detail?.TrangThaiPhat === 'ChuaThanhToan'"
            type="button"
            class="btn btn-sm btn-soft-warning"
            @click="$emit('pay-fine', detail)"
          >
            <i class="fa-solid fa-money-bill-wave me-1"></i>Thu phạt ({{ formatCurrency(detail.TienPhat) }})
          </button>
        </div>

        <button type="button" class="btn btn-sm btn-light border ms-auto" @click="$emit('close')">
          Đóng
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import borrowService from "@/services/borrow.service";
import {
  BORROW_STATUS_META,
  CARD_STATUS_META,
  DEFAULT_AVATAR,
  DEFAULT_BOOK_COVER,
  FINE_STATUS_META,
  RETURN_CONDITION_LABELS,
  TEAR_LEVEL_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
  onAvatarImgError,
  onBookImgError,
  resolveAssetUrl,
} from "@/utils/format";

const props = defineProps({
  show: { type: Boolean, default: false },
  borrow: { type: Object, default: null },
  showActions: { type: Boolean, default: false },
});

defineEmits(["close", "approve", "reject", "handover", "return", "pay-fine"]);

const detail = ref(null);
const loadingDetail = ref(false);

watch(
  () => [props.show, props.borrow?._id],
  async ([isOpen, borrowId]) => {
    if (!isOpen || !borrowId) {
      detail.value = null;
      return;
    }
    detail.value = props.borrow;
    loadingDetail.value = true;
    try {
      const res = await borrowService.getById(borrowId);
      if (res?.data) {
        detail.value = res.data;
      }
    } catch {
      // Keep fallback borrow prop data
    } finally {
      loadingDetail.value = false;
    }
  },
  { immediate: true }
);

const statusMeta = computed(
  () => BORROW_STATUS_META[detail.value?.TrangThai] || BORROW_STATUS_META.ChoDuyet
);

const fineMeta = computed(
  () => FINE_STATUS_META[detail.value?.TrangThaiPhat] || FINE_STATUS_META.KhongPhat
);

const cardStatusMeta = computed(
  () => CARD_STATUS_META[detail.value?.DocGia?.TrangThaiThe] || CARD_STATUS_META.HoatDong
);

const readerFullName = computed(() => {
  const dg = detail.value?.DocGia;
  if (!dg) return detail.value?.MaDocGia || "—";
  return `${dg.HoLot || ""} ${dg.Ten || ""}`.trim() || detail.value?.MaDocGia;
});

const returnConditionText = computed(() => {
  const cond = detail.value?.TinhTrangTra;
  if (!cond) return "Chưa trả";
  const base = RETURN_CONDITION_LABELS[cond] || cond;
  if (cond === "Rach" && detail.value?.MucRach) {
    return `${base} — ${TEAR_LEVEL_LABELS[detail.value.MucRach] || detail.value.MucRach}`;
  }
  return base;
});

function formatStaff(staffObj, code) {
  if (staffObj?.HoTenNV) {
    return `${staffObj.HoTenNV} (${staffObj.MSNV || code})`;
  }
  return code || "—";
}
</script>
