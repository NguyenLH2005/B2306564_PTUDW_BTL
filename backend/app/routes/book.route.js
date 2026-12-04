const express = require("express");
const bookController = require("../controllers/book.controller");
const { verifyToken, optionalAuth, authorize } = require("../middlewares/auth.middleware");
const { uploadCover } = require("../middlewares/upload.middleware");

const router = express.Router();

router.get("/", optionalAuth, bookController.list);
router.get("/:id", optionalAuth, bookController.getById);
router.post("/", verifyToken, authorize("STAFF", "ADMIN"), uploadCover, bookController.create);
router.put("/:id", verifyToken, authorize("STAFF", "ADMIN"), uploadCover, bookController.update);
router.delete("/:id", verifyToken, authorize("STAFF", "ADMIN"), bookController.remove);
router.patch("/:id/restore", verifyToken, authorize("STAFF", "ADMIN"), bookController.restore);

module.exports = router;
