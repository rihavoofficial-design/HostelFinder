const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      minlength: 6
    },

    phone: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["student", "owner", "service_provider", "admin"],
      default: "student"
    },

    // Student Profile Details
    university: {
      type: String,
      trim: true,
      default: ""
    },

    department: {
      type: String,
      trim: true,
      default: ""
    },

    dateOfBirth: {
      type: Date,
      default: null
    },

    gender: {
      type: String,
      enum: ["", "male", "female", "other", "prefer_not_to_say"],
      default: ""
    },

    city: {
      type: String,
      trim: true,
      default: ""
    },

    address: {
      type: String,
      trim: true,
      default: ""
    },

    profilePicture: {
      type: String,
      default: ""
    },

    // Service Provider Details
    serviceCategory: {
      type: String,
      enum: [
        "cleaning",
        "electrician",
        "plumber",
        "laundry",
        "water_supplier",
        "internet_technician",
        "carpenter",
        "security",
        "other"
      ],
      required: function () {
        return this.role === "service_provider";
      }
    },

    serviceDescription: {
      type: String
    },

    serviceArea: {
      type: String
    },

    serviceCharges: {
      type: Number,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);