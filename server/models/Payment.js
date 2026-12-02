const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      default: null
    },

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null
    },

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

    orderId: {
      type: String,
      required: true,
      unique: true
    },

    amount: {
      type: Number,
      required: true,
      min: 1
    },

    currency: {
      type: String,
      default: "PKR"
    },

    gateway: {
      type: String,
      enum: ["safepay"],
      default: "safepay"
    },

    gatewayTrackerToken: {
      type: String,
      default: null
    },

    gatewayReference: {
      type: String,
      default: null
    },

    checkoutUrl: {
      type: String,
      default: null
    },

    paymentMethod: {
      type: String,
      default: null
    },

    status: {
      type: String,
      enum: [
        "initiated",
        "pending",
        "paid",
        "failed",
        "cancelled",
        "refunded"
      ],
      default: "initiated"
    },

    paidAt: {
      type: Date,
      default: null
    },

    failureReason: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

paymentSchema.index({ student: 1, createdAt: -1 });
paymentSchema.index({ provider: 1, createdAt: -1 });
paymentSchema.index({ serviceRequest: 1 });
paymentSchema.index({ booking: 1 });

module.exports = mongoose.model("Payment", paymentSchema);