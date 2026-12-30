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

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            minlength: 6
        },

        phone: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["student", "owner", "service_provider", "admin"],
            default: "student"
        },

        // Student Profile Details
        university: {
            type: String,
            trim: true,
            default: ""
        },

        department: {
            type: String,
            trim: true,
            default: ""
        },

        dateOfBirth: {
            type: Date,
            default: null
        },

        gender: {
            type: String,
            enum: ["", "male", "female", "other", "prefer_not_to_say"],
            default: ""
        },

        city: {
            type: String,
            trim: true,
            default: ""
        },

        address: {
            type: String,
            trim: true,
            default: ""
        },

        profilePicture: {
            type: String,
            default: ""
        },

        // Service Provider Details (Backward Compatibility)
        serviceCategory: {
            type: String,
            enum: SERVICE_CATEGORIES,
            required: function () {
                return this.role === "service_provider";
            }
        },

        // Multiple Service Skills
        serviceCategories: {
            type: [{
                type: String,
                enum: SERVICE_CATEGORIES
            }],
            default: []
        },

        // Provider Description
        serviceDescription: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        },

        // Provider Service Area
        serviceArea: {
            type: String,
            trim: true,
            default: ""
        },

        // Default / Starting Charges
        serviceCharges: {
            type: Number,
            min: 0,
            default: 0
        },

        // Professional Experience
        experienceYears: {
            type: Number,
            min: 0,
            max: 60,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

// Automatically include the old primary category
// in the multiple categories array when a document is saved.
userSchema.pre("save", function () {
    if (this.role === "service_provider") {
        const categories = new Set(this.serviceCategories || []);

        if (this.serviceCategory) {
            categories.add(this.serviceCategory);
        }

        this.serviceCategories = [...categories];
    }
});

module.exports = mongoose.model("User", userSchema);