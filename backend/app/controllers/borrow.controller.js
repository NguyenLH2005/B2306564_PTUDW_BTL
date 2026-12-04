const borrowService = require("../services/borrow.service");

async function create(req, res) {
    const data = await borrowService.createBorrow(req.user, req.body);
    res.status(201).json({
        success: true,
        message: "Đăng ký mượn sách thành công. Vui lòng chờ thủ thư duyệt.",
        data,
    });
}

async function listMy(req, res) {
    const result = await borrowService.listMyBorrows(req.user, req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function listAll(req, res) {
    const result = await borrowService.listAllBorrows(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getById(req, res) {
    const data = await borrowService.getBorrowById(req.params.id, req.user);
    res.json({
        success: true,
        data,
    });
}

async function approve(req, res) {
    const data = await borrowService.approveBorrow(req.params.id, req.user);
    res.json({
        success: true,
        message: "Duyệt phiếu mượn thành công.",
        data,
    });
}

async function reject(req, res) {
    const data = await borrowService.rejectBorrow(req.params.id, req.user, req.body);
    res.json({
        success: true,
        message: "Đã từ chối phiếu mượn.",
        data,
    });
}

async function cancel(req, res) {
    const data = await borrowService.cancelBorrow(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã hủy phiếu mượn.",
        data,
    });
}

async function handover(req, res) {
    const data = await borrowService.handoverBorrow(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã giao sách cho độc giả.",
        data,
    });
}

async function extend(req, res) {
    const data = await borrowService.extendBorrow(req.params.id, req.user);
    res.json({
        success: true,
        message: "Gia hạn mượn sách (+7 ngày) thành công.",
        data,
    });
}

async function returnBook(req, res) {
    const data = await borrowService.returnBorrow(req.params.id, req.user, req.body);
    res.json({
        success: true,
        message: "Nhận trả sách thành công.",
        data,
    });
}

async function payFine(req, res) {
    const data = await borrowService.payFine(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã xác nhận thu tiền phạt.",
        data,
    });
}

module.exports = {
    create,
    listMy,
    listAll,
    getById,
    approve,
    reject,
    cancel,
    handover,
    extend,
    returnBook,
    payFine,
};
