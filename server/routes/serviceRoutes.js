const express = require("express");
const router = express.Router();

const {
  createServiceRequest,
  getMyServiceRequests,
  getAvailableServiceRequests,
  getProviderServiceRequests,
  respondToServiceRequest,
  updateServiceProgress,
  cancelServiceRequest
} = require("../controllers/serviceController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// STUDENT ROUTES
router.post(
  "/",
  protect,
  authorizeRoles("student"),
  createServiceRequest
);

router.get(
  "/my-requests",
  protect,
  authorizeRoles("student"),
  getMyServiceRequests
);

router.put(
  "/:id/cancel",
  protect,
  authorizeRoles("student"),
  cancelServiceRequest
);

// SERVICE PROVIDER ROUTES
router.get(
  "/available",
  protect,
  authorizeRoles("service_provider"),
  getAvailableServiceRequests
);

router.get(
  "/provider/my-requests",
  protect,
  authorizeRoles("service_provider"),
  getProviderServiceRequests
);

router.put(
  "/:id/respond",
  protect,
  authorizeRoles("service_provider"),
  respondToServiceRequest
);

router.put(
  "/:id/progress",
  protect,
  authorizeRoles("service_provider"),
  updateServiceProgress
);

module.exports = router;