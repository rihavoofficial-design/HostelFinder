const mongoose = require("mongoose");
const ServiceRequest = require("../models/ServiceRequest");
const Review = require("../models/Review");
const User = require("../models/User");
const createNotification = require("../utils/notificationHelper");

const getUserId = (req) => req.user.id || req.user._id;


// Escape special characters in service area
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};


// Safe notification creator
const sendNotification = async (notificationData) => {
  try {
    await createNotification(notificationData);
  } catch (error) {
    console.error("Notification Error:", error.message);
  }
};


// CREATE SERVICE REQUEST - STUDENT
const createServiceRequest = async (req, res) => {
  try {
    const {
      serviceCategory,
      title,
      description,
      serviceArea,
      serviceAddress,
      contactNumber,
      preferredDate
    } = req.body;

    const allowedCategories = [
      "cleaning",
      "electrician",
      "plumber",
      "laundry",
      "water_supplier",
      "internet_technician",
      "carpenter",
      "security",
      "other"
    ];

    if (
      !allowedCategories.includes(serviceCategory) ||
      !title?.trim() ||
      !description?.trim() ||
      !serviceArea?.trim() ||
      !serviceAddress?.trim() ||
      !contactNumber?.trim() ||
      !preferredDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required service details."
      });
    }

    const selectedDateText = String(preferredDate).slice(0, 10);

const [year, month, day] = selectedDateText
  .split("-")
  .map(Number);

const date = new Date(
  Date.UTC(year, month - 1, day)
);

const validDate =
  /^\d{4}-\d{2}-\d{2}$/.test(selectedDateText) &&
  date.getUTCFullYear() === year &&
  date.getUTCMonth() === month - 1 &&
  date.getUTCDate() === day;

// Get today's date according to Pakistan time
const dateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Karachi",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
}).formatToParts(new Date());

const dateValues = Object.fromEntries(
  dateParts.map((part) => [part.type, part.value])
);

const todayInPakistan =
  `${dateValues.year}-${dateValues.month}-${dateValues.day}`;

if (!validDate || selectedDateText < todayInPakistan) {
  return res.status(400).json({
    success: false,
    message: "Please select today or a future service date."
  });
}

    const serviceRequest = await ServiceRequest.create({
      student: getUserId(req),
      serviceCategory,
      title: title.trim(),
      description: description.trim(),
      serviceArea: serviceArea.trim(),
      serviceAddress: serviceAddress.trim(),
      contactNumber: contactNumber.trim(),
      preferredDate: date
    });

    // Notify matching service providers
    try {
      const providerFilter = {
        role: "service_provider",
        serviceCategory
      };

      if (serviceArea.trim()) {
        providerFilter.serviceArea = {
          $regex: escapeRegex(serviceArea.trim()),
          $options: "i"
        };
      }

      const providers = await User.find(providerFilter).select("_id");

      await Promise.all(
        providers.map((provider) =>
          sendNotification({
            recipient: provider._id,
            sender: getUserId(req),
            type: "service_request_created",
            title: "New Service Request",
            message: `A student has submitted a new ${serviceCategory.replaceAll(
              "_",
              " "
            )} service request.`,
            relatedServiceRequest: serviceRequest._id
          })
        )
      );

    } catch (notificationError) {
      console.error(
        "Provider Notification Error:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Service request submitted successfully.",
      serviceRequest
    });

  } catch (error) {
    console.error("Create Service Request Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create service request."
    });
  }
};


// STUDENT - GET OWN SERVICE REQUESTS
const getMyServiceRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      student: getUserId(req)
    })
      .populate("provider", "fullName phone")
      .sort({ createdAt: -1 });

    const reviews = await Review.find({
      student: getUserId(req)
    }).select("serviceRequest rating comment");

    const reviewMap = new Map(
      reviews.map((review) => [
        review.serviceRequest.toString(),
        review
      ])
    );

    const requestsWithReviews = requests.map((request) => {
      const requestObject = request.toObject();

      requestObject.review =
        reviewMap.get(request._id.toString()) || null;

      return requestObject;
    });

    res.status(200).json({
      requests: requestsWithReviews
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// PROVIDER - GET AVAILABLE REQUESTS
const getAvailableServiceRequests = async (req, res) => {
  try {
    const provider = await User.findById(getUserId(req))
      .select("serviceCategory serviceArea");

    if (!provider || !provider.serviceCategory) {
      return res.status(400).json({
        success: false,
        message: "Your service provider profile is incomplete."
      });
    }

    const filter = {
      serviceCategory: provider.serviceCategory,
      status: "pending",
      provider: null
    };

    if (provider.serviceArea?.trim()) {
      filter.serviceArea = {
        $regex: escapeRegex(provider.serviceArea.trim()),
        $options: "i"
      };
    }

    const requests = await ServiceRequest.find(filter)
      .populate("student", "fullName phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });

  } catch (error) {
    console.error("Available Service Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load available service requests."
    });
  }
};


// PROVIDER - GET OWN ASSIGNED REQUESTS
const getProviderServiceRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      provider: getUserId(req)
    })
      .populate("student", "fullName phone email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });

  } catch (error) {
    console.error("Provider Service Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your assigned requests."
    });
  }
};


