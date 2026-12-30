const mongoose = require("mongoose");
const ServiceRequest = require("../models/ServiceRequest");
const Review = require("../models/Review");
const User = require("../models/User");
const createNotification = require("../utils/notificationHelper");

// =====================================
// CONSTANTS
// =====================================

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

// =====================================
// HELPERS
// =====================================

const getUserId = (req) => req.user.id || req.user._id;

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const sendNotification = async (notificationData) => {
  try {
    await createNotification(notificationData);
  } catch (error) {
    console.error("Notification Error:", error.message);
  }
};

const getProviderCategories = (provider) => {
  const categories = new Set(
    Array.isArray(provider.serviceCategories)
      ? provider.serviceCategories
      : []
  );

  if (provider.serviceCategory) {
    categories.add(provider.serviceCategory);
  }

  return [...categories];
};

const providerMatchesArea = (providerArea, requestArea) => {
  if (!providerArea || !providerArea.trim()) {
    return true;
  }

  return new RegExp(
    escapeRegex(providerArea.trim()),
    "i"
  ).test(requestArea || "");
};

const isValidDate = (value) => {
  if (!value) return false;

  const date = new Date(value);

  return !Number.isNaN(date.getTime());
};

const getPakistanDate = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// =====================================
// CREATE SERVICE REQUEST - STUDENT
// =====================================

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

    if (
      !SERVICE_CATEGORIES.includes(serviceCategory) ||
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof serviceArea !== "string" ||
      typeof serviceAddress !== "string" ||
      typeof contactNumber !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !serviceArea.trim() ||
      !serviceAddress.trim() ||
      !contactNumber.trim() ||
      !isValidDate(preferredDate)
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

    if (
      !validDate ||
      selectedDateText < getPakistanDate()
    ) {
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

    // Find ALL matching providers.
    // Support both old serviceCategory and new serviceCategories.
    const providers = await User.find({
      role: "service_provider",
      $or: [
        { serviceCategory },
        { serviceCategories: serviceCategory }
      ]
    }).select("_id serviceArea");

    const matchingProviders = providers.filter((provider) =>
      providerMatchesArea(
        provider.serviceArea,
        serviceRequest.serviceArea
      )
    );

    await Promise.all(
      matchingProviders.map((provider) =>
        sendNotification({
          recipient: provider._id,
          sender: getUserId(req),
          type: "service_request_created",
          title: "New Service Opportunity",
          message: `A new ${serviceCategory.replaceAll(
            "_",
            " "
          )} request is available in ${serviceRequest.serviceArea}. You can submit your quotation.`,
          relatedServiceRequest: serviceRequest._id
        })
      )
    );

    return res.status(201).json({
      success: true,
      message: "Service request submitted successfully.",
      matchingProviders: matchingProviders.length,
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

// =====================================
// STUDENT - GET OWN SERVICE REQUESTS
// =====================================

const getMyServiceRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      student: getUserId(req)
    })
      .populate("provider", "fullName phone profilePicture")
      .populate("quotations.provider", "fullName phone profilePicture serviceCategory serviceCategories experienceYears serviceDescription")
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

    return res.status(200).json({
      success: true,
      count: requestsWithReviews.length,
      requests: requestsWithReviews
    });

  } catch (error) {
    console.error("Get Student Service Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// PROVIDER - GET AVAILABLE REQUESTS
// =====================================

const getAvailableServiceRequests = async (req, res) => {
  try {
    const provider = await User.findById(getUserId(req))
      .select("serviceCategory serviceCategories serviceArea");

    if (!provider) {
      return res.status(404).json({
        success: false,
        message: "Provider profile not found."
      });
    }

    const categories = getProviderCategories(provider);

    if (categories.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add your service skills to your profile."
      });
    }

    const filter = {
      serviceCategory: { $in: categories },
      status: "pending",
      provider: null,
      "quotations.provider": {
        $ne: getUserId(req)
      }
    };

    const requests = await ServiceRequest.find(filter)
      .populate("student", "fullName phone")
      .sort({ createdAt: -1 });

    const matchingRequests = requests.filter((request) =>
      providerMatchesArea(
        provider.serviceArea,
        request.serviceArea
      )
    );

    return res.status(200).json({
      success: true,
      count: matchingRequests.length,
      requests: matchingRequests
    });

  } catch (error) {
    console.error("Available Service Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load available service requests."
    });
  }
};

// =====================================
// PROVIDER - GET OWN ASSIGNED REQUESTS
// =====================================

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

// =====================================
// PROVIDER - SUBMIT QUOTATION
// =====================================

