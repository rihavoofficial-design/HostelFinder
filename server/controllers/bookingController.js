const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Hostel = require("../models/Hostel");

const getUserId = (req) => req.user._id || req.user.id;

const ACTIVE_STATUSES = ["pending", "approved"];


// VALIDATE CHECK-IN DATE
const isValidCheckInDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDate = new Date(date);
  selectedDate.setHours(0, 0, 0, 0);

  return selectedDate >= today;
};


// RECALCULATE HOSTEL INVENTORY
const syncHostelInventory = (hostel) => {
  let total = 0;
  let available = 0;

  hostel.rooms.forEach((room) => {
    room.beds.forEach((bed) => {
      total++;

      if (bed.status === "available") {
        available++;
      }
    });
  });

  hostel.totalBeds = total;
  hostel.availableBeds = available;
};


// FIND AVAILABLE BEDS IN ONE ROOM
const findAvailableBeds = (room, requestedBeds) => {
  if (!room) {
    return [];
  }

  return room.beds
    .filter((bed) => bed.status === "available")
    .slice(0, requestedBeds)
    .map((bed) => ({ room, bed }));
};


// FIND A ROOM WITH ENOUGH AVAILABLE BEDS
const findRoomWithAvailableBeds = (hostel, requestedBeds) => {
  for (const room of hostel.rooms) {
    const available = findAvailableBeds(room, requestedBeds);

    if (available.length === requestedBeds) {
      return available;
    }
  }

  return [];
};


// CALCULATE PER-BED MONTHLY RENT
const calculateBookingAmount = (room, numberOfBeds) => {
  const capacity = Number(room.capacity);
  const monthlyRent = Number(room.monthlyRent);

  if (
    !Number.isFinite(capacity) ||
    capacity < 1 ||
    !Number.isFinite(monthlyRent) ||
    monthlyRent < 0
  ) {
    throw new Error("INVALID_ROOM_PRICING");
  }

  const rentPerBed = monthlyRent / capacity;

  return Math.round(rentPerBed * numberOfBeds * 100) / 100;
};


// FIND HOSTEL THAT USER IS ALLOWED TO MANAGE
const findAuthorizedHostel = async (req, hostelId, session = null) => {
  const query = { _id: hostelId };

  if (req.user.role !== "admin") {
    query.owner = getUserId(req);
  }

  let hostelQuery = Hostel.findOne(query);

  if (session) {
    hostelQuery = hostelQuery.session(session);
  }

  return hostelQuery;
};


// CREATE ONLINE BOOKING
const createBooking = async (req, res) => {
  try {
    const {
      hostelId,
      studentName,
      contactNumber,
      checkInDate,
      requestedBeds
    } = req.body;

    if (
      !mongoose.isValidObjectId(hostelId) ||
      !studentName?.trim() ||
      !contactNumber?.trim() ||
      !checkInDate ||
      requestedBeds === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all valid booking details."
      });
    }

    const beds = Number(requestedBeds);

    if (!Number.isInteger(beds) || beds < 1) {
      return res.status(400).json({
        message: "Requested beds must be a positive whole number."
      });
    }

    if (!isValidCheckInDate(checkInDate)) {
      return res.status(400).json({
        message: "Please select a valid check-in date."
      });
    }

    const userId = getUserId(req);

    const hostel = await Hostel.findOne({
      _id: hostelId,
      status: "approved"
    });

    if (!hostel) {
      return res.status(404).json({
        message: "Approved hostel not found."
      });
    }

    if (!hostel.rooms || hostel.rooms.length === 0) {
      return res.status(409).json({
        message: "This hostel has not configured its rooms and beds yet."
      });
    }

    const existingBooking = await Booking.findOne({
      hostel: hostel._id,
      student: userId,
      status: { $in: ACTIVE_STATUSES }
    });

    if (existingBooking) {
      return res.status(409).json({
        message: "You already have an active booking for this hostel."
      });
    }

    // All requested beds must belong to one room.
    const selected = findRoomWithAvailableBeds(hostel, beds);

    if (selected.length < beds) {
      return res.status(409).json({
        message: "No single room has enough available beds."
      });
    }

    const selectedRoom = selected[0].room;

    const totalAmount = calculateBookingAmount(
      selectedRoom,
      beds
    );

    const booking = await Booking.create({
      hostel: hostel._id,
      student: userId,
      studentName: studentName.trim(),
      contactNumber: contactNumber.trim(),
      checkInDate: new Date(checkInDate),
      requestedBeds: beds,
      room: selectedRoom._id,
      beds: [],
      totalAmount,
      bookingSource: "online",
      status: "pending"
    });

    return res.status(201).json({
      message: "Booking request submitted successfully.",
      booking
    });

  } catch (error) {
    console.error("Create Booking Error:", error);

    return res.status(500).json({
      message: "Unable to create booking."
    });
  }
};


