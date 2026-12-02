const mongoose = require("mongoose");

const safepayWebhookEventSchema = new mongoose.Schema(
  {
    eventToken: {
      type: String,
      required: true,
      unique: true
    },

    eventType: {
      type: String,
      required: true
    },

    tracker: {
      type: String,
      default: null
    },

    orderId: {
      type: String,
      default: null
    },

    status: {
      type: String,
      enum: ["processing", "processed", "failed"],
      default: "processing"
    },

    processedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "SafepayWebhookEvent",
  safepayWebhookEventSchema
);