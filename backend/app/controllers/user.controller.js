const userService = require("../services/user.service");

// ==================== READERS ====================

async function listReaders(req, res) {
    const result = await userService.listReaders(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getReaderDetail(req, res) {
    const data = await userService.getReaderDetail(req.params.id);
    res.json({
        success: true,
        data,
    });
}

async function updateReader(req, res) {
    const data = await userService.updateReader(req.params.id, req.body);
    res.json({
        success: true,
        message: "Cập nhật thông tin độc giả thành công.",
        data,
    });
}

async function lockReader(req, res) {
    const data = await userService.lockReader(req.params.id, req.body);
    res.json({
        success: true,
        message: "Đã khóa thẻ độc giả.",
        data,
    });
}

async function unlockReader(req, res) {
    const data = await userService.unlockReader(req.params.id);
    res.json({
        success: true,
        message: "Đã mở khóa thẻ độc giả.",
        data,
    });
}

async function unblacklistReader(req, res) {
    const data = await userService.unblacklistReader(req.params.id);
    res.json({
        success: true,
        message: "Đã gỡ độc giả khỏi danh sách đen.",
        data,
    });
}

async function softDeleteReader(req, res) {
    const data = await userService.softDeleteReader(req.params.id);
    res.json({
        success: true,
        message: "Đã xóa mềm độc giả thành công.",
        data,
    });
}

async function restoreReader(req, res) {
    const data = await userService.restoreReader(req.params.id);
    res.json({
        success: true,
        message: "Khôi phục độc giả thành công.",
        data,
    });
}

// ==================== STAFFS ====================

async function listStaffs(req, res) {
    const result = await userService.listStaffs(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getStaffDetail(req, res) {
    const data = await userService.getStaffDetail(req.params.id);
    res.json({
        success: true,
        data,
    });
}

async function createStaff(req, res) {
    const data = await userService.createStaff(req.body);
    res.status(201).json({
        success: true,
        message: "Thêm nhân viên thành công.",
        data,
    });
}

async function updateStaff(req, res) {
    const data = await userService.updateStaff(req.params.id, req.body, req.user);
    res.json({
        success: true,
        message: "Cập nhật thông tin nhân viên thành công.",
        data,
    });
}

async function changeStaffRole(req, res) {
    const data = await userService.changeStaffRole(req.params.id, req.body, req.user);
    res.json({
        success: true,
        message: "Đổi vai trò nhân viên thành công.",
        data,
    });
}

async function lockStaff(req, res) {
    const data = await userService.lockStaff(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã khóa tài khoản nhân viên.",
        data,
    });
}

async function unlockStaff(req, res) {
    const data = await userService.unlockStaff(req.params.id);
    res.json({
        success: true,
        message: "Đã mở khóa tài khoản nhân viên.",
        data,
    });
}

async function softDeleteStaff(req, res) {
    const data = await userService.softDeleteStaff(req.params.id, req.user);
    res.json({
        success: true,
        message: "Đã xóa mềm nhân viên thành công.",
        data,
    });
}

async function restoreStaff(req, res) {
    const data = await userService.restoreStaff(req.params.id);
    res.json({
        success: true,
        message: "Khôi phục nhân viên thành công.",
        data,
    });
}

module.exports = {
    listReaders,
    getReaderDetail,
    updateReader,
    lockReader,
    unlockReader,
    unblacklistReader,
    softDeleteReader,
    restoreReader,
    listStaffs,
    getStaffDetail,
    createStaff,
    updateStaff,
    changeStaffRole,
    lockStaff,
    unlockStaff,
    softDeleteStaff,
    restoreStaff,
};
