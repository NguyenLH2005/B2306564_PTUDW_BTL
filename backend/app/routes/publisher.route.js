const express = require("express");
const publisherController = require("../controllers/publisher.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/", publisherController.list);
router.get("/:id", publisherController.getById);
router.post("/", verifyToken, authorize("STAFF", "ADMIN"), publisherController.create);
router.put("/:id", verifyToken, authorize("STAFF", "ADMIN"), publisherController.update);
router.delete("/:id", verifyToken, authorize("ADMIN"), publisherController.remove);

module.exports = router;
