const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
    {
        participants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true
            }
        ],

        participantKey: {
            type: String,
            required: true,
            unique: true
        },

        lastMessageText: {
            type: String,
            default: ""
        },

        lastMessageSender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        lastMessageAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

conversationSchema.index({
    participants: 1,
    updatedAt: -1
});

module.exports =
    mongoose.models.Conversation ||
    mongoose.model("Conversation", conversationSchema);