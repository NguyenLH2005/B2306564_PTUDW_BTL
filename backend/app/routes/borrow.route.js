const express = require("express");
const borrowController = require("../controllers/borrow.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(verifyToken);

router.post("/", authorize("USER"), borrowController.create);
router.get("/my", authorize("USER"), borrowController.listMy);
router.get("/", authorize("STAFF", "ADMIN"), borrowController.listAll);
router.get("/:id", borrowController.getById);

router.patch("/:id/approve", authorize("STAFF", "ADMIN"), borrowController.approve);
router.patch("/:id/reject", authorize("STAFF", "ADMIN"), borrowController.reject);
router.patch("/:id/handover", authorize("STAFF", "ADMIN"), borrowController.handover);
router.patch("/:id/return", authorize("STAFF", "ADMIN"), borrowController.returnBook);
router.patch("/:id/pay-fine", authorize("STAFF", "ADMIN"), borrowController.payFine);

router.patch("/:id/cancel", borrowController.cancel);
router.patch("/:id/extend", borrowController.extend);

module.exports = router;
