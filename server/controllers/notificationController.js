const Notification = require("../models/Notification");

// GET: Logged-in user's notifications
const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const notifications = await Notification.find({
      recipient: userId
    })
      .populate("sender", "fullName")
      .populate("relatedServiceRequest", "title status")
      .sort({ createdAt: -1 })
      .limit(100);

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      isRead: false
    });

    res.status(200).json({
      message: "Notifications fetched successfully.",
      unreadCount,
      totalNotifications: notifications.length,
      notifications
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// PUT: Mark one notification as read
const markNotificationAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { id } = req.params;

    const notification = await Notification.findOneAndUpdate(
      {
        _id: id,
        recipient: userId
      },
      {
        isRead: true,
        readAt: new Date()
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found."
      });
    }

    res.status(200).json({
      message: "Notification marked as read.",
      notification
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// PUT: Mark all notifications as read
const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    await Notification.updateMany(
      {
        recipient: userId,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    res.status(200).json({
      message: "All notifications marked as read."
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


module.exports = {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
};