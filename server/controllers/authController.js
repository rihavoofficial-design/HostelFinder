const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// =====================================
// SERVICE CATEGORIES
// =====================================

const SERVICE_CATEGORIES = [
  "cleaning",
  "electrician",
  "plumber",
  "laundry",
  "water_supplier",
  "internet_technician",
  "carpenter",
  "security",
  "other",
  "motor_repair",
  "lighting_installation",
  "ac_repair",
  "painting",
  "general_maintenance"
];

// =====================================
// GENERATE JWT TOKEN
// =====================================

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

// =====================================
// PREPARE SAFE USER RESPONSE
// =====================================

const formatUser = (user) => {
  const categories =
    Array.isArray(user.serviceCategories) &&
    user.serviceCategories.length > 0
      ? [...new Set(user.serviceCategories)]
      : user.serviceCategory
        ? [user.serviceCategory]
        : [];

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

    // Service Provider Profile
    serviceCategory: user.serviceCategory || "",
    serviceCategories: categories,
    serviceDescription: user.serviceDescription || "",
    serviceArea: user.serviceArea || "",
    serviceCharges: user.serviceCharges ?? 0,
    experienceYears: user.experienceYears ?? 0
  };
};

// =====================================
// VALIDATE SERVICE CATEGORIES
// =====================================

const validateServiceCategories = (categories) => {
  if (!Array.isArray(categories)) {
    return false;
  }

  if (categories.length === 0) {
    return false;
  }

  return categories.every(
    (category) =>
      typeof category === "string" &&
      SERVICE_CATEGORIES.includes(category)
  );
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
      serviceCategories,
      serviceDescription,
      serviceArea,
      serviceCharges,
      experienceYears
    } = req.body;

    if (!fullName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields."
      });
    }

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration information."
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

    let providerCategories = [];

    if (userRole === "service_provider") {
      if (serviceCategories !== undefined) {
        if (!validateServiceCategories(serviceCategories)) {
          return res.status(400).json({
            success: false,
            message: "Please select valid service categories."
          });
        }

        providerCategories = [...new Set(serviceCategories)];
      }

      if (serviceCategory) {
        if (!SERVICE_CATEGORIES.includes(serviceCategory)) {
          return res.status(400).json({
            success: false,
            message: "Invalid service category."
          });
        }

        if (!providerCategories.includes(serviceCategory)) {
          providerCategories.unshift(serviceCategory);
        }
      }

      if (providerCategories.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one service category."
        });
      }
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
      phone: phone.trim(),
      role: userRole,

      serviceCategory:
        userRole === "service_provider"
          ? providerCategories[0]
          : undefined,

      serviceCategories:
        userRole === "service_provider"
          ? providerCategories
          : [],

      serviceDescription:
        userRole === "service_provider"
          ? serviceDescription || ""
          : undefined,

      serviceArea:
        userRole === "service_provider"
          ? serviceArea || ""
          : undefined,

      serviceCharges:
        userRole === "service_provider"
          ? Number(serviceCharges) || 0
          : undefined,

      experienceYears:
        userRole === "service_provider"
          ? Number(experienceYears) || 0
          : undefined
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
        console.error(
          "Old Profile Image Delete Error:",
          deleteError
        );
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

    // =================================
    // COMMON PROFILE FIELDS
    // =================================

    const commonFields = [
      "fullName",
      "phone",
      "university",
      "department",
      "gender",
      "city",
      "address",
      "profilePicture"
    ];

    for (const field of commonFields) {
      if (
        !Object.prototype.hasOwnProperty.call(
          req.body,
          field
        )
      ) {
        continue;
      }

      const value = req.body[field];

      if (typeof value !== "string") {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`
        });
      }

      if (
        (field === "fullName" || field === "phone") &&
        !value.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} cannot be empty.`
        });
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

      user[field] = value.trim();
    }

    // =================================
    // DATE OF BIRTH
    // =================================

    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        "dateOfBirth"
      )
    ) {
      const value = req.body.dateOfBirth;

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
    }

    // =================================
    // SERVICE PROVIDER PROFILE
    // =================================

    if (user.role === "service_provider") {

      let updatedCategories = null;

      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "serviceCategories"
        )
      ) {
        const categories = req.body.serviceCategories;

        if (!validateServiceCategories(categories)) {
          return res.status(400).json({
            success: false,
            message: "Select at least one valid service category."
          });
        }

        updatedCategories = [...new Set(categories)];
      }

      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "serviceCategory"
        )
      ) {
        const category = req.body.serviceCategory;

        if (!SERVICE_CATEGORIES.includes(category)) {
          return res.status(400).json({
            success: false,
            message: "Invalid service category."
          });
        }

        if (!updatedCategories) {
          updatedCategories = Array.isArray(user.serviceCategories)
            ? [...user.serviceCategories]
            : [];
        }

        if (!updatedCategories.includes(category)) {
          updatedCategories.unshift(category);
        }
      }

      if (updatedCategories) {
        user.serviceCategories = updatedCategories;
        user.serviceCategory = updatedCategories[0];
      }

      // Description
      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "serviceDescription"
        )
      ) {
        if (
          typeof req.body.serviceDescription !== "string"
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid service description."
          });
        }

        user.serviceDescription =
          req.body.serviceDescription.trim();
      }

      // Service Area
      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "serviceArea"
        )
      ) {
        if (typeof req.body.serviceArea !== "string") {
          return res.status(400).json({
            success: false,
            message: "Invalid service area."
          });
        }

        user.serviceArea = req.body.serviceArea.trim();
      }

      // Service Charges
      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "serviceCharges"
        )
      ) {
        const charges = Number(req.body.serviceCharges);

        if (
          !Number.isFinite(charges) ||
          charges < 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Service charges must be a valid positive amount."
          });
        }

        user.serviceCharges = charges;
      }

      // Experience Years
      if (
        Object.prototype.hasOwnProperty.call(
          req.body,
          "experienceYears"
        )
      ) {
        const experience = Number(req.body.experienceYears);

        if (
          !Number.isInteger(experience) ||
          experience < 0 ||
          experience > 60
        ) {
          return res.status(400).json({
            success: false,
            message: "Experience must be between 0 and 60 years."
          });
        }

        user.experienceYears = experience;
      }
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