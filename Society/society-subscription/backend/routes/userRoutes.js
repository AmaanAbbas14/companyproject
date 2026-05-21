const express = require("express");
const { userLogin, userSignup } = require("../controllers/authController");
const { userDashboard, subscriptionHistory, subscriptionDetail, paymentReceipt, accountStatement, updateProfile, changePassword } = require("../controllers/userController");
const { saveNotificationToken, listNotifications } = require("../controllers/notificationController");
const { createResidentRequest, listMyResidentRequests } = require("../controllers/operationsController");
const { classifyUserRequest, residentChat } = require("../controllers/aiController");
const { auth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.post("/login", asyncHandler(userLogin));
router.post("/signup", asyncHandler(userSignup));

router.use(auth, requireRole("resident"));
router.get("/dashboard", asyncHandler(userDashboard));
router.get("/subscriptions", asyncHandler(subscriptionHistory));
router.get("/subscriptions/:year/:month", asyncHandler(subscriptionDetail));
router.get("/receipt/:id", asyncHandler(paymentReceipt));
router.get("/statement", asyncHandler(accountStatement));
router.put("/profile", asyncHandler(updateProfile));
router.put("/profile/password", asyncHandler(changePassword));
router.post("/notifications/token", asyncHandler(saveNotificationToken));
router.get("/notifications", asyncHandler(listNotifications));
router.post("/requests", asyncHandler(createResidentRequest));
router.get("/requests", asyncHandler(listMyResidentRequests));
router.post("/requests/classify", asyncHandler(classifyUserRequest));
router.post("/ai/chat", asyncHandler(residentChat));

module.exports = router;
