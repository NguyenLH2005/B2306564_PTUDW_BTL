const express = require("express");
const categoryController = require("../controllers/category.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/", categoryController.list);
router.get("/:id", categoryController.getById);
router.post("/", verifyToken, authorize("STAFF", "ADMIN"), categoryController.create);
router.put("/:id", verifyToken, authorize("STAFF", "ADMIN"), categoryController.update);
router.delete("/:id", verifyToken, authorize("ADMIN"), categoryController.remove);

module.exports = router;