// GET STUDENT BOOKINGS
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      student: getUserId(req)
    })
      .populate("hostel")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: bookings.length,
      bookings
    });

  } catch (error) {
    console.error("Student Bookings Error:", error);

    return res.status(500).json({
      message: "Unable to load your bookings."
    });
  }
};


// GET OWNER BOOKINGS
const getOwnerBookings = async (req, res) => {
  try {
    const hostels = await Hostel.find({
      owner: getUserId(req)
    }).select("_id");

    const hostelIds = hostels.map((item) => item._id);

    const bookings = await Booking.find({
      hostel: { $in: hostelIds }
    })
      .populate("hostel")
      .populate("student", "fullName email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: bookings.length,
      bookings
    });

  } catch (error) {
    console.error("Owner Bookings Error:", error);

    return res.status(500).json({
      message: "Unable to load owner bookings."
    });
  }
};


// OWNER OR ADMIN APPROVES / REJECTS BOOKING
const updateBookingStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid booking status."
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid booking ID."
      });
    }

    let updatedBooking = null;
    let failureMessage = "";

    await session.withTransaction(async () => {
      const booking = await Booking.findById(req.params.id)
        .session(session);

      if (!booking) {
        failureMessage = "Booking not found.";
        return;
      }

      const hostel = await findAuthorizedHostel(
        req,
        booking.hostel,
        session
      );

      if (!hostel) {
        failureMessage = "You are not authorized to manage this booking.";
        return;
      }

      if (booking.status !== "pending") {
        failureMessage = "This booking has already been processed.";
        return;
      }

      if (status === "approved") {
        const room = hostel.rooms.id(booking.room);

        if (!room) {
          throw new Error("BOOKING_ROOM_NOT_FOUND");
        }

        const selected = findAvailableBeds(
          room,
          booking.requestedBeds
        );

        if (selected.length < booking.requestedBeds) {
          throw new Error("NOT_ENOUGH_BEDS");
        }

        const bedIds = [];

        selected.forEach(({ bed }) => {
          bed.status = "occupied";
          bed.occupantName = booking.studentName;
          bed.occupantContact = booking.contactNumber;
          bed.booking = booking._id;

          bedIds.push(bed._id);
        });

        booking.beds = bedIds;
      }

      booking.status = status;

      syncHostelInventory(hostel);

      await hostel.save({ session });
      await booking.save({ session });

      updatedBooking = booking;
    });

    if (failureMessage) {
      const code = failureMessage === "Booking not found."
        ? 404
        : failureMessage.includes("authorized")
          ? 403
          : 409;

      return res.status(code).json({
        message: failureMessage
      });
    }

    return res.status(200).json({
      message: `Booking ${status} successfully.`,
      booking: updatedBooking
    });

  } catch (error) {
    console.error("Update Booking Status Error:", error);

    if (error.message === "NOT_ENOUGH_BEDS") {
      return res.status(409).json({
        message: "Not enough beds are currently available in the selected room."
      });
    }

    if (error.message === "BOOKING_ROOM_NOT_FOUND") {
      return res.status(409).json({
        message: "The room assigned to this booking no longer exists."
      });
    }

    return res.status(500).json({
      message: "Unable to update booking status."
    });

  } finally {
    await session.endSession();
  }
};


