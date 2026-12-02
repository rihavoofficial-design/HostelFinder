const express = require("express");
const router = express.Router();

const {
  createCheckout,
  getMyPayments,
  getPaymentDetails
} = require("../controllers/paymentController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Student creates payment checkout
router.post(
  "/checkout",
  protect,
  authorizeRoles("student"),
  createCheckout
);

// Student views payment history
router.get(
  "/my-payments",
  protect,
  authorizeRoles("student"),
  getMyPayments
);

// Student views a specific payment
router.get(
  "/:id",
  protect,
  authorizeRoles("student"),
  getPaymentDetails
);

module.exports = router;