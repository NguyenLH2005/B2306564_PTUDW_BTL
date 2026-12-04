<template>
  <footer class="bg-white border-top mt-5 py-4">
    <div class="container">
      <div class="row g-4 align-items-start">
        <div class="col-lg-5">
          <div class="d-flex align-items-center gap-2 mb-2">
            <img
              :src="logoImg"
              alt="Logo Thư viện"
              style="width: 44px; height: 42px; object-fit: contain; flex-shrink: 0"
            />
            <div>
              <h6 class="fw-bold text-library mb-0">Thư viện Tri Thức</h6>
              <small class="text-muted">Hệ thống Quản lý Mượn Sách (CT449)</small>
            </div>
          </div>
          <p class="text-muted small mb-0">
            Cổng tra cứu đầu sách, đăng ký giữ chỗ trực tuyến và theo dõi lịch sử mượn trả dành
            riêng cho độc giả.
          </p>
        </div>

        <div class="col-6 col-lg-3">
          <h6 class="fw-bold small text-uppercase text-secondary mb-2.5">Điều hướng nhanh</h6>
          <ul class="list-unstyled small mb-0 d-flex flex-column gap-1.5">
            <li>
              <router-link to="/" class="text-muted footer-link">Trang chủ & Kho sách</router-link>
            </li>
            <li>
              <router-link to="/rules" class="text-muted footer-link">Quy định mượn sách</router-link>
            </li>
            <li>
              <router-link to="/history" class="text-muted footer-link">Lịch sử mượn trả</router-link>
            </li>
            <li>
              <router-link to="/profile" class="text-muted footer-link">Hồ sơ cá nhân</router-link>
            </li>
          </ul>
        </div>

        <div class="col-6 col-lg-4">
          <h6 class="fw-bold small text-uppercase text-secondary mb-2.5">Thông tin liên hệ</h6>
          <ul class="list-unstyled small text-muted mb-0 d-flex flex-column gap-1.5">
            <li>
              <i class="fa-solid fa-location-dot text-library me-2"></i>Khu II, Đường 3/2, Ninh Kiều, Cần Thơ
            </li>
            <li>
              <i class="fa-regular fa-clock text-library me-2"></i>Thứ 2 – Thứ 7: 07:30 – 17:30
            </li>
            <li>
              <i class="fa-solid fa-phone text-library me-2"></i>(0292) 3832 663 — Quầy Thủ thư
            </li>
            <li>
              <i class="fa-regular fa-envelope text-library me-2"></i>thuvien@library.vn
            </li>
          </ul>
        </div>
      </div>

      <hr class="my-3 text-muted opacity-25" />
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-center small text-muted gap-2">
        <span>© {{ new Date().getFullYear() }} Thư viện Tri Thức — Cổng Độc giả.</span>
        <span>Hạn mức: 5 cuốn • Giữ chỗ: 2 ngày • Thời hạn mượn: 14 ngày</span>
      </div>
    </div>
  </footer>
</template>

<script setup>
import logoImg from "@/assets/logo.png";
</script>

<style scoped>
.footer-link:hover {
  color: #0f4c81 !important;
  text-decoration: underline;
}

.gap-1\.5 {
  gap: 0.4rem;
}

.mb-2\.5 {
  margin-bottom: 0.65rem;
}
</style>
