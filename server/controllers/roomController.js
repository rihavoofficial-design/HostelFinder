const mongoose = require("mongoose");
const Hostel = require("../models/Hostel");
const Booking = require("../models/Booking");

const getUserId = (req) => req.user._id || req.user.id;

// Admin can access every hostel.
// Owner can access only their own hostel.
const findAuthorizedHostel = async (req, hostelId) => {
    const query = { _id: hostelId };

    if (req.user.role !== "admin") {
        query.owner = getUserId(req);
    }

    return Hostel.findOne(query);
};

// Synchronize hostel inventory with actual room beds.
const syncInventory = (hostel) => {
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


// ADD ROOM
const addRoom = async (req, res) => {
    try {
        const {
            hostelId,
            roomNumber,
            roomType,
            capacity,
            monthlyRent,
            description
        } = req.body;

        if (
            !mongoose.isValidObjectId(hostelId) ||
            typeof roomNumber !== "string" ||
            !roomNumber.trim() ||
            !["single", "double", "triple", "shared"].includes(roomType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid room details."
            });
        }

        const bedCapacity = Number(capacity);
        const rent = Number(monthlyRent);

        if (
            !Number.isInteger(bedCapacity) ||
            bedCapacity < 1 ||
            !Number.isFinite(rent) ||
            rent < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid room capacity or rent."
            });
        }

        const hostel = await findAuthorizedHostel(req, hostelId);

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found or not authorized."
            });
        }

        const duplicateRoom = hostel.rooms.some(
            room =>
                room.roomNumber.toLowerCase() === roomNumber.trim().toLowerCase()
        );

        if (duplicateRoom) {
            return res.status(409).json({
                success: false,
                message: "This room number already exists."
            });
        }

        const images = (req.files || []).map(
            file => `/uploads/${file.filename}`
        );

        const beds = Array.from(
            { length: bedCapacity },
            (_, index) => ({
                bedNumber: `B${index + 1}`,
                status: "available"
            })
        );

        hostel.rooms.push({
            roomNumber: roomNumber.trim(),
            roomType,
            capacity: bedCapacity,
            monthlyRent: rent,
            description: description || "",
            images,
            beds
        });

        syncInventory(hostel);
        await hostel.save();

        return res.status(201).json({
            success: true,
            message: "Room added successfully.",
            hostel
        });

    } catch (error) {
        console.error("Add Room Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add room."
        });
    }
};


// UPDATE ROOM DETAILS
const updateRoom = async (req, res) => {
    try {
        const { hostelId, roomId } = req.params;

        const {
            roomNumber,
            roomType,
            capacity,
            monthlyRent,
            description
        } = req.body;

        if (
            !mongoose.isValidObjectId(hostelId) ||
            !mongoose.isValidObjectId(roomId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid hostel or room ID."
            });
        }

        const hostel = await findAuthorizedHostel(req, hostelId);

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found or not authorized."
            });
        }

        const room = hostel.rooms.id(roomId);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        // Update room number
        if (roomNumber !== undefined) {
            if (
                typeof roomNumber !== "string" ||
                !roomNumber.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Room number cannot be empty."
                });
            }

            const normalized = roomNumber.trim().toLowerCase();

            const duplicate = hostel.rooms.some(
                item =>
                    item._id.toString() !== roomId &&
                    item.roomNumber.toLowerCase() === normalized
            );

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "This room number already exists."
                });
            }

            room.roomNumber = roomNumber.trim();
        }

        // Update room type
        if (roomType !== undefined) {
            if (!["single", "double", "triple", "shared"].includes(roomType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid room type."
                });
            }

            room.roomType = roomType;
        }

        // Update monthly rent
        if (monthlyRent !== undefined) {
            const rent = Number(monthlyRent);

            if (!Number.isFinite(rent) || rent < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid monthly rent."
                });
            }

            room.monthlyRent = rent;
        }

        // Update description
        if (description !== undefined) {
            room.description = description;
        }

        // Update capacity and bed inventory
        if (capacity !== undefined) {
            const newCapacity = Number(capacity);

            if (!Number.isInteger(newCapacity) || newCapacity < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Capacity must be a positive whole number."
                });
            }

            const currentBeds = room.beds.length;

            if (newCapacity < currentBeds) {
                const bedsToRemove = currentBeds - newCapacity;

                const removableBeds = room.beds
                    .filter(bed =>
                        bed.status === "available" && !bed.booking
                    );

                if (removableBeds.length < bedsToRemove) {
                    return res.status(409).json({
                        success: false,
                        message: "Cannot reduce capacity because some beds are occupied, reserved or linked to bookings."
                    });
                }

                const idsToRemove = new Set(
                    removableBeds
                        .slice(0, bedsToRemove)
                        .map(bed => bed._id.toString())
                );

                room.beds = room.beds.filter(
                    bed => !idsToRemove.has(bed._id.toString())
                );
            }

            if (newCapacity > currentBeds) {
                for (let i = currentBeds; i < newCapacity; i++) {
                    room.beds.push({
                        bedNumber: `B${i + 1}`,
                        status: "available"
                    });
                }
            }

            room.capacity = newCapacity;
        }

        // Add new room images without deleting existing ones.
        const newImages = (req.files || []).map(
            file => `/uploads/${file.filename}`
        );

        if (newImages.length > 0) {
            room.images.push(...newImages);
        }

        syncInventory(hostel);
        await hostel.save();

        return res.status(200).json({
            success: true,
            message: "Room updated successfully.",
            hostel
        });

    } catch (error) {
        console.error("Update Room Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update room."
        });
    }
};


