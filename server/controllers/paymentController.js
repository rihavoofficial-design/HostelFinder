const mongoose = require("mongoose");
const crypto = require("crypto");
const Safepay = require("@sfpy/node-core");

const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const ServiceRequest = require("../models/ServiceRequest");

const getUserId = (req) => req.user.id || req.user._id;


// =====================================
// SAFEPAY CLIENT
// =====================================

const getSafepayClient = () => {
  const secretKey = process.env.SAFEPAY_SECRET_KEY;
  const host = process.env.SAFEPAY_HOST;

  if (!secretKey || !process.env.SAFEPAY_API_KEY || !host) {
    throw new Error("Safepay configuration is incomplete.");
  }

  return Safepay(secretKey, {
    authType: "secret",
    host: host.replace(/\/$/, "")
  });
};


// =====================================
// GENERATE AUTHENTICATION TOKEN
// =====================================

const generateAuthenticationToken = async () => {
  const host = process.env.SAFEPAY_HOST?.replace(/\/$/, "");
  const secretKey = process.env.SAFEPAY_SECRET_KEY;

  if (!host || !secretKey) {
    throw new Error("Safepay credentials are missing.");
  }

  const response = await fetch(
    `${host}/client/passport/v1/token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SFPY-MERCHANT-SECRET": secretKey
      },
      body: JSON.stringify({})
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Safepay authentication failed: ${response.status}`
    );
  }

  if (!data.data || typeof data.data !== "string") {
    throw new Error("Safepay authentication token was not received.");
  }

  return data.data;
};


// =====================================
// CREATE PAYMENT CHECKOUT
// =====================================

const createCheckout = async (req, res) => {
  let payment = null;

  try {
    const { bookingId, serviceRequestId } = req.body;
    const studentId = getUserId(req);

    if (Boolean(bookingId) === Boolean(serviceRequestId)) {
      return res.status(400).json({
        success: false,
        message: "Provide either bookingId or serviceRequestId."
      });
    }

    let amount = 0;
    let providerId = null;
    const paymentSource = {};

    // HOSTEL BOOKING PAYMENT

    if (bookingId) {
      if (!mongoose.isValidObjectId(bookingId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID."
        });
      }

      const booking = await Booking.findOne({
        _id: bookingId,
        student: studentId,
        bookingSource: "online",
        status: "approved"
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Approved online booking not found."
        });
      }

      amount = Number(booking.totalAmount);
      paymentSource.booking = booking._id;
    }

    // SERVICE REQUEST PAYMENT

    if (serviceRequestId) {
      if (!mongoose.isValidObjectId(serviceRequestId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid service request ID."
        });
      }

      const serviceRequest = await ServiceRequest.findOne({
        _id: serviceRequestId,
        student: studentId,
        provider: { $ne: null },
        status: "accepted"
      });

      if (!serviceRequest) {
        return res.status(404).json({
          success: false,
          message: "Accepted service request not found."
        });
      }

      amount = Number(serviceRequest.agreedCharges);
      providerId = serviceRequest.provider;
      paymentSource.serviceRequest = serviceRequest._id;
    }

    // VALIDATE PAYMENT AMOUNT

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount."
      });
    }

    const amountInPaisa = Math.round(amount * 100);

    if (!Number.isSafeInteger(amountInPaisa)) {
      return res.status(400).json({
        success: false,
        message: "Payment amount is too large."
      });
    }

    // CHECK PREVIOUS SUCCESSFUL PAYMENT

    const existingPayment = await Payment.findOne({
      student: studentId,
      ...paymentSource,
      status: "paid"
    });

    if (existingPayment) {
      return res.status(409).json({
        success: false,
        message: "This payment has already been completed."
      });
    }

    // CREATE PAYMENT RECORD

    const orderId = `RIH-${crypto.randomUUID()}`;

    payment = await Payment.create({
      ...paymentSource,
      student: studentId,
      provider: providerId,
      orderId,
      amount,
      currency: "PKR",
      gateway: "safepay",
      status: "initiated"
    });

    // CREATE SAFEPAY CLIENT

    const safepay = getSafepayClient();

    // CREATE PAYMENT TRACKER

    const trackerResponse = await safepay.payments.session.setup({
      merchant_api_key: process.env.SAFEPAY_API_KEY,
      intent: "CYBERSOURCE",
      mode: "payment",
      entry_mode: "raw",
      currency: "PKR",
      amount: amountInPaisa,
      metadata: {
        order_id: orderId
      },
      include_fees: false
    });

    const trackerToken =
      trackerResponse?.data?.tracker?.token;

    if (!trackerToken) {
      throw new Error(
        "Safepay payment tracker was not generated."
      );
    }

    // GENERATE AUTHENTICATION TOKEN

    const authenticationToken =
      await generateAuthenticationToken();

    if (!authenticationToken) {
      throw new Error(
        "Safepay authentication token is missing."
      );
    }

    // CHECK ENVIRONMENT

    const environment = (
      process.env.SAFEPAY_ENV || "sandbox"
    ).toLowerCase();

    if (!["sandbox", "production"].includes(environment)) {
      throw new Error("Invalid Safepay environment.");
    }

    // GENERATE CHECKOUT URL

    if (
      typeof safepay.checkout?.createCheckoutUrl !== "function"
    ) {
      throw new Error(
        "Safepay createCheckoutUrl function is unavailable."
      );
    }

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    const checkoutUrl = safepay.checkout.createCheckoutUrl({
      env: environment,
      tracker: trackerToken,
      tbt: authenticationToken,
      source: "hosted",
      redirect_url:
        `${frontendUrl}/payment-result?paymentId=${payment._id}`,
      cancel_url:
        `${frontendUrl}/payment-result?status=cancelled&paymentId=${payment._id}`
    });

    if (
      typeof checkoutUrl !== "string" ||
      !checkoutUrl.startsWith("https://")
    ) {
      throw new Error(
        "Safepay did not generate a valid HTTPS checkout URL."
      );
    }

    // SAVE PAYMENT INFORMATION

    payment.gatewayTrackerToken = trackerToken;
    payment.checkoutUrl = checkoutUrl;
    payment.status = "pending";

    await payment.save();

    return res.status(201).json({
      success: true,
      message: "Payment checkout created successfully.",
      payment: {
        id: payment._id,
        orderId: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        checkoutUrl: payment.checkoutUrl
      }
    });

  } catch (error) {
    console.error(
      "Create Checkout Error:",
      error.message
    );

    if (payment) {
      await Payment.findByIdAndUpdate(
        payment._id,
        {
          $set: {
            status: "failed",
            failureReason: error.message
          }
        }
      ).catch((updateError) => {
        console.error(
          "Payment Update Error:",
          updateError.message
        );
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create payment checkout.",
      error: error.message
    });
  }
};