// STUDENT CANCELS BOOKING
const cancelBooking = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid booking ID."
      });
    }

    let result = null;
    let failureMessage = "";

    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: req.params.id,
        student: getUserId(req)
      }).session(session);

      if (!booking) {
        failureMessage = "Booking not found or not authorized.";
        return;
      }

      if (!ACTIVE_STATUSES.includes(booking.status)) {
        failureMessage = "This booking cannot be cancelled.";
        return;
      }

      if (booking.status === "approved" && booking.beds.length > 0) {
        const hostel = await Hostel.findById(booking.hostel)
          .session(session);

        if (!hostel) {
          throw new Error("HOSTEL_NOT_FOUND");
        }

        hostel.rooms.forEach((room) => {
          room.beds.forEach((bed) => {
            const belongsToBooking = booking.beds.some(
              (id) => id.toString() === bed._id.toString()
            );

            if (
              belongsToBooking &&
              bed.booking?.toString() === booking._id.toString()
            ) {
              bed.status = "available";
              bed.occupantName = "";
              bed.occupantContact = "";
              bed.booking = null;
            }
          });
        });

        syncHostelInventory(hostel);
        await hostel.save({ session });
      }

      booking.status = "cancelled";
      await booking.save({ session });

      result = booking;
    });

    if (failureMessage) {
      return res.status(409).json({
        message: failureMessage
      });
    }

    return res.status(200).json({
      message: "Booking cancelled successfully.",
      booking: result
    });

  } catch (error) {
    console.error("Cancel Booking Error:", error);

    return res.status(500).json({
      message: "Unable to cancel booking."
    });

  } finally {
    await session.endSession();
  }
};


// OWNER OR ADMIN CREATES OFFLINE / WALK-IN BOOKING
const createOfflineBooking = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      hostelId,
      roomId,
      studentName,
      contactNumber,
      checkInDate,
      requestedBeds
    } = req.body;

    if (
      !mongoose.isValidObjectId(hostelId) ||
      !mongoose.isValidObjectId(roomId) ||
      !studentName?.trim() ||
      !contactNumber?.trim() ||
      !checkInDate
    ) {
      return res.status(400).json({
        message: "Please provide a valid hostel, room and booking details."
      });
    }

    const beds = Number(requestedBeds || 1);

    if (
      !Number.isInteger(beds) ||
      beds < 1 ||
      !isValidCheckInDate(checkInDate)
    ) {
      return res.status(400).json({
        message: "Invalid bed count or check-in date."
      });
    }

    let createdBooking = null;
    let failureMessage = "";

    await session.withTransaction(async () => {
      const hostel = await findAuthorizedHostel(
        req,
        hostelId,
        session
      );

      if (!hostel) {
        failureMessage = "Hostel not found or not authorized.";
        return;
      }

      const room = hostel.rooms.id(roomId);

      if (!room) {
        failureMessage = "Room not found.";
        return;
      }

      const available = findAvailableBeds(room, beds);

      if (available.length < beds) {
        failureMessage = "Not enough available beds in this room.";
        return;
      }

      const totalAmount = calculateBookingAmount(room, beds);

      const bookingId = new mongoose.Types.ObjectId();
      const bedIds = [];

      available.forEach(({ bed }) => {
        bed.status = "occupied";
        bed.occupantName = studentName.trim();
        bed.occupantContact = contactNumber.trim();
        bed.booking = bookingId;

        bedIds.push(bed._id);
      });

      syncHostelInventory(hostel);
      await hostel.save({ session });

      const booking = new Booking({
        _id: bookingId,
        hostel: hostel._id,
        student: null,
        studentName: studentName.trim(),
        contactNumber: contactNumber.trim(),
        checkInDate: new Date(checkInDate),
        requestedBeds: beds,
        room: room._id,
        beds: bedIds,
        totalAmount,
        bookingSource: "offline",
        status: "approved"
      });

      await booking.save({ session });

      createdBooking = booking;
    });

    if (failureMessage) {
      const code = failureMessage === "Hostel not found or not authorized."
        ? 404
        : 409;

      return res.status(code).json({
        message: failureMessage
      });
    }

    return res.status(201).json({
      message: "Walk-in customer booking created successfully.",
      booking: createdBooking
    });

  } catch (error) {
    console.error("Offline Booking Error:", error);

    return res.status(500).json({
      message: "Unable to create offline booking."
    });

  } finally {
    await session.endSession();
  }
};


// ADMIN: GET ALL BOOKINGS
const getAllBookings = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const allowedStatuses = [
      "pending",
      "approved",
      "rejected",
      "cancelled"
    ];

    const { status } = req.query;
    const filter = {};

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status filter."
        });
      }

      filter.status = status;
    }

    const bookings = await Booking.find(filter)
      .populate("hostel", "hostelName location city monthlyRent")
      .populate("student", "fullName email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });

  } catch (error) {
    console.error("Admin Bookings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load bookings."
    });
  }
};


module.exports = {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
  cancelBooking,
  createOfflineBooking,
  getAllBookings
};