const express = require("express");
const authController = require("../controllers/auth.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { uploadAvatar } = require("../middlewares/upload.middleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login/reader", authController.loginReader);
router.post("/login/staff", authController.loginStaff);
router.get("/me", verifyToken, authController.getMe);
router.put("/profile", verifyToken, uploadAvatar, authController.updateProfile);
router.put("/change-password", verifyToken, authController.changePassword);

module.exports = router;
