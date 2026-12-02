const mongoose = require("mongoose");

const BedListing = require("../models/BedListing");
const Booking = require("../models/Booking");
const Hostel = require("../models/Hostel");

const getUserId = (req) => req.user?.id || req.user?._id;

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value);
};


// =====================================
// CREATE BED LISTING - STUDENT
// =====================================

const createBedListing = async (req, res) => {
  try {
    const {
      bookingId,
      bedId,
      listingType,
      title,
      description,
      monthlyRent,
      availableFrom,
      preferredGender,
      contactNumber
    } = req.body;

    const studentId = getUserId(req);

    // Validate required fields
    if (
      !bookingId ||
      !bedId ||
      !title?.trim() ||
      !description?.trim() ||
      monthlyRent === undefined ||
      !availableFrom ||
      !contactNumber?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required listing details."
      });
    }

    // Validate IDs
    if (
      !mongoose.isValidObjectId(bookingId) ||
      !mongoose.isValidObjectId(bedId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking or bed ID."
      });
    }

    // Validate listing type
    if (
      listingType &&
      !["bed_transfer", "roommate"].includes(listingType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing type."
      });
    }

    // Validate gender
    const gender = preferredGender || "both";

    if (!["male", "female", "both"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Invalid preferred gender."
      });
    }

    // Validate rent
    const rent = Number(monthlyRent);

    if (!Number.isFinite(rent) || rent < 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid monthly rent."
      });
    }

    // Validate availability date
    const dateText = String(availableFrom).slice(0, 10);

    const [year, month, day] = dateText
      .split("-")
      .map(Number);

    const availableDate = new Date(
      Date.UTC(year, month - 1, day)
    );

    const validDate =
      /^\d{4}-\d{2}-\d{2}$/.test(dateText) &&
      availableDate.getUTCFullYear() === year &&
      availableDate.getUTCMonth() === month - 1 &&
      availableDate.getUTCDate() === day;

    if (!validDate) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid availability date."
      });
    }

    // Get current date in Pakistan
    const dateParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const dateValues = Object.fromEntries(
      dateParts.map((part) => [part.type, part.value])
    );

    const today =
      `${dateValues.year}-${dateValues.month}-${dateValues.day}`;

    if (dateText < today) {
      return res.status(400).json({
        success: false,
        message: "Availability date cannot be in the past."
      });
    }

    // =================================
    // VERIFY ORIGINAL APPROVED BOOKING
    // =================================

    const booking = await Booking.findOne({
      _id: bookingId,
      student: studentId,
      bookingSource: "online",
      status: "approved"
    }).populate(
      "hostel",
      "hostelName location city gender"
    );

    if (!booking) {
      return res.status(403).json({
        success: false,
        message: "You need an approved online hostel booking to list a bed."
      });
    }

    if (!booking.hostel) {
      return res.status(404).json({
        success: false,
        message: "The hostel associated with this booking was not found."
      });
    }

    if (!booking.room) {
      return res.status(400).json({
        success: false,
        message: "No room is assigned to this booking."
      });
    }

    // =================================
    // VERIFY BED BELONGS TO BOOKING
    // =================================

    const bookedBedIds = (booking.beds || []).map(
      (bed) => getId(bed)
    );

    if (!bookedBedIds.includes(String(bedId))) {
      return res.status(403).json({
        success: false,
        message: "This bed is not assigned to your booking."
      });
    }

    // =================================
    // PREVENT DUPLICATE ACTIVE LISTING
    // =================================

    const existingListing = await BedListing.findOne({
      booking: booking._id,
      bed: bedId,
      isActive: true
    });

    if (existingListing) {
      return res.status(409).json({
        success: false,
        message: "This bed already has an active listing."
      });
    }

    // =================================
    // CREATE LISTING - WAIT FOR OWNER
    // =================================

    const listing = await BedListing.create({
      booking: booking._id,
      hostel: booking.hostel._id,
      student: studentId,
      room: booking.room,
      bed: bedId,

      listingType: listingType || "bed_transfer",

      title: title.trim(),
      description: description.trim(),

      monthlyRent: rent,
      availableFrom: availableDate,

      preferredGender: gender,
      contactNumber: contactNumber.trim(),

      // IMPORTANT: Owner must approve first
      status: "owner_approval_pending",

      isActive: true,
      ownerApprovalRequired: true
    });

    return res.status(201).json({
      success: true,
      message: "Bed-sharing request submitted. Waiting for hostel owner approval.",
      listing
    });

  } catch (error) {
    console.error("Create Bed Listing Error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.code === 11000
          ? "This bed already has an active listing."
          : error.message
    });
  }
};


// =====================================
// GET ALL AVAILABLE BED LISTINGS
// STUDENT
// =====================================

const getAvailableBedListings = async (req, res) => {
  try {
    const {
      search,
      city,
      gender,
      listingType,
      minRent,
      maxRent
    } = req.query;

    // Only owner-approved listings
    const listings = await BedListing.find({
      status: "available",
      isActive: true
    })
      .populate(
        "hostel",
        "hostelName location city gender"
      )
      .populate(
        "student",
        "fullName"
      )
      .sort({ createdAt: -1 });

    const filteredListings = listings.filter((listing) => {
      const hostel = listing.hostel;

      if (!hostel) return false;

      const searchText = search?.trim().toLowerCase();

      const searchableText = [
        listing.title,
        listing.description,
        hostel.hostelName,
        hostel.location,
        hostel.city
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      const matchesCity =
        !city ||
        hostel.city?.toLowerCase() === city.toLowerCase();

      const matchesGender =
        !gender ||
        listing.preferredGender === "both" ||
        listing.preferredGender === gender.toLowerCase();

      const matchesType =
        !listingType ||
        listing.listingType === listingType;

      const rent = Number(listing.monthlyRent);

      const matchesMinRent =
        minRent === undefined ||
        minRent === "" ||
        rent >= Number(minRent);

      const matchesMaxRent =
        maxRent === undefined ||
        maxRent === "" ||
        rent <= Number(maxRent);

      return (
        matchesSearch &&
        matchesCity &&
        matchesGender &&
        matchesType &&
        matchesMinRent &&
        matchesMaxRent
      );
    });

    return res.status(200).json({
      success: true,
      count: filteredListings.length,
      listings: filteredListings
    });

  } catch (error) {
    console.error("Get Bed Listings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load available bed listings."
    });
  }
};


