const Notification = require("../models/Notification");

const createNotification = async ({
  recipient,
  sender = null,
  type,
  title,
  message,
  relatedServiceRequest = null
}) => {
  try {
    if (!recipient) {
      return null;
    }

    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      relatedServiceRequest
    });

    return notification;

  } catch (error) {
    console.error(
      "Notification creation failed:",
      error.message
    );

    return null;
  }
};

module.exports = createNotification;