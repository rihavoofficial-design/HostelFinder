const express = require("express");
const router = express.Router();

const {
  createCheckout,
  getMyPayments,
  getPaymentDetails,
  getProviderEarnings
} = require("../controllers/paymentController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Student payment checkout
router.post(
  "/checkout",
  protect,
  authorizeRoles("student"),
  createCheckout
);

// Student payment history
router.get(
  "/my-payments",
  protect,
  authorizeRoles("student"),
  getMyPayments
);

// Service provider earnings
router.get(
  "/provider/earnings",
  protect,
  authorizeRoles("service_provider"),
  getProviderEarnings
);

// Student payment details
router.get(
  "/:id",
  protect,
  authorizeRoles("student"),
  getPaymentDetails
);

module.exports = router;