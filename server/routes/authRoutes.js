const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  uploadProfilePicture
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const uploadProfileImage = require("../middleware/uploadProfileImage");

// Registration
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Current logged-in user
router.get("/me", protect, getCurrentUser);

// Update Student Profile
router.put("/profile", protect, updateUserProfile);

// Upload Profile Picture
router.post(
  "/profile-picture",
  protect,
  uploadProfileImage.single("profilePicture"),
  uploadProfilePicture
);

module.exports = router;