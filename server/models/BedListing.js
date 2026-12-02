const mongoose = require("mongoose");

const bedListingSchema = new mongoose.Schema(
  {
    // Original approved booking
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true
    },

    // Hostel information
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hostel",
      required: true
    },

    // Student who is offering the bed
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Exact embedded room ID
    room: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    // Exact embedded bed ID
    bed: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    listingType: {
      type: String,
      enum: ["bed_transfer", "roommate"],
      default: "bed_transfer"
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500
    },

    monthlyRent: {
      type: Number,
      required: true,
      min: 0
    },

    availableFrom: {
      type: Date,
      required: true
    },

    preferredGender: {
      type: String,
      enum: ["male", "female", "both"],
      default: "both"
    },

    contactNumber: {
      type: String,
      required: true,
      trim: true
    },

    status: {
      type: String,
      enum: [
        "available",
        "request_pending",
        "owner_approval_pending",
        "transferred",
        "rejected",
        "withdrawn"
      ],
      default: "available"
    },

    isActive: {
      type: Boolean,
      default: true
    },

    ownerApprovalRequired: {
      type: Boolean,
      default: true
    },

    approvedAt: {
      type: Date,
      default: null
    }

  },
  {
    timestamps: true
  }
);


// Prevent multiple active listings for the same booked bed.
bedListingSchema.index(
  {
    booking: 1,
    bed: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      isActive: true
    }
  }
);


// Search listings by hostel and status
bedListingSchema.index({
  hostel: 1,
  status: 1,
  createdAt: -1
});


// Student's own listings
bedListingSchema.index({
  student: 1,
  createdAt: -1
});


// Search available beds
bedListingSchema.index({
  status: 1,
  preferredGender: 1,
  availableFrom: 1
});


module.exports = mongoose.model(
  "BedListing",
  bedListingSchema
);