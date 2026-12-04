<template>
  <div class="container py-4">
    <!-- Header Banner -->
    <div class="hero-banner p-4 p-md-5 mb-4">
      <div class="position-relative" style="z-index: 1">
        <span class="badge bg-white bg-opacity-25 text-white rounded-pill px-3 py-2 mb-3">
          <i class="fa-solid fa-scale-balanced me-1.5"></i>Quy chế phục vụ bạn đọc
        </span>
        <h2 class="fw-bold mb-2">Quy định mượn – trả sách & Biểu phí phạt</h2>
        <p class="text-white text-opacity-75 mb-0" style="max-width: 720px">
          Nắm rõ hạn mức giữ chỗ, thời gian nhận sách, quyền gia hạn và chính sách bảo quản tài liệu
          để sử dụng dịch vụ thư viện thuận tiện nhất.
        </p>
      </div>
    </div>

    <!-- 4 Core Limits -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-lg-3">
        <div class="lib-card p-4 h-100 text-center">
          <div class="rule-circle bg-primary-subtle text-primary mx-auto mb-3">
            <i class="fa-solid fa-layer-group fs-4"></i>
          </div>
          <div class="fs-2 fw-bold text-library tabular-nums">5 cuốn</div>
          <h6 class="fw-bold text-dark mt-1">Hạn mức giữ chỗ</h6>
          <p class="small text-muted mb-0">
            Tối đa 5 phiếu đang <strong>Chờ duyệt</strong>, <strong>Đã duyệt</strong> hoặc
            <strong>Đang mượn</strong> cùng lúc; không mượn trùng cuốn đang giữ.
          </p>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-lg-3">
        <div class="lib-card p-4 h-100 text-center">
          <div class="rule-circle bg-info-subtle text-info-emphasis mx-auto mb-3">
            <i class="fa-solid fa-hourglass-half fs-4"></i>
          </div>
          <div class="fs-2 fw-bold text-library tabular-nums">2 ngày</div>
          <h6 class="fw-bold text-dark mt-1">Thời hạn giữ sách</h6>
          <p class="small text-muted mb-0">
            Sau khi thủ thư duyệt phiếu, bạn cần đến quầy nhận sách trong vòng 2 ngày; quá hạn phiếu tự
            động hủy giữ chỗ.
          </p>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-lg-3">
        <div class="lib-card p-4 h-100 text-center">
          <div class="rule-circle bg-success-subtle text-success mx-auto mb-3">
            <i class="fa-regular fa-calendar-check fs-4"></i>
          </div>
          <div class="fs-2 fw-bold text-library tabular-nums">14 ngày</div>
          <h6 class="fw-bold text-dark mt-1">Thời hạn mượn chuẩn</h6>
          <p class="small text-muted mb-0">
            Tính từ ngày nhận sách tại quầy. Được gia hạn trực tuyến tối đa <strong>1 lần (+7 ngày)</strong> nếu chưa quá hạn.
          </p>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-lg-3">
        <div class="lib-card p-4 h-100 text-center">
          <div class="rule-circle bg-warning-subtle text-warning mx-auto mb-3">
            <i class="fa-solid fa-shield-halved fs-4"></i>
          </div>
          <div class="fs-2 fw-bold text-danger tabular-nums">3 lần</div>
          <h6 class="fw-bold text-dark mt-1">Ngưỡng danh sách đen</h6>
          <p class="small text-muted mb-0">
            Tích lũy từ 3 lần vi phạm (trễ hạn hoặc làm mất sách), thẻ tự động chuyển sang
            <strong>Danh sách đen</strong>.
          </p>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <!-- Borrow Workflow & Eligibility -->
      <div class="col-lg-6">
        <div class="lib-card p-4 h-100">
          <h5 class="fw-bold text-library mb-3">
            <i class="fa-solid fa-route me-2"></i>Quy trình mượn – trả sách
          </h5>
          <div class="d-flex flex-column gap-3 mb-4">
            <div class="d-flex gap-3">
              <span class="step-badge">1</span>
              <div>
                <div class="fw-bold text-dark">Đăng ký giữ chỗ trực tuyến</div>
                <div class="small text-muted">
                  Chọn sách còn bản khả dụng trong kho và gửi yêu cầu (trạng thái <strong>Chờ duyệt</strong>). Bạn có thể hủy trước khi nhận sách.
                </div>
              </div>
            </div>
            <div class="d-flex gap-3">
              <span class="step-badge">2</span>
              <div>
                <div class="fw-bold text-dark">Thủ thư duyệt & giữ sách 2 ngày</div>
                <div class="small text-muted">
                  Khi được duyệt (<strong>Đã duyệt</strong>), hệ thống gửi thông báo kèm hạn chót đến quầy nhận sách.
                </div>
              </div>
            </div>
            <div class="d-flex gap-3">
              <span class="step-badge">3</span>
              <div>
                <div class="fw-bold text-dark">Nhận sách & theo dõi hạn trả 14 ngày</div>
                <div class="small text-muted">
                  Xuất trình mã thẻ độc giả tại quầy để nhận sách (<strong>Đang mượn</strong>). Nếu cần thêm thời gian, hãy bấm <strong>Gia hạn +7 ngày</strong> trước khi hết hạn.
                </div>
              </div>
            </div>
            <div class="d-flex gap-3">
              <span class="step-badge">4</span>
              <div>
                <div class="fw-bold text-dark">Trả sách & kiểm tra tình trạng</div>
                <div class="small text-muted">
                  Thủ thư xác nhận tình trạng sách khi trả (<strong>Đã trả</strong>) và ghi nhận phí phạt nếu có.
                </div>
              </div>
            </div>
          </div>

          <div class="p-3 rounded-4 bg-library-soft border border-primary-subtle">
            <h6 class="fw-bold text-library mb-2">
              <i class="fa-solid fa-user-check me-1.5"></i>Điều kiện để được đăng ký mượn
            </h6>
            <ul class="small mb-0 ps-3 d-flex flex-column gap-1 text-dark">
              <li>Thẻ độc giả ở trạng thái <strong>Hoạt động</strong> (không bị Khóa hay thuộc Danh sách đen).</li>
              <li>Không có sách đang mượn bị quá hạn chưa trả.</li>
              <li>Không còn khoản tiền phạt <strong>Chưa thanh toán</strong>.</li>
              <li>Tổng số phiếu đang chiếm chỗ chưa vượt quá 5 cuốn.</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Fine Schedule & Library Info -->
      <div class="col-lg-6 d-flex flex-column gap-4">
        <div class="lib-card p-4">
          <h5 class="fw-bold text-library mb-3">
            <i class="fa-solid fa-file-invoice-dollar me-2"></i>Biểu phí phạt & Bồi thường
          </h5>
          <div class="table-responsive">
            <table class="table table-bordered align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th>Trường hợp vi phạm</th>
                  <th>Mức phạt áp dụng</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="fw-semibold">Trả sách trễ hạn</td>
                  <td class="fw-bold text-danger tabular-nums">2.000 đ / ngày</td>
                  <td class="text-muted">Tối đa 100% đơn giá sách; +1 lần vi phạm</td>
                </tr>
                <tr>
                  <td class="fw-semibold">Làm rách / hư hỏng nhẹ</td>
                  <td class="fw-bold text-warning-emphasis tabular-nums">25% đơn giá sách</td>
                  <td class="text-muted">Bong gáy nhẹ, quăn trang ít</td>
                </tr>
                <tr>
                  <td class="fw-semibold">Làm rách / hư hỏng nặng</td>
                  <td class="fw-bold text-danger tabular-nums">50% đơn giá sách</td>
                  <td class="text-muted">Rách nhiều trang, thấm nước, có thể loại bỏ khỏi kho</td>
                </tr>
                <tr>
                  <td class="fw-semibold">Làm mất sách</td>
                  <td class="fw-bold text-danger tabular-nums">100% đơn giá + 20.000 đ</td>
                  <td class="text-muted">Gồm phí xử lý nghiệp vụ; +1 lần vi phạm</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="small text-muted mt-3 mb-0">
            <i class="fa-solid fa-circle-info text-library me-1"></i>
            Các khoản phạt được thanh toán trực tiếp bằng tiền mặt tại quầy thủ thư để mở lại quyền mượn sách.
          </div>
        </div>

        <div class="lib-card p-4">
          <h5 class="fw-bold text-library mb-3">
            <i class="fa-solid fa-building-columns me-2"></i>Thông tin Thư viện Tri Thức
          </h5>
          <div class="row g-3 small">
            <div class="col-sm-6">
              <div class="text-muted">Địa điểm</div>
              <div class="fw-semibold text-dark">Khu II, Đường 3/2, Ninh Kiều, TP. Cần Thơ</div>
            </div>
            <div class="col-sm-6">
              <div class="text-muted">Giờ mở cửa phục vụ</div>
              <div class="fw-semibold text-dark">Thứ 2 – Thứ 7: 07:30 – 17:30</div>
            </div>
            <div class="col-sm-6">
              <div class="text-muted">Điện thoại quầy Thủ thư</div>
              <div class="fw-semibold text-dark tabular-nums">(0292) 3832 663</div>
            </div>
            <div class="col-sm-6">
              <div class="text-muted">Email hỗ trợ bạn đọc</div>
              <div class="fw-semibold text-dark">thuvien@library.vn</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rule-circle {
  width: 58px;
  height: 58px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-badge {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #0f4c81;
  color: #ffffff;
  font-weight: 700;
  font-size: 0.85rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.me-1\.5 {
  margin-right: 0.35rem;
}
</style>