// =====================================
// STUDENT - GET MY PAYMENTS
// =====================================

const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      student: getUserId(req)
    })
      .populate({
        path: "booking",
        populate: {
          path: "hostel",
          select: "hostelName location city"
        }
      })
      .populate(
        "serviceRequest",
        "title serviceCategory"
      )
      .sort({
        createdAt: -1
      });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments
    });

  } catch (error) {
    console.error(
      "Get Payments Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to load payments."
    });
  }
};


// =====================================
// STUDENT - GET PAYMENT DETAILS
// =====================================

const getPaymentDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID."
      });
    }

    const payment = await Payment.findOne({
      _id: req.params.id,
      student: getUserId(req)
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found."
      });
    }

    return res.status(200).json({
      success: true,
      payment
    });

  } catch (error) {
    console.error(
      "Get Payment Details Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to load payment details."
    });
  }
};


// =====================================
// PROVIDER - GET EARNINGS & PAYMENTS
// =====================================

const getProviderEarnings = async (req, res) => {
  try {
    const providerId = getUserId(req);

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const skip = (page - 1) * limit;

    // Only payments belonging to this provider.
    const providerFilter = {
      provider: providerId,
      serviceRequest: { $ne: null }
    };

    const [
      payments,
      totalPayments,
      earningsSummary
    ] = await Promise.all([
      Payment.find(providerFilter)
        .populate("student", "name email phone")
        .populate(
          "serviceRequest",
          "title category serviceCategory status"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Payment.countDocuments(providerFilter),

      Payment.aggregate([
        {
          $match: {
            provider: new mongoose.Types.ObjectId(
              String(providerId)
            ),
            serviceRequest: { $ne: null }
          }
        },
        {
          $group: {
            _id: null,

            totalEarnings: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "paid"] },
                  "$amount",
                  0
                ]
              }
            },

            pendingAmount: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$status",
                      ["initiated", "pending"]
                    ]
                  },
                  "$amount",
                  0
                ]
              }
            },

            paidCount: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "paid"] },
                  1,
                  0
                ]
              }
            },

            pendingCount: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$status",
                      ["initiated", "pending"]
                    ]
                  },
                  1,
                  0
                ]
              }
            },

            failedCount: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "failed"] },
                  1,
                  0
                ]
              }
            },

            refundedAmount: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "refunded"] },
                  "$amount",
                  0
                ]
              }
            }
          }
        }
      ])
    ]);

    const summary = earningsSummary[0] || {
      totalEarnings: 0,
      pendingAmount: 0,
      paidCount: 0,
      pendingCount: 0,
      failedCount: 0,
      refundedAmount: 0
    };

    return res.status(200).json({
      success: true,

      summary: {
        totalEarnings: summary.totalEarnings || 0,
        pendingAmount: summary.pendingAmount || 0,
        refundedAmount: summary.refundedAmount || 0,
        paidPayments: summary.paidCount || 0,
        pendingPayments: summary.pendingCount || 0,
        failedPayments: summary.failedCount || 0,
        currency: "PKR"
      },

      pagination: {
        page,
        limit,
        totalPayments,
        totalPages: Math.ceil(totalPayments / limit)
      },

      payments
    });

  } catch (error) {
    console.error(
      "Provider Earnings Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to load provider earnings."
    });
  }
};


// =====================================
// EXPORT
// =====================================

module.exports = {
  createCheckout,
  getMyPayments,
  getPaymentDetails,
  getProviderEarnings
};