const submitQuotation = async (req, res) => {
  try {
    const {
      price,
      labourCharges,
      materialCharges,
      estimatedTime,
      details
    } = req.body;

    const requestId = req.params.id;
    const providerId = getUserId(req);

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID."
      });
    }

    const quotationPrice = Number(price);
    const labour = Number(labourCharges ?? 0);
    const materials = Number(materialCharges ?? 0);

    if (
      !Number.isFinite(quotationPrice) ||
      quotationPrice <= 0 ||
      !Number.isFinite(labour) ||
      labour < 0 ||
      !Number.isFinite(materials) ||
      materials < 0 ||
      typeof estimatedTime !== "string" ||
      !estimatedTime.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid quotation details."
      });
    }

    if (
      typeof details !== "undefined" &&
      typeof details !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Quotation details must be text."
      });
    }

    const provider = await User.findById(providerId);

    if (!provider || provider.role !== "service_provider") {
      return res.status(403).json({
        success: false,
        message: "Only service providers can submit quotations."
      });
    }

    const request = await ServiceRequest.findById(requestId);

    if (!request || request.status !== "pending" || request.provider) {
      return res.status(409).json({
        success: false,
        message: "This service request is no longer accepting quotations."
      });
    }

    const categories = getProviderCategories(provider);

    if (!categories.includes(request.serviceCategory)) {
      return res.status(403).json({
        success: false,
        message: "This request does not match your registered service skills."
      });
    }

    if (
      !providerMatchesArea(
        provider.serviceArea,
        request.serviceArea
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "This request is outside your registered service area."
      });
    }

    const existingQuotation = request.quotations.find(
      (quotation) =>
        quotation.provider.toString() === providerId.toString()
    );

    if (existingQuotation) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted a quotation for this request."
      });
    }

    request.quotations.push({
      provider: providerId,
      price: quotationPrice,
      labourCharges: labour,
      materialCharges: materials,
      estimatedTime: estimatedTime.trim(),
      details: details?.trim() || "",
      status: "pending"
    });

    await request.save();

    await sendNotification({
      recipient: request.student,
      sender: providerId,
      type: "service_request_created",
      title: "New Provider Quotation",
      message: `${provider.fullName} has submitted a quotation of PKR ${quotationPrice} for your ${request.serviceCategory.replaceAll("_", " ")} request.`,
      relatedServiceRequest: request._id
    });

    return res.status(201).json({
      success: true,
      message: "Quotation submitted successfully.",
      quotation: request.quotations[
        request.quotations.length - 1
      ]
    });

  } catch (error) {
    console.error("Submit Quotation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit quotation."
    });
  }
};

// =====================================
// STUDENT - GET QUOTATIONS FOR REQUEST
// =====================================

const getStudentQuotations = async (req, res) => {
  try {
    const requestId = req.params.id;

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service request ID."
      });
    }

    const request = await ServiceRequest.findOne({
      _id: requestId,
      student: getUserId(req)
    })
      .populate(
        "quotations.provider",
        "fullName phone profilePicture serviceCategory serviceCategories serviceDescription serviceArea serviceCharges experienceYears"
      )
      .select("title serviceCategory status provider agreedCharges quotations");

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found."
      });
    }

    return res.status(200).json({
      success: true,
      serviceRequest: request,
      quotations: request.quotations
    });

  } catch (error) {
    console.error("Get Quotations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load quotations."
    });
  }
};

// =====================================
// STUDENT - ACCEPT A QUOTATION
// =====================================

const acceptQuotation = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id, quotationId } = req.params;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(quotationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service or quotation ID."
      });
    }

    let updatedRequest = null;
    let selectedQuotation = null;
    let otherProviderIds = [];

    await session.withTransaction(async () => {
      const request = await ServiceRequest.findOne({
        _id: id,
        student: getUserId(req),
        status: "pending",
        provider: null
      }).session(session);

      if (!request) {
        throw new Error("REQUEST_NOT_AVAILABLE");
      }

      selectedQuotation = request.quotations.id(quotationId);

      if (
        !selectedQuotation ||
        selectedQuotation.status !== "pending"
      ) {
        throw new Error("QUOTATION_NOT_AVAILABLE");
      }

      const selectedProviderId = selectedQuotation.provider;

      otherProviderIds = request.quotations
        .filter(
          (quotation) =>
            quotation._id.toString() !== quotationId &&
            quotation.status === "pending"
        )
        .map((quotation) => quotation.provider);

      selectedQuotation.status = "accepted";

      request.quotations.forEach((quotation) => {
        if (
          quotation._id.toString() !== quotationId &&
          quotation.status === "pending"
        ) {
          quotation.status = "rejected";
        }
      });

      request.provider = selectedProviderId;
      request.agreedCharges = selectedQuotation.price;
      request.providerResponse =
        selectedQuotation.details || "";

      request.status = "accepted";

      await request.save({ session });

      updatedRequest = request;
    });

    await updatedRequest.populate([
      { path: "student", select: "fullName phone" },
      { path: "provider", select: "fullName phone email profilePicture" }
    ]);

    // Notify selected provider
    await sendNotification({
      recipient: updatedRequest.provider._id,
      sender: getUserId(req),
      type: "service_request_accepted",
      title: "Your Quotation Was Accepted!",
      message: `Your quotation of PKR ${updatedRequest.agreedCharges} was accepted. You have been assigned the service job.`,
      relatedServiceRequest: updatedRequest._id
    });

    // Notify other providers
    const uniqueOtherProviders = [
      ...new Set(
        otherProviderIds.map((providerId) =>
          providerId.toString()
        )
      )
    ];

    await Promise.all(
      uniqueOtherProviders.map((providerId) =>
        sendNotification({
          recipient: providerId,
          sender: getUserId(req),
          type: "service_request_rejected",
          title: "Quotation Not Selected",
          message: "The student selected another provider for this service request.",
          relatedServiceRequest: updatedRequest._id
        })
      )
    );

    return res.status(200).json({
      success: true,
      message: "Quotation accepted and provider assigned successfully.",
      serviceRequest: updatedRequest
    });

  } catch (error) {
    console.error("Accept Quotation Error:", error);

    if (error.message === "REQUEST_NOT_AVAILABLE") {
      return res.status(409).json({
        success: false,
        message: "This service request has already been assigned or cancelled."
      });
    }

    if (error.message === "QUOTATION_NOT_AVAILABLE") {
      return res.status(409).json({
        success: false,
        message: "This quotation is no longer available."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to accept quotation."
    });

  } finally {
    await session.endSession();
  }
};

