const express = require("express");
const dashboardController = require("../controllers/dashboard.controller");
const { verifyToken, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/summary", verifyToken, authorize("STAFF", "ADMIN"), dashboardController.summary);

module.exports = router;
