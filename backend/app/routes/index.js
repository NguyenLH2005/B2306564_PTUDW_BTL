const express = require("express");

const authRoute = require("./auth.route");
const bookRoute = require("./book.route");
const publisherRoute = require("./publisher.route");
const categoryRoute = require("./category.route");
const shelfRoute = require("./shelf.route");
const borrowRoute = require("./borrow.route");
const userRoute = require("./user.route");
const notificationRoute = require("./notification.route");
const dashboardRoute = require("./dashboard.route");

const router = express.Router();

router.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "Library Management API is running",
        timestamp: new Date().toISOString(),
    });
});

router.use("/auth", authRoute);
router.use("/books", bookRoute);
router.use("/publishers", publisherRoute);
router.use("/categories", categoryRoute);
router.use("/shelves", shelfRoute);
router.use("/borrows", borrowRoute);
router.use("/users", userRoute);
router.use("/notifications", notificationRoute);
router.use("/dashboard", dashboardRoute);

module.exports = router;
