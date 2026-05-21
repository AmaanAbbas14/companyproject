const express = require("express");
const { adminLogin } = require("../controllers/authController");
const { dashboardStats, updateAdminProfile, changePassword } = require("../controllers/adminController");
const { listFlats, createFlat, getFlat, updateFlat, deleteFlat } = require("../controllers/flatController");
const { listPlans, updatePlan, editPlan } = require("../controllers/subscriptionController");
const { listMonthlyRecords, generateMonthlyRecords, markPaid, generatePendingBills } = require("../controllers/monthlyRecordController");
const { manualPayment } = require("../controllers/paymentController");
const { monthlyReport, yearlyReport, collectionTrendReport, blockWiseAnalytics } = require("../controllers/reportController");
const { listNotifications, createNotification, generateNotificationDraft } = require("../controllers/notificationController");
const { createResident, listResidents, updateUser, updateUserRole, deleteResident, exportUsersCsv, importUsersCsv } = require("../controllers/userAdminController");
const { createSociety, listSocieties } = require("../controllers/societyController");
const {
  generateAdminDashboardInsights,
  generateAdminPaymentReminder,
  generateReportSummary,
  translateAdminNotice
} = require("../controllers/aiController");
const {
  addRecoveryNote,
  listAuditLogs,
  listDefaulters,
  listPaymentEventLogs,
  listResidentRequests,
  updateResidentRequestStatus
} = require("../controllers/operationsController");
const { auth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.post("/login", asyncHandler(adminLogin));

router.use(auth, requireRole("admin"));
router.get("/dashboard", asyncHandler(dashboardStats));
router.put("/profile", asyncHandler(updateAdminProfile));
router.put("/profile/password", asyncHandler(changePassword));

router.get("/flats", asyncHandler(listFlats));
router.post("/flats", asyncHandler(createFlat));
router.get("/flats/:id", asyncHandler(getFlat));
router.put("/flats/:id", asyncHandler(updateFlat));
router.delete("/flats/:id", asyncHandler(deleteFlat));

router.get("/subscriptions", asyncHandler(listPlans));
router.post("/subscriptions", asyncHandler(updatePlan));
router.put("/subscriptions/:id", asyncHandler(editPlan));

router.get("/monthly-records", asyncHandler(listMonthlyRecords));
router.post("/monthly-records/generate", asyncHandler(generateMonthlyRecords));
router.post("/monthly-records/pending", asyncHandler(generatePendingBills));
router.post("/monthly-records/:id/mark-paid", asyncHandler(markPaid));
const { generateMonthlyRecordsPDF } = require("../controllers/pdfReports");
router.get("/monthly-records/:month/:year/pdf", auth, requireRole("admin"), generateMonthlyRecordsPDF);

router.post("/payment-entry", asyncHandler(manualPayment));

router.get("/reports/monthly", asyncHandler(monthlyReport));
router.get("/reports/yearly", asyncHandler(yearlyReport));
router.get("/reports/trends", asyncHandler(collectionTrendReport));
router.get("/reports/block-analytics", asyncHandler(blockWiseAnalytics));

router.get("/notifications", asyncHandler(listNotifications));
router.post("/notifications/generate", asyncHandler(generateNotificationDraft));
router.post("/notifications", asyncHandler(createNotification));
router.post("/notifications/translate", asyncHandler(translateAdminNotice));

router.get("/users", asyncHandler(listResidents));
router.get("/users/export", asyncHandler(exportUsersCsv));
router.post("/users/import", asyncHandler(importUsersCsv));
router.post("/users", asyncHandler(createResident));
router.put("/users/:id", asyncHandler(updateUser));
router.put("/users/:id/role", asyncHandler(updateUserRole));
router.delete("/users/:id", asyncHandler(deleteResident));
router.get("/societies", asyncHandler(listSocieties));
router.post("/societies", asyncHandler(createSociety));
router.get("/audit-logs", asyncHandler(listAuditLogs));
router.get("/resident-requests", asyncHandler(listResidentRequests));
router.put("/resident-requests/:id", asyncHandler(updateResidentRequestStatus));
router.get("/defaulters", asyncHandler(listDefaulters));
router.post("/defaulters/notes", asyncHandler(addRecoveryNote));
router.get("/payment-event-logs", asyncHandler(listPaymentEventLogs));
router.post("/ai/payment-reminder", asyncHandler(generateAdminPaymentReminder));
router.post("/ai/report-summary", asyncHandler(generateReportSummary));
router.get("/ai/dashboard-insights", asyncHandler(generateAdminDashboardInsights));

module.exports = router;
