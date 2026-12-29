const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// Generate JWT Token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Prepare User Response
const formatUser = (user) => {
  return {
    id: user._id,

    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,

    // Student Profile
    university: user.university || "",
    department: user.department || "",
    dateOfBirth: user.dateOfBirth || null,
    gender: user.gender || "",
    city: user.city || "",
    address: user.address || "",
    profilePicture: user.profilePicture || "",

    // Service Provider Details
    serviceCategory: user.serviceCategory || "",
    serviceDescription: user.serviceDescription || "",
    serviceArea: user.serviceArea || "",
    serviceCharges: user.serviceCharges ?? 0
  };
};


// =====================================
// USER REGISTRATION
// =====================================

const registerUser = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      phone,
      role,
      serviceCategory,
      serviceDescription,
      serviceArea,
      serviceCharges
    } = req.body;

    if (!fullName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters."
      });
    }

    const userRole = role || "student";

    if (!["student", "owner", "service_provider"].includes(userRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role."
      });
    }

    if (userRole === "service_provider" && !serviceCategory) {
      return res.status(400).json({
        success: false,
        message: "Please select your service category."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone,
      role: userRole,

      serviceCategory:
        userRole === "service_provider" ? serviceCategory : undefined,

      serviceDescription:
        userRole === "service_provider" ? serviceDescription : undefined,

      serviceArea:
        userRole === "service_provider" ? serviceArea : undefined,

      serviceCharges:
        userRole === "service_provider" ? serviceCharges : undefined
    });

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: "Registration successful!",
      token,
      user: formatUser(newUser)
    });

  } catch (error) {
    console.error("Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed."
    });
  }
};


// =====================================
// USER LOGIN
// =====================================

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter email and password."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid password."
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Login failed."
    });
  }
};


// =====================================
// GET CURRENT LOGGED-IN USER
// =====================================

const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    return res.status(200).json({
      success: true,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Get Current User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user information."
    });
  }
};


// =====================================
// UPLOAD PROFILE PICTURE
// =====================================

const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image."
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "rihavo/profile-pictures",
          resource_type: "image"
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );

      Readable.from(req.file.buffer).pipe(stream);
    });

    // Delete previous Cloudinary image when replacing it
    if (user.profilePicture) {
      try {
        const previousUrl = user.profilePicture;
        const match = previousUrl.match(
          /\/rihavo\/profile-pictures\/([^/.]+)\./
        );

        if (match) {
          await cloudinary.uploader.destroy(
            `rihavo/profile-pictures/${match[1]}`
          );
        }
      } catch (deleteError) {
        console.error("Old Profile Image Delete Error:", deleteError);
      }
    }

    user.profilePicture = uploadResult.secure_url;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully!",
      profilePicture: user.profilePicture,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Profile Picture Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to upload profile picture."
    });
  }
};


// =====================================
// UPDATE USER PROFILE
// =====================================

const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    const allowedFields = [
      "fullName",
      "phone",
      "university",
      "department",
      "dateOfBirth",
      "gender",
      "city",
      "address",
      "profilePicture"
    ];

    for (const field of allowedFields) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) {
        continue;
      }

      const value = req.body[field];

      if (typeof value !== "string" && value !== null) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`
        });
      }

      if (field === "dateOfBirth") {
        if (!value) {
          user.dateOfBirth = null;
        } else {
          const birthDate = new Date(value);

          if (Number.isNaN(birthDate.getTime())) {
            return res.status(400).json({
              success: false,
              message: "Invalid date of birth."
            });
          }

          if (birthDate > new Date()) {
            return res.status(400).json({
              success: false,
              message: "Date of birth cannot be in the future."
            });
          }

          user.dateOfBirth = birthDate;
        }

        continue;
      }

      if (field === "gender") {
        const validGenders = [
          "",
          "male",
          "female",
          "other",
          "prefer_not_to_say"
        ];

        if (!validGenders.includes(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid gender selection."
          });
        }
      }

      if (field === "fullName" || field === "phone") {
        if (!value || !value.trim()) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty.`
          });
        }
      }

      user[field] = value === null ? "" : value.trim();
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Update Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to update profile."
    });
  }
};


// =====================================
// EXPORT FUNCTIONS
// =====================================

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  uploadProfilePicture
};