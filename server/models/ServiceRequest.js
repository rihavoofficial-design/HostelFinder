const mongoose = require("mongoose");

const SERVICE_CATEGORIES = [
    "cleaning",
    "electrician",
    "plumber",
    "laundry",
    "water_supplier",
    "internet_technician",
    "carpenter",
    "security",
    "other",
    "motor_repair",
    "lighting_installation",
    "ac_repair",
    "painting",
    "general_maintenance"
];

// Independent quotation submitted by each provider
const quotationSchema = new mongoose.Schema(
    {
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        price: {
            type: Number,
            required: true,
            min: 1
        },

        labourCharges: {
            type: Number,
            default: 0,
            min: 0
        },

        materialCharges: {
            type: Number,
            default: 0,
            min: 0
        },

        estimatedTime: {
            type: String,
            required: true,
            trim: true
        },

        details: {
            type: String,
            default: "",
            trim: true,
            maxlength: 2000
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "rejected",
                "withdrawn"
            ],
            default: "pending"
        },

        submittedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: true
    }
);

const serviceRequestSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Selected provider after customer accepts a quotation
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        serviceCategory: {
            type: String,
            enum: SERVICE_CATEGORIES,
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 3000
        },

        serviceArea: {
            type: String,
            required: true,
            trim: true
        },

        serviceAddress: {
            type: String,
            required: true,
            trim: true
        },

        contactNumber: {
            type: String,
            required: true,
            trim: true
        },

        preferredDate: {
            type: Date,
            required: true
        },

        // Final amount from the accepted quotation
        agreedCharges: {
            type: Number,
            default: null,
            min: 0
        },

        // Multiple independent provider quotations
        quotations: {
            type: [quotationSchema],
            default: []
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "rejected",
                "in_progress",
                "completed",
                "cancelled"
            ],
            default: "pending"
        },

        providerResponse: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Indexes for faster searches
serviceRequestSchema.index({
    serviceCategory: 1,
    serviceArea: 1,
    status: 1
});

serviceRequestSchema.index({
    student: 1,
    createdAt: -1
});

serviceRequestSchema.index({
    provider: 1,
    createdAt: -1
});

serviceRequestSchema.index({
    "quotations.provider": 1
});

module.exports = mongoose.model(
    "ServiceRequest",
    serviceRequestSchema
);