const express = require("express");
const router = express.Router();

// Controller functions
const {
  createBedListing,
  getAvailableBedListings,
  getMyBedListings,
  getBedListingDetails,
  withdrawBedListing,
  getOwnerBedListingRequests,
  updateBedListingApproval
} = require("../controllers/bedListingController");

// Authentication middleware
const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");


// =====================================
// OWNER ROUTES
// =====================================

// OWNER - GET PENDING BED SHARING REQUESTS
router.get(
  "/owner-requests",
  protect,
  authorizeRoles("owner"),
  getOwnerBedListingRequests
);

// OWNER - APPROVE OR REJECT BED SHARING REQUEST
router.put(
  "/:id/owner-approval",
  protect,
  authorizeRoles("owner"),
  updateBedListingApproval
);


// =====================================
// STUDENT ROUTES
// =====================================

// STUDENT - CREATE BED LISTING
router.post(
  "/",
  protect,
  authorizeRoles("student"),
  createBedListing
);

// STUDENT - GET AVAILABLE LISTINGS
router.get(
  "/",
  protect,
  authorizeRoles("student"),
  getAvailableBedListings
);

// STUDENT - GET OWN LISTINGS
router.get(
  "/my-listings",
  protect,
  authorizeRoles("student"),
  getMyBedListings
);

// STUDENT - WITHDRAW LISTING
router.put(
  "/:id/withdraw",
  protect,
  authorizeRoles("student"),
  withdrawBedListing
);

// STUDENT - GET LISTING DETAILS
router.get(
  "/:id",
  protect,
  authorizeRoles("student"),
  getBedListingDetails
);


module.exports = router;