// DELETE ROOM
const deleteRoom = async (req, res) => {
    try {
        const { hostelId, roomId } = req.params;

        if (
            !mongoose.isValidObjectId(hostelId) ||
            !mongoose.isValidObjectId(roomId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid hostel or room ID."
            });
        }

        const hostel = await findAuthorizedHostel(req, hostelId);

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found or not authorized."
            });
        }

        const room = hostel.rooms.id(roomId);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        const roomBedIds = room.beds.map(bed => bed._id);

        // Check all booking records referencing this room or its beds.
        const existingBooking = await Booking.exists({
            hostel: hostel._id,
            $or: [
                { room: room._id },
                { beds: { $in: roomBedIds } }
            ]
        });

        if (existingBooking) {
            return res.status(409).json({
                success: false,
                message: "This room has booking records and cannot be deleted."
            });
        }

        const unavailable = room.beds.some(
            bed => bed.status !== "available" || bed.booking
        );

        if (unavailable) {
            return res.status(409).json({
                success: false,
                message: "Room contains unavailable beds. Clear them before deleting."
            });
        }

        room.deleteOne();

        syncInventory(hostel);
        await hostel.save();

        return res.status(200).json({
            success: true,
            message: "Room deleted successfully.",
            hostel
        });

    } catch (error) {
        console.error("Delete Room Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete room."
        });
    }
};


// UPDATE INDIVIDUAL BED STATUS
const updateBedStatus = async (req, res) => {
    try {
        const { hostelId, roomId, bedId } = req.params;
        const { status } = req.body;

        if (
            !mongoose.isValidObjectId(hostelId) ||
            !mongoose.isValidObjectId(roomId) ||
            !mongoose.isValidObjectId(bedId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid hostel, room or bed ID."
            });
        }

        if (!["available", "maintenance"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Manual status supports only available or maintenance."
            });
        }

        const hostel = await findAuthorizedHostel(req, hostelId);

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found or not authorized."
            });
        }

        const room = hostel.rooms.id(roomId);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        const bed = room.beds.id(bedId);

        if (!bed) {
            return res.status(404).json({
                success: false,
                message: "Bed not found."
            });
        }

        if (
            bed.booking ||
            bed.status === "occupied" ||
            bed.status === "reserved"
        ) {
            return res.status(409).json({
                success: false,
                message: "This bed is occupied or linked to a booking and cannot be changed manually."
            });
        }

        bed.status = status;

        if (status === "available") {
            bed.occupantName = "";
            bed.occupantContact = "";
        }

        syncInventory(hostel);
        await hostel.save();

        return res.status(200).json({
            success: true,
            message: "Bed status updated successfully.",
            hostel
        });

    } catch (error) {
        console.error("Update Bed Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update bed status."
        });
    }
};


module.exports = {
    addRoom,
    updateRoom,
    deleteRoom,
    updateBedStatus
};