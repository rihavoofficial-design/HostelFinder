const express = require("express");
const router = express.Router();

const {
  createReview,
  getProviderReviews
} = require("../controllers/reviewController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Student: Submit Review
router.post(
  "/",
  protect,
  authorizeRoles("student"),
  createReview
);

// Service Provider: View Reviews
router.get(
  "/provider",
  protect,
  authorizeRoles("service_provider"),
  getProviderReviews
);

module.exports = router;