// PROVIDER - ACCEPT OR REJECT REQUEST
const respondToServiceRequest = async (req, res) => {
  try {
    const { action, providerResponse, agreedCharges } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID."
      });
    }

    if (!["accept", "reject"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be accept or reject."
      });
    }

    let charges = null;

    if (action === "accept") {
      charges = Number(agreedCharges);

      if (!Number.isFinite(charges) || charges < 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid agreed service charges."
        });
      }
    }

    const provider = await User.findById(getUserId(req))
      .select("serviceCategory serviceArea");

    if (!provider || !provider.serviceCategory) {
      return res.status(400).json({
        success: false,
        message: "Your service provider profile is incomplete."
      });
    }

    const filter = {
      _id: req.params.id,
      serviceCategory: provider.serviceCategory,
      status: "pending",
      provider: null
    };

    if (provider.serviceArea?.trim()) {
      filter.serviceArea = {
        $regex: escapeRegex(provider.serviceArea.trim()),
        $options: "i"
      };
    }

    const updatedRequest = await ServiceRequest.findOneAndUpdate(
      filter,
      {
        $set: {
          status: action === "accept" ? "accepted" : "rejected",
          providerResponse: providerResponse?.trim() || "",
          ...(action === "accept"
            ? {
                provider: getUserId(req),
                agreedCharges: charges
              }
            : {})
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate("student", "fullName phone");

    if (!updatedRequest) {
      return res.status(409).json({
        success: false,
        message: "Request is no longer available or does not match your service profile."
      });
    }

    // Notify student about provider's decision
    await sendNotification({
      recipient: updatedRequest.student._id,
      sender: getUserId(req),
      type:
        action === "accept"
          ? "service_request_accepted"
          : "service_request_rejected",
      title:
        action === "accept"
          ? "Service Request Accepted"
          : "Service Request Rejected",
      message:
        action === "accept"
          ? `Your service request has been accepted. Agreed charges: PKR ${charges}.`
          : "Your service request has been rejected by the service provider.",
      relatedServiceRequest: updatedRequest._id
    });

    return res.status(200).json({
      success: true,
      message: `Service request ${action}ed successfully.`,
      serviceRequest: updatedRequest
    });

  } catch (error) {
    console.error("Respond to Service Request Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process service request."
    });
  }
};


// PROVIDER - UPDATE SERVICE PROGRESS
const updateServiceProgress = async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID."
      });
    }

    if (!["in_progress", "completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service progress status."
      });
    }

    const filter = {
      _id: req.params.id,
      provider: getUserId(req)
    };

    filter.status =
      status === "in_progress" ? "accepted" : "in_progress";

    const updatedRequest = await ServiceRequest.findOneAndUpdate(
      filter,
      {
        $set: { status }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate("student", "fullName phone");

    if (!updatedRequest) {
      return res.status(409).json({
        success: false,
        message: "Request not found or this status change is not allowed."
      });
    }

    // Notify student about service progress
    await sendNotification({
      recipient: updatedRequest.student._id,
      sender: getUserId(req),
      type:
        status === "in_progress"
          ? "service_started"
          : "service_completed",
      title:
        status === "in_progress"
          ? "Service Started"
          : "Service Completed",
      message:
        status === "in_progress"
          ? "Your service provider has started your service."
          : "Your service provider has marked your service as completed.",
      relatedServiceRequest: updatedRequest._id
    });

    return res.status(200).json({
      success: true,
      message: `Service marked as ${status.replace("_", " ")}.`,
      serviceRequest: updatedRequest
    });

  } catch (error) {
    console.error("Update Service Progress Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update service progress."
    });
  }
};


// STUDENT - CANCEL OWN PENDING REQUEST
const cancelServiceRequest = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID."
      });
    }

    const request = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        student: getUserId(req),
        status: "pending",
        provider: null
      },
      {
        $set: { status: "cancelled" }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!request) {
      return res.status(409).json({
        success: false,
        message: "Request not found or can no longer be cancelled."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service request cancelled successfully.",
      serviceRequest: request
    });

  } catch (error) {
    console.error("Cancel Service Request Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel service request."
    });
  }
};


module.exports = {
  createServiceRequest,
  getMyServiceRequests,
  getAvailableServiceRequests,
  getProviderServiceRequests,
  respondToServiceRequest,
  updateServiceProgress,
  cancelServiceRequest
};