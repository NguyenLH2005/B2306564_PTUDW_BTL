const express = require("express");
const shelfController = require("../controllers/shelf.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/", shelfController.list);
router.get("/:id", shelfController.getById);
router.post("/", verifyToken, authorize("STAFF", "ADMIN"), shelfController.create);
router.put("/:id", verifyToken, authorize("STAFF", "ADMIN"), shelfController.update);
router.delete("/:id", verifyToken, authorize("ADMIN"), shelfController.remove);

module.exports = router;
