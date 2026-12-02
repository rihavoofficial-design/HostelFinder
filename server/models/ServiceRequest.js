const mongoose = require("mongoose");

const serviceRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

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
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    serviceArea: {
      type: String,
      required: true,
      trim: true
    },

    serviceAddress: {
      type: String,
      required: true,
      trim: true
    },

    contactNumber: {
      type: String,
      required: true,
      trim: true
    },

    preferredDate: {
      type: Date,
      required: true
    },

    agreedCharges: {
      type: Number,
      default: null,
      min: 0
    },

    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "in_progress",
        "completed",
        "cancelled"
      ],
      default: "pending"
    },

    providerResponse: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

serviceRequestSchema.index({
  serviceCategory: 1,
  serviceArea: 1,
  status: 1
});

serviceRequestSchema.index({
  student: 1,
  createdAt: -1
});

serviceRequestSchema.index({
  provider: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "ServiceRequest",
  serviceRequestSchema
);