// =====================================
// STUDENT - GET MY BED LISTINGS
// =====================================

const getMyBedListings = async (req, res) => {
  try {
    const listings = await BedListing.find({
      student: getUserId(req)
    })
      .populate(
        "hostel",
        "hostelName location city"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: listings.length,
      listings
    });

  } catch (error) {
    console.error("My Bed Listings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your bed listings."
    });
  }
};


// =====================================
// OWNER - GET PENDING BED LISTING REQUESTS
// =====================================

const getOwnerBedListingRequests = async (req, res) => {
  try {
    const ownerId = getUserId(req);

    // Find only hostels owned by logged-in owner
    const hostels = await Hostel.find({
      owner: ownerId
    }).select("_id");

    const hostelIds = hostels.map(
      (hostel) => hostel._id
    );

    // Find pending requests for owner's hostels
    const listings = await BedListing.find({
      hostel: { $in: hostelIds },
      status: "owner_approval_pending",
      isActive: true
    })
      .populate(
        "hostel",
        "hostelName location city rooms"
      )
      .populate(
        "student",
        "fullName email"
      )
      .populate(
        "booking",
        "studentName contactNumber"
      )
      .sort({ createdAt: -1 });

    // Get room and bed details
    const formattedListings = listings.map((listing) => {
      const hostel = listing.hostel;

      const room = hostel?.rooms?.id(
        listing.room
      );

      const bed = room?.beds?.id(
        listing.bed
      );

      return {
        ...listing.toObject(),

        roomNumber:
          room?.roomNumber || "Not available",

        bedNumber:
          bed?.bedNumber || "Not available"
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedListings.length,
      listings: formattedListings
    });

  } catch (error) {
    console.error("Owner Bed Listing Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load bed-sharing requests."
    });
  }
};


// =====================================
// OWNER - APPROVE OR REJECT BED LISTING
// =====================================

const updateBedListingApproval = async (req, res) => {
  try {
    const { status } = req.body;

    const ownerId = getUserId(req);
    const listingId = req.params.id;

    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bed listing ID."
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected."
      });
    }

    // Find listing
    const listing = await BedListing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Bed listing not found."
      });
    }

    // Verify hostel belongs to logged-in owner
    const hostel = await Hostel.findOne({
      _id: listing.hostel,
      owner: ownerId
    }).select("_id");

    if (!hostel) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to manage this listing."
      });
    }

    // Only pending requests can be processed
    if (
      listing.status !== "owner_approval_pending" ||
      !listing.isActive
    ) {
      return res.status(409).json({
        success: false,
        message: "This listing has already been processed."
      });
    }

    // Update listing status
    const updatedListing = await BedListing.findOneAndUpdate(
      {
        _id: listingId,
        hostel: hostel._id,
        status: "owner_approval_pending",
        isActive: true
      },
      {
        $set: {
          status:
            status === "approved"
              ? "available"
              : "rejected",

          isActive: status === "approved",

          ownerApprovalRequired: false,

          approvedAt:
            status === "approved"
              ? new Date()
              : null
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedListing) {
      return res.status(409).json({
        success: false,
        message: "This request has already been processed."
      });
    }

    return res.status(200).json({
      success: true,

      message:
        status === "approved"
          ? "Bed-sharing listing approved successfully."
          : "Bed-sharing listing rejected successfully.",

      listing: updatedListing
    });

  } catch (error) {
    console.error("Bed Listing Approval Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process bed-sharing request."
    });
  }
};


// =====================================
// STUDENT - GET BED LISTING DETAILS
// =====================================

const getBedListingDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID."
      });
    }

    const listing = await BedListing.findOne({
      _id: req.params.id,
      isActive: true,
      status: "available"
    })
      .populate(
        "hostel",
        "hostelName location city gender"
      )
      .populate(
        "student",
        "fullName"
      );

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Bed listing not found."
      });
    }

    return res.status(200).json({
      success: true,
      listing
    });

  } catch (error) {
    console.error("Bed Listing Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load listing details."
    });
  }
};


// =====================================
// STUDENT - WITHDRAW OWN LISTING
// =====================================

const withdrawBedListing = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID."
      });
    }

    const listing = await BedListing.findOneAndUpdate(
      {
        _id: req.params.id,

        student: getUserId(req),

        status: {
          $in: [
            "available",
            "owner_approval_pending"
          ]
        },

        isActive: true
      },
      {
        $set: {
          status: "withdrawn",
          isActive: false
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!listing) {
      return res.status(409).json({
        success: false,
        message: "Listing not found or can no longer be withdrawn."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bed listing withdrawn successfully.",
      listing
    });

  } catch (error) {
    console.error("Withdraw Bed Listing Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to withdraw listing."
    });
  }
};


// =====================================
// EXPORT ALL CONTROLLER FUNCTIONS
// =====================================

module.exports = {
  createBedListing,
  getAvailableBedListings,
  getMyBedListings,
  getOwnerBedListingRequests,
  updateBedListingApproval,
  getBedListingDetails,
  withdrawBedListing
};