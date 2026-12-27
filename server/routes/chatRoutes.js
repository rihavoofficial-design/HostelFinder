const express = require("express");
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const Hostel = require("../models/Hostel");

const { protectChat } = require("../middleware/chatAuth");

const router = express.Router();

router.use(protectChat);

// =====================================
// GET ALL CONVERSATIONS
// =====================================

router.get("/conversations", async (req, res) => {
  try {
    const currentId = new mongoose.Types.ObjectId(req.user.id);

    const conversations = await Conversation.find({
      participants: req.user.id
    })
      .populate("participants", "fullName role profilePicture")
      .populate("lastMessageSender", "fullName")
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean();

    const conversationIds = conversations.map((item) => item._id);

    let unreadMap = new Map();

    if (conversationIds.length > 0) {
      const unreadResults = await Message.aggregate([
        {
          $match: {
            conversation: { $in: conversationIds },
            sender: { $ne: currentId },
            readBy: { $ne: currentId }
          }
        },
        {
          $group: {
            _id: "$conversation",
            count: { $sum: 1 }
          }
        }
      ]);

      unreadMap = new Map(
        unreadResults.map((item) => [
          item._id.toString(),
          item.count
        ])
      );
    }

    const result = conversations.map((item) => ({
      ...item,
      unreadCount: unreadMap.get(item._id.toString()) || 0
    }));

    res.json({
      success: true,
      conversations: result
    });

  } catch (error) {
    console.error("Chat Conversations:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load conversations."
    });
  }
});

// =====================================
// CREATE OR OPEN CONVERSATION
// =====================================

router.post("/conversations", async (req, res) => {
  try {
    const { recipientId, hostelId } = req.body;

    let finalRecipientId = recipientId;

    // Student can contact the owner through a hostel listing.
    if (hostelId) {
      if (req.user.role !== "student") {
        return res.status(403).json({
          success: false,
          message: "Only students can initiate hostel-owner chats."
        });
      }

      if (!mongoose.isValidObjectId(hostelId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid hostel ID."
        });
      }

      const hostel = await Hostel.findById(hostelId)
        .select("owner status");

      if (!hostel) {
        return res.status(404).json({
          success: false,
          message: "Hostel not found."
        });
      }

      if (hostel.status && hostel.status !== "approved") {
        return res.status(403).json({
          success: false,
          message: "This hostel is not available for student inquiries."
        });
      }

      finalRecipientId = hostel.owner?._id || hostel.owner;
    }

    if (
      !finalRecipientId ||
      !mongoose.isValidObjectId(finalRecipientId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid chat recipient is required."
      });
    }

    if (String(finalRecipientId) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot chat with yourself."
      });
    }

    const recipient = await User.findById(finalRecipientId)
      .select("_id fullName role");

    if (
      !recipient ||
      recipient.role === "admin"
    ) {
      return res.status(404).json({
        success: false,
        message: "Chat recipient not found."
      });
    }

    if (hostelId && recipient.role !== "owner") {
      return res.status(400).json({
        success: false,
        message: "The selected hostel does not have a valid owner."
      });
    }

    const participants = [
      req.user.id,
      String(finalRecipientId)
    ].sort();

    const participantKey = participants.join(":");

    let conversation = await Conversation.findOne({
      participantKey
    });

    if (!conversation) {
      try {
        conversation = await Conversation.create({
          participants,
          participantKey
        });
      } catch (error) {
        if (error.code !== 11000) {
          throw error;
        }

        conversation = await Conversation.findOne({
          participantKey
        });
      }
    }

    conversation = await Conversation.findById(conversation._id)
      .populate("participants", "fullName role profilePicture");

    res.json({
      success: true,
      conversation
    });

  } catch (error) {
    console.error("Create Chat:", error);

    res.status(500).json({
      success: false,
      message: "Unable to start conversation."
    });
  }
});

// =====================================
// GET MESSAGE HISTORY
// =====================================

router.get(
  "/conversations/:conversationId/messages",
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: req.user.id
      });

      if (!conversation) {
        return res.status(403).json({
          success: false,
          message: "Conversation access denied."
        });
      }

      const limit = Math.min(
        Math.max(Number(req.query.limit) || 50, 1),
        100
      );

      const filter = {
        conversation: conversationId
      };

      if (req.query.before) {
        const before = new Date(req.query.before);

        if (Number.isNaN(before.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid date."
          });
        }

        filter.createdAt = { $lt: before };
      }

      const messages = await Message.find(filter)
        .populate("sender", "fullName role profilePicture")
        .sort({ createdAt: -1 })
        .limit(limit);

      res.json({
        success: true,
        messages: messages.reverse()
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to load messages."
      });
    }
  }
);

// =====================================
// MARK MESSAGES AS READ
// =====================================

router.patch(
  "/conversations/:conversationId/read",
  async (req, res) => {
    try {
      const { conversationId } = req.params;

      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: req.user.id
      });

      if (!conversation) {
        return res.status(403).json({
          success: false,
          message: "Conversation access denied."
        });
      }

      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: req.user.id },
          readBy: { $ne: req.user.id }
        },
        {
          $addToSet: {
            readBy: req.user.id
          }
        }
      );

      const io = req.app.get("io");

      if (io) {
        io.to(`conversation:${conversationId}`).emit(
          "chat:read",
          {
            conversationId,
            userId: req.user.id,
            readAt: new Date()
          }
        );
      }

      res.json({
        success: true,
        message: "Messages marked as read."
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to mark messages as read."
      });
    }
  }
);

// SEND MESSAGE THROUGH HTTP API (Vercel Compatible)
router.post("/conversations/:conversationId/messages", async (req, res) => {
    try {
        const { conversationId } = req.params;

        const text = typeof req.body.text === "string"
            ? req.body.text.trim()
            : "";

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        if (!text || text.length > 5000) {
            return res.status(400).json({
                success: false,
                message: "Message must contain 1 to 5000 characters."
            });
        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: req.user.id
        });

        if (!conversation) {
            return res.status(403).json({
                success: false,
                message: "You are not a participant."
            });
        }

        const savedMessage = await Message.create({
            conversation: conversationId,
            sender: req.user.id,
            text,
            readBy: [req.user.id]
        });

        conversation.lastMessageText = text;
        conversation.lastMessageSender = req.user.id;
        conversation.lastMessageAt = savedMessage.createdAt;

        await conversation.save();

        const populatedMessage = await Message.findById(
            savedMessage._id
        ).populate("sender", "fullName role profilePicture");

        return res.status(201).json({
            success: true,
            message: "Message sent.",
            data: populatedMessage
        });

    } catch (error) {
        console.error("HTTP chat send error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send message."
        });
    }
});

module.exports = router;