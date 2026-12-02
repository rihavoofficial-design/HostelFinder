const mongoose = require("mongoose");

// Individual bed
const bedSchema = new mongoose.Schema(
    {
        bedNumber: {
            type: String,
            required: true,
            trim: true
        },

        status: {
            type: String,
            enum: ["available", "occupied", "reserved", "maintenance"],
            default: "available"
        },

        occupantName: {
            type: String,
            trim: true,
            default: ""
        },

        occupantContact: {
            type: String,
            trim: true,
            default: ""
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            default: null
        }
    },
    { timestamps: true }
);

// Room
const roomSchema = new mongoose.Schema(
    {
        roomNumber: {
            type: String,
            required: true,
            trim: true
        },

        roomType: {
            type: String,
            enum: ["single", "double", "triple", "shared"],
            required: true
        },

        capacity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Room capacity must be a whole number."
            }
        },

        monthlyRent: {
            type: Number,
            required: true,
            min: 0
        },

        description: {
            type: String,
            default: ""
        },

        images: [{
            type: String
        }],

        beds: {
            type: [bedSchema],
            default: [],
            validate: {
                validator: function (beds) {
                    return beds.length <= this.capacity;
                },
                message: "Number of beds cannot exceed room capacity."
            }
        }
    },
    { timestamps: true }
);

// Hostel
const hostelSchema = new mongoose.Schema(
    {
        hostelName: {
            type: String,
            required: true,
            trim: true
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: String,
            required: true,
            default: "Karachi",
            trim: true
        },

        monthlyRent: {
            type: Number,
            required: true,
            min: 0
        },

        securityDeposit: {
            type: Number,
            default: 0,
            min: 0
        },

        gender: {
            type: String,
            enum: ["male", "female", "both"],
            required: true
        },

        roomType: {
            type: String,
            enum: ["single", "double", "triple", "shared"],
            required: true
        },

        facilities: [{
            type: String,
            trim: true
        }],

        // Hostel-level inventory
        totalBeds: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Total beds must be a whole number."
            }
        },

        availableBeds: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Available beds must be a whole number."
            }
        },

        // Room-wise inventory
        rooms: {
            type: [roomSchema],
            default: []
        },

        contactNumber: {
            type: String,
            required: true,
            trim: true
        },

        images: [{
            type: String
        }],

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        }
    },
    {
        timestamps: true
    }
);

// Validate available beds
hostelSchema.path("availableBeds").validate(function (value) {
    return value <= this.totalBeds;
}, "Available beds cannot exceed total beds.");

// Prevent duplicate room numbers within one hostel
roomSchema.pre("validate", function () {
    const roomNumbers = this.parent()?.rooms?.map(room =>
        room.roomNumber.trim().toLowerCase()
    ) || [];

    const duplicates = roomNumbers.filter(
        number => number === this.roomNumber.trim().toLowerCase()
    );

    if (duplicates.length > 1) {
        this.invalidate("roomNumber", "Room numbers must be unique within a hostel.");
    }
});

// Prevent duplicate bed numbers within one room
bedSchema.pre("validate", function () {
    const room = this.parent();

    if (!room) return;

    const bedNumbers = room.beds.map(bed =>
        bed.bedNumber.trim().toLowerCase()
    );

    const duplicates = bedNumbers.filter(
        number => number === this.bedNumber.trim().toLowerCase()
    );

    if (duplicates.length > 1) {
        this.invalidate("bedNumber", "Bed numbers must be unique within a room.");
    }
});

module.exports = mongoose.model("Hostel", hostelSchema);