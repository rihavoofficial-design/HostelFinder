const express = require("express");
const router = express.Router();

const {
  createServiceRequest,
  getMyServiceRequests,
  getAvailableServiceRequests,
  getProviderServiceRequests,
  respondToServiceRequest,
  submitQuotation,
  getStudentQuotations,
  acceptQuotation,
  withdrawQuotation,
  getProviderQuotations,
  updateServiceProgress,
  cancelServiceRequest
} = require("../controllers/serviceController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// =====================================
// SERVICE PROVIDER ROUTES
// =====================================

// Get all matching available service requests
router.get(
  "/available",
  protect,
  authorizeRoles("service_provider"),
  getAvailableServiceRequests
);

// Get provider's assigned jobs
router.get(
  "/provider/my-requests",
  protect,
  authorizeRoles("service_provider"),
  getProviderServiceRequests
);

// Get all quotations submitted by provider
// IMPORTANT: Keep this route BEFORE "/:id/quotations"
router.get(
  "/provider/quotations",
  protect,
  authorizeRoles("service_provider"),
  getProviderQuotations
);

// Submit a quotation for a service request
router.post(
  "/:id/quotations",
  protect,
  authorizeRoles("service_provider"),
  submitQuotation
);

// Withdraw a pending quotation
router.put(
  "/:id/quotations/:quotationId/withdraw",
  protect,
  authorizeRoles("service_provider"),
  withdrawQuotation
);

// Legacy route - kept for compatibility
router.put(
  "/:id/respond",
  protect,
  authorizeRoles("service_provider"),
  respondToServiceRequest
);

// Update assigned service job progress
router.put(
  "/:id/progress",
  protect,
  authorizeRoles("service_provider"),
  updateServiceProgress
);

// =====================================
// STUDENT ROUTES
// =====================================

// Create a new service request
router.post(
  "/",
  protect,
  authorizeRoles("student"),
  createServiceRequest
);

// Get student's own service requests
router.get(
  "/my-requests",
  protect,
  authorizeRoles("student"),
  getMyServiceRequests
);

// Get quotations submitted by providers
router.get(
  "/:id/quotations",
  protect,
  authorizeRoles("student"),
  getStudentQuotations
);

// Accept one provider's quotation
router.put(
  "/:id/quotations/:quotationId/accept",
  protect,
  authorizeRoles("student"),
  acceptQuotation
);

// Cancel a pending service request
router.put(
  "/:id/cancel",
  protect,
  authorizeRoles("student"),
  cancelServiceRequest
);

module.exports = router;