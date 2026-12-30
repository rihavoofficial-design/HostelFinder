const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    type: {
      type: String,
      enum: [
        // Service request notifications
        "service_request_created",
        "service_request_accepted",
        "service_request_rejected",

        // Quotation notifications
        "service_quotation_received",
        "service_quotation_accepted",
        "service_quotation_rejected",
        "service_quotation_withdrawn",

        // Service progress notifications
        "service_started",
        "service_completed",

        // Review notifications
        "review_received"
      ],
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    },

    relatedServiceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      default: null
    },

    isRead: {
      type: Boolean,
      default: false
    },

    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Notification lookup performance
notificationSchema.index({
  recipient: 1,
  isRead: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "Notification",
  notificationSchema
);