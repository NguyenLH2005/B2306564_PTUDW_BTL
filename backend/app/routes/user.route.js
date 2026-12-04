const express = require("express");
const userController = require("../controllers/user.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(verifyToken);

// Reader management (STAFF + ADMIN; unblacklist is ADMIN only)
router.get("/readers", authorize("STAFF", "ADMIN"), userController.listReaders);
router.get("/readers/:id", authorize("STAFF", "ADMIN"), userController.getReaderDetail);
router.put("/readers/:id", authorize("STAFF", "ADMIN"), userController.updateReader);
router.patch("/readers/:id/lock", authorize("STAFF", "ADMIN"), userController.lockReader);
router.patch("/readers/:id/unlock", authorize("STAFF", "ADMIN"), userController.unlockReader);
router.patch("/readers/:id/unblacklist", authorize("ADMIN"), userController.unblacklistReader);
router.delete("/readers/:id", authorize("STAFF", "ADMIN"), userController.softDeleteReader);
router.patch("/readers/:id/restore", authorize("STAFF", "ADMIN"), userController.restoreReader);

// Staff management (ADMIN only)
router.get("/staffs", authorize("ADMIN"), userController.listStaffs);
router.get("/staffs/:id", authorize("ADMIN"), userController.getStaffDetail);
router.post("/staffs", authorize("ADMIN"), userController.createStaff);
router.put("/staffs/:id", authorize("ADMIN"), userController.updateStaff);
router.patch("/staffs/:id/role", authorize("ADMIN"), userController.changeStaffRole);
router.patch("/staffs/:id/lock", authorize("ADMIN"), userController.lockStaff);
router.patch("/staffs/:id/unlock", authorize("ADMIN"), userController.unlockStaff);
router.delete("/staffs/:id", authorize("ADMIN"), userController.softDeleteStaff);
router.patch("/staffs/:id/restore", authorize("ADMIN"), userController.restoreStaff);

module.exports = router;
