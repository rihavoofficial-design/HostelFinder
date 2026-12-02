const Review = require("../models/Review");
const ServiceRequest = require("../models/ServiceRequest");
const createNotification = require("../utils/notificationHelper");

const getUserId = (req) => req.user.id || req.user._id;


// STUDENT: Submit a review
const createReview = async (req, res) => {
  try {
    const { serviceRequestId, rating, comment } = req.body;
    const studentId = getUserId(req);

    if (!serviceRequestId || rating === undefined || rating === null) {
      return res.status(400).json({
        message: "Service request and rating are required."
      });
    }

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5."
      });
    }

    const serviceRequest = await ServiceRequest.findById(
      serviceRequestId
    );

    if (!serviceRequest) {
      return res.status(404).json({
        message: "Service request not found."
      });
    }

    if (serviceRequest.student.toString() !== studentId.toString()) {
      return res.status(403).json({
        message: "You can only review your own service requests."
      });
    }

    if (serviceRequest.status !== "completed") {
      return res.status(400).json({
        message: "You can review only completed services."
      });
    }

    if (!serviceRequest.provider) {
      return res.status(400).json({
        message: "No service provider is assigned."
      });
    }

    const existingReview = await Review.findOne({
      serviceRequest: serviceRequestId
    });

    if (existingReview) {
      return res.status(400).json({
        message: "You have already reviewed this service."
      });
    }

    // CREATE REVIEW
    const review = await Review.create({
      serviceRequest: serviceRequestId,
      student: studentId,
      provider: serviceRequest.provider,
      rating: Number(rating),
      comment: comment?.trim() || ""
    });

    // NOTIFY SERVICE PROVIDER
    try {
      await createNotification({
        recipient: serviceRequest.provider,
        sender: studentId,
        type: "review_received",
        title: "New Review Received",
        message: `A student has submitted a ${rating}-star review for your completed service.`,
        relatedServiceRequest: serviceRequest._id
      });

    } catch (notificationError) {
      console.error(
        "Review Notification Error:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully!",
      review
    });

  } catch (error) {
    console.error("Create Review Error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.code === 11000
          ? "You have already reviewed this service."
          : error.message
    });
  }
};


// PROVIDER: Get received reviews
const getProviderReviews = async (req, res) => {
  try {
    const providerId = getUserId(req);

    const reviews = await Review.find({
      provider: providerId
    })
      .populate("student", "fullName")
      .populate("serviceRequest", "title serviceCategory")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;

    const averageRating = totalReviews
      ? Number(
          (
            reviews.reduce(
              (total, review) => total + review.rating,
              0
            ) / totalReviews
          ).toFixed(1)
        )
      : 0;

    return res.status(200).json({
      success: true,
      totalReviews,
      averageRating,
      reviews
    });

  } catch (error) {
    console.error("Get Provider Reviews Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createReview,
  getProviderReviews
};