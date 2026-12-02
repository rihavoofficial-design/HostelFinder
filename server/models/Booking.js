const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hostel",
      required: true,
      index: true
    },

    // Student account is optional for offline walk-in bookings.
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    studentName: {
      type: String,
      required: true,
      trim: true
    },

    contactNumber: {
      type: String,
      required: true,
      trim: true
    },

    checkInDate: {
      type: Date,
      required: true
    },

    requestedBeds: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: "Requested beds must be a whole number."
      }
    },

    // Room is an embedded subdocument inside Hostel.
    room: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    // Exact embedded bed IDs assigned to this booking.
    beds: [
      {
        type: mongoose.Schema.Types.ObjectId
      }
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    bookingSource: {
      type: String,
      enum: ["online", "offline"],
      default: "online"
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Useful indexes for student and hostel booking queries.
bookingSchema.index({ student: 1, createdAt: -1 });
bookingSchema.index({ hostel: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);