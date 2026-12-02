const mongoose = require("mongoose");
const Hostel = require("../models/Hostel");
const Booking = require("../models/Booking");

// ADD NEW HOSTEL
const addHostel = async (req, res) => {
    try {
        if (req.user.role !== "owner") {
            return res.status(403).json({
                success: false,
                message: "Only hostel owners can add hostels."
            });
        }

        const {
            hostelName,
            description,
            location,
            city,
            monthlyRent,
            securityDeposit,
            gender,
            roomType,
            facilities,
            totalBeds,
            availableBeds,
            contactNumber
        } = req.body;

        if (
            !hostelName?.trim() ||
            !description?.trim() ||
            !location?.trim() ||
            !monthlyRent ||
            !gender ||
            !roomType ||
            !totalBeds ||
            !contactNumber?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });
        }

        const rent = Number(monthlyRent);
        const deposit = Number(securityDeposit || 0);
        const beds = Number(totalBeds);

        const available = availableBeds === undefined || availableBeds === ""
            ? beds
            : Number(availableBeds);

        if (
            !Number.isFinite(rent) ||
            rent <= 0 ||
            !Number.isFinite(deposit) ||
            deposit < 0 ||
            !Number.isInteger(beds) ||
            beds <= 0 ||
            !Number.isInteger(available) ||
            available < 0 ||
            available > beds
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid rent, deposit and bed quantities."
            });
        }

        const hostel = await Hostel.create({
            hostelName: hostelName.trim(),
            owner: req.user.id,
            description: description.trim(),
            location: location.trim(),
            city: city?.trim() || "Karachi",
            monthlyRent: rent,
            securityDeposit: deposit,
            gender,
            roomType,
            facilities: typeof facilities === "string"
                ? facilities.split(",").map(item => item.trim()).filter(Boolean)
                : facilities || [],
            totalBeds: beds,
            availableBeds: available,
            contactNumber: contactNumber.trim(),
            images: req.files
                ? req.files.map(file => `/uploads/${file.filename}`)
                : []
        });

        return res.status(201).json({
            success: true,
            message: "Hostel added successfully! Waiting for admin approval.",
            hostel
        });

    } catch (error) {
        console.error("Add Hostel Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add hostel."
        });
    }
};


// GET APPROVED HOSTELS WITH SEARCH, FILTERS, SORTING AND PAGINATION
const getAllHostels = async (req, res) => {
    try {
        const {
            search,
            city,
            gender,
            roomType,
            minRent,
            maxRent,
            facilities,
            sort = "newest",
            page = 1,
            limit = 12
        } = req.query;

        const filter = {
            status: "approved"
        };

        // Escape special regex characters
        const escapeRegex = value =>
            value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        // Search hostel name, city and location
        if (search && search.trim()) {
            const searchRegex = new RegExp(
                escapeRegex(search.trim()),
                "i"
            );

            filter.$or = [
                { hostelName: searchRegex },
                { city: searchRegex },
                { location: searchRegex }
            ];
        }

        // City filter
        if (city && city.trim()) {
            filter.city = new RegExp(
                escapeRegex(city.trim()),
                "i"
            );
        }

        // Gender filter
        if (gender && ["male", "female", "both"].includes(gender)) {
            filter.gender = gender;
        }

        // Room type filter
        if (
            roomType &&
            ["single", "double", "triple", "shared"].includes(roomType)
        ) {
            filter.roomType = roomType;
        }

        // Monthly rent range
        if (minRent !== undefined || maxRent !== undefined) {
            filter.monthlyRent = {};

            if (minRent !== undefined && minRent !== "") {
                const minimum = Number(minRent);

                if (!Number.isFinite(minimum) || minimum < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid minimum rent."
                    });
                }

                filter.monthlyRent.$gte = minimum;
            }

            if (maxRent !== undefined && maxRent !== "") {
                const maximum = Number(maxRent);

                if (!Number.isFinite(maximum) || maximum < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid maximum rent."
                    });
                }

                filter.monthlyRent.$lte = maximum;
            }

            if (
                filter.monthlyRent.$gte !== undefined &&
                filter.monthlyRent.$lte !== undefined &&
                filter.monthlyRent.$gte > filter.monthlyRent.$lte
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Minimum rent cannot exceed maximum rent."
                });
            }
        }

        // Facilities filter
        if (facilities) {
            const selectedFacilities = Array.isArray(facilities)
                ? facilities
                : facilities.split(",");

            const cleanedFacilities = selectedFacilities
                .map(item => item.trim())
                .filter(Boolean);

            if (cleanedFacilities.length > 0) {
                filter.facilities = {
                    $all: cleanedFacilities
                };
            }
        }

        // Sorting
        const sortOptions = {
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 },
            price_low: { monthlyRent: 1 },
            price_high: { monthlyRent: -1 }
        };

        if (!sortOptions[sort]) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting option."
            });
        }

        // Pagination
        const currentPage = Math.max(
            1,
            Number.parseInt(page, 10) || 1
        );

        const requestedLimit = Number.parseInt(limit, 10) || 12;
        const pageLimit = Math.min(50, Math.max(1, requestedLimit));
        const skip = (currentPage - 1) * pageLimit;

        const [hostels, total] = await Promise.all([
            Hostel.find(filter)
                .populate("owner", "fullName phone")
                .sort(sortOptions[sort])
                .skip(skip)
                .limit(pageLimit)
                .lean(),

            Hostel.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: hostels.length,
            total,
            currentPage,
            totalPages: Math.ceil(total / pageLimit),
            hostels
        });

    } catch (error) {
        console.error("Get Hostels Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve hostels."
        });
    }
};


// GET SINGLE APPROVED HOSTEL
const getHostelById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hostel ID."
            });
        }

        const hostel = await Hostel.findOne({
            _id: req.params.id,
            status: "approved"
        }).populate("owner", "fullName phone");

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found."
            });
        }

        return res.status(200).json({
            success: true,
            hostel
        });

    } catch (error) {
        console.error("Get Hostel Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve hostel."
        });
    }
};


// GET OWNER'S HOSTELS
const getMyHostels = async (req, res) => {
    try {
        if (req.user.role !== "owner") {
            return res.status(403).json({
                success: false,
                message: "Only hostel owners can view their listings."
            });
        }

        const hostels = await Hostel.find({
            owner: req.user.id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: hostels.length,
            hostels
        });

    } catch (error) {
        console.error("Get My Hostels Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your listings."
        });
    }
};


// OWNER DELETE OWN HOSTEL
const deleteMyHostel = async (req, res) => {
    try {
        if (req.user.role !== "owner") {
            return res.status(403).json({
                success: false,
                message: "Only hostel owners can delete their listings."
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hostel ID."
            });
        }

        const hostel = await Hostel.findOne({
            _id: req.params.id,
            owner: req.user.id
        });

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found or you are not authorized."
            });
        }

        const existingBookings = await Booking.exists({
            hostel: hostel._id
        });

        if (existingBookings) {
            return res.status(409).json({
                success: false,
                message: "This hostel has booking records. Resolve them before deleting."
            });
        }

        await Hostel.findByIdAndDelete(hostel._id);

        return res.status(200).json({
            success: true,
            message: "Your hostel has been deleted successfully."
        });

    } catch (error) {
        console.error("Delete Hostel Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete hostel."
        });
    }
};


module.exports = {
    addHostel,
    getAllHostels,
    getHostelById,
    getMyHostels,
    deleteMyHostel
};