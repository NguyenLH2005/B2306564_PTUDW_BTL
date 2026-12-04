const authService = require("../services/auth.service");

async function register(req, res) {
    const data = await authService.registerReader(req.body);
    res.status(201).json({
        success: true,
        message: "Đăng ký tài khoản độc giả thành công.",
        data,
    });
}

async function loginReader(req, res) {
    const data = await authService.loginReader(req.body);
    res.json({
        success: true,
        message: "Đăng nhập thành công.",
        data,
    });
}

async function loginStaff(req, res) {
    const data = await authService.loginStaff(req.body);
    res.json({
        success: true,
        message: "Đăng nhập quản trị thành công.",
        data,
    });
}

async function getMe(req, res) {
    const data = await authService.getMe(req.user);
    res.json({
        success: true,
        data,
    });
}

async function updateProfile(req, res) {
    const data = await authService.updateProfile(req.user, req.body, req.file);
    res.json({
        success: true,
        message: "Cập nhật thông tin cá nhân thành công.",
        data,
    });
}

async function changePassword(req, res) {
    const data = await authService.changePassword(req.user, req.body);
    res.json({
        success: true,
        message: data.message,
    });
}

module.exports = {
    register,
    loginReader,
    loginStaff,
    getMe,
    updateProfile,
    changePassword,
};
