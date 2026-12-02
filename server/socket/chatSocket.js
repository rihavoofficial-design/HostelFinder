const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const { authenticateSocket } = require("../middleware/chatAuth");

// =====================================
// SOCKET.IO CHAT EVENTS
// =====================================

const attachChatSocket = (io) => {

    // Authenticate every new connection.
    io.use(authenticateSocket);

    io.on("connection", (socket) => {

        const userId = socket.user.id;

        console.log(
            `Chat connected: ${socket.user.fullName}`
        );

        // Private room for this user.
        socket.join(`user:${userId}`);

        // =====================================
        // JOIN CONVERSATION
        // =====================================

        socket.on("chat:join", async (data = {}, callback) => {
            try {
                const { conversationId } = data;

                if (
                    !conversationId ||
                    !mongoose.Types.ObjectId.isValid(conversationId)
                ) {
                    return callback?.({
                        success: false,
                        message: "Invalid conversation ID."
                    });
                }

                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: userId
                });

                if (!conversation) {
                    return callback?.({
                        success: false,
                        message: "Conversation access denied."
                    });
                }

                socket.join(`conversation:${conversationId}`);

                callback?.({
                    success: true,
                    message: "Joined conversation."
                });

            } catch (error) {
                callback?.({
                    success: false,
                    message: "Unable to join conversation."
                });
            }
        });

        // =====================================
        // LEAVE CONVERSATION
        // =====================================

        socket.on("chat:leave", (data = {}) => {
            const { conversationId } = data;

            if (
                conversationId &&
                mongoose.Types.ObjectId.isValid(conversationId)
            ) {
                socket.leave(`conversation:${conversationId}`);
            }
        });

        // =====================================
        // SEND MESSAGE
        // =====================================

        socket.on("chat:send", async (data = {}, callback) => {
            try {
                const { conversationId } = data;

                const text = typeof data.text === "string"
                    ? data.text.trim()
                    : "";

                if (
                    !conversationId ||
                    !mongoose.Types.ObjectId.isValid(conversationId)
                ) {
                    return callback?.({
                        success: false,
                        message: "Invalid conversation ID."
                    });
                }

                if (!text || text.length > 5000) {
                    return callback?.({
                        success: false,
                        message: "Message must contain 1 to 5000 characters."
                    });
                }

                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: userId
                });

                if (!conversation) {
                    return callback?.({
                        success: false,
                        message: "You are not a participant."
                    });
                }

                // Save message in MongoDB.
                const savedMessage = await Message.create({
                    conversation: conversationId,
                    sender: userId,
                    text,
                    readBy: [userId]
                });

                // Update conversation preview.
                conversation.lastMessageText = text;
                conversation.lastMessageSender = userId;
                conversation.lastMessageAt = savedMessage.createdAt;

                await conversation.save();

                const populatedMessage = await Message.findById(
                    savedMessage._id
                ).populate(
                    "sender",
                    "fullName role profilePicture"
                );

                const message = populatedMessage.toObject();

                // Send live message to everyone in the conversation room.
                io.to(`conversation:${conversationId}`).emit(
                    "chat:message",
                    message
                );

                // Send private notification to other participants.
                for (const participant of conversation.participants) {
                    const participantId = participant.toString();

                    if (participantId !== userId) {
                        io.to(`user:${participantId}`).emit(
                            "chat:notification",
                            {
                                conversationId,
                                message
                            }
                        );
                    }
                }

                callback?.({
                    success: true,
                    message: "Message sent.",
                    data: message
                });

            } catch (error) {
                console.error("Chat send error:", error);

                callback?.({
                    success: false,
                    message: "Unable to send message."
                });
            }
        });

        // =====================================
        // MARK MESSAGES AS READ
        // =====================================

        socket.on("chat:mark_read", async (data = {}, callback) => {
            try {
                const { conversationId } = data;

                if (
                    !conversationId ||
                    !mongoose.Types.ObjectId.isValid(conversationId)
                ) {
                    return callback?.({
                        success: false,
                        message: "Invalid conversation ID."
                    });
                }

                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: userId
                });

                if (!conversation) {
                    return callback?.({
                        success: false,
                        message: "Conversation access denied."
                    });
                }

                await Message.updateMany(
                    {
                        conversation: conversationId,
                        sender: { $ne: userId },
                        readBy: { $ne: userId }
                    },
                    {
                        $addToSet: {
                            readBy: userId
                        }
                    }
                );

                io.to(`conversation:${conversationId}`).emit(
                    "chat:read",
                    {
                        conversationId,
                        userId,
                        readAt: new Date()
                    }
                );

                callback?.({
                    success: true,
                    message: "Messages marked as read."
                });

            } catch (error) {
                callback?.({
                    success: false,
                    message: "Unable to update read status."
                });
            }
        });

        // =====================================
        // DISCONNECT
        // =====================================

        socket.on("disconnect", () => {
            console.log(
                `Chat disconnected: ${socket.user.fullName}`
            );
        });
    });
};

module.exports = attachChatSocket;