// =====================================
// PROVIDER - WITHDRAW OWN QUOTATION
// =====================================

const withdrawQuotation = async (req, res) => {
  try {
    const { id, quotationId } = req.params;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(quotationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service or quotation ID."
      });
    }

    const request = await ServiceRequest.findOne({
      _id: id,
      status: "pending",
      provider: null
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request is no longer available."
      });
    }

    const quotation = request.quotations.id(quotationId);

    if (
      !quotation ||
      quotation.provider.toString() !== getUserId(req).toString()
    ) {
      return res.status(404).json({
        success: false,
        message: "Your quotation was not found."
      });
    }

    if (quotation.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: "This quotation can no longer be withdrawn."
      });
    }

    quotation.status = "withdrawn";

    await request.save();

    return res.status(200).json({
      success: true,
      message: "Quotation withdrawn successfully."
    });

  } catch (error) {
    console.error("Withdraw Quotation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to withdraw quotation."
    });
  }
};

// =====================================
// PROVIDER - MY QUOTATIONS
// =====================================

const getProviderQuotations = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      "quotations.provider": getUserId(req)
    })
      .populate("student", "fullName phone")
      .sort({ createdAt: -1 });

    const quotations = [];

    requests.forEach((request) => {
      request.quotations.forEach((quotation) => {
        if (
          quotation.provider.toString() === getUserId(req).toString()
        ) {
          quotations.push({
            serviceRequest: {
              _id: request._id,
              title: request.title,
              description: request.description,
              serviceCategory: request.serviceCategory,
              serviceArea: request.serviceArea,
              preferredDate: request.preferredDate,
              status: request.status
            },
            student: request.student,
            quotation
          });
        }
      });
    });

    return res.status(200).json({
      success: true,
      count: quotations.length,
      quotations
    });

  } catch (error) {
    console.error("Provider Quotations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your quotations."
    });
  }
};

// =====================================
// LEGACY RESPOND ENDPOINT
// =====================================

// Compatibility for the old dashboard.
// Accept now means submitting a quotation,
// not directly assigning the job.

const respondToServiceRequest = async (req, res) => {
  try {
    const { action, providerResponse, agreedCharges } = req.body;

    if (action === "reject") {
      return res.status(200).json({
        success: true,
        message: "Request skipped. It remains available to other providers."
      });
    }

    if (action !== "accept") {
      return res.status(400).json({
        success: false,
        message: "Invalid action."
      });
    }

    req.body = {
      price: agreedCharges,
      labourCharges: 0,
      materialCharges: 0,
      estimatedTime: "To be discussed",
      details: providerResponse || ""
    };

    return submitQuotation(req, res);

  } catch (error) {
    console.error("Legacy Respond Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit quotation."
    });
  }
};

// =====================================
// PROVIDER - UPDATE SERVICE PROGRESS
// =====================================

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
      provider: getUserId(req),
      status:
        status === "in_progress"
          ? "accepted"
          : "in_progress"
    };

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

// =====================================
// STUDENT - CANCEL OWN PENDING REQUEST
// =====================================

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
        $set: {
          status: "cancelled",
          "quotations.$[quotation].status": "rejected"
        }
      },
      {
        new: true,
        runValidators: true,
        arrayFilters: [
          { "quotation.status": "pending" }
        ]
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

// =====================================
// EXPORT ALL FUNCTIONS
// =====================================

module.exports = {
  createServiceRequest,
  getMyServiceRequests,
  getAvailableServiceRequests,
  getProviderServiceRequests,
  respondToServiceRequest,
  submitQuotation,
  getStudentQuotations,
  acceptQuotation,
  withdrawQuotation,
  getProviderQuotations,
  updateServiceProgress,
  cancelServiceRequest
};