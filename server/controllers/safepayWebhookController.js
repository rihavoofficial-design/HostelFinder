const crypto = require("crypto");

const Payment = require("../models/Payment");

const SafepayWebhookEvent = require(
  "../models/SafepayWebhookEvent"
);


// =====================================
// VERIFY SAFEPAY SIGNATURE
// =====================================

const verifySafepaySignature = (
  payload,
  signature,
  webhookSecret
) => {
  if (!payload || !signature || !webhookSecret) {
    return false;
  }

  try {
    // Safepay documented payload format
    const canonicalPayload = Buffer.from(
      JSON.stringify(payload)
    );

    // SHA-512 HMAC
    const expectedSignature = crypto
      .createHmac("sha512", webhookSecret.trim())
      .update(canonicalPayload)
      .digest("hex");

    const receivedSignature = String(signature)
      .trim()
      .replace(/^sha512=/i, "")
      .toLowerCase();

    if (!/^[a-f0-9]{128}$/.test(receivedSignature)) {
      return false;
    }

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "hex"
    );

    const receivedBuffer = Buffer.from(
      receivedSignature,
      "hex"
    );

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      expectedBuffer,
      receivedBuffer
    );

  } catch (error) {
    console.error("Signature Verification Error:", error.message);
    return false;
  }
};


// =====================================
// SAFEPAY WEBHOOK CONTROLLER
// =====================================

const handleSafepayWebhook = async (req, res) => {

  let webhookLog = null;

  try {

    const webhookSecret =
      process.env.SAFEPAY_WEBHOOK_SECRET;

    const merchantApiKey =
      process.env.SAFEPAY_API_KEY;

    const signature =
      req.get("X-SFPY-SIGNATURE");

    // Raw body is required for parsing the event.
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Raw webhook body is required."
      });
    }

    if (!webhookSecret || !merchantApiKey) {
      return res.status(500).json({
        success: false,
        message: "Webhook configuration is incomplete."
      });
    }

    // Parse JSON payload
    let event;

    try {
      event = JSON.parse(req.body.toString("utf8"));
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook JSON."
      });
    }

    // Verify signature
    const validSignature = verifySafepaySignature(
      event,
      signature,
      webhookSecret
    );

    if (!validSignature) {
      console.error(
        "Safepay webhook signature verification failed."
      );

      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature."
      });
    }

    // Verify merchant
    if (event.merchant_api_key !== merchantApiKey) {
      return res.status(401).json({
        success: false,
        message: "Invalid merchant API key."
      });
    }

    if (!event.token || !event.type || !event.data) {
      return res.status(400).json({
        success: false,
        message: "Invalid Safepay event."
      });
    }

    console.log(
      "Verified Safepay Event:",
      event.type
    );

    // Check duplicate event
    const existingEvent = await SafepayWebhookEvent.findOne({
      eventToken: event.token
    });

    if (existingEvent?.status === "processed") {
      return res.status(200).json({
        success: true,
        message: "Webhook already processed."
      });
    }

    // Create or update event log
    if (existingEvent) {
      webhookLog = existingEvent;
      webhookLog.status = "processing";
      await webhookLog.save();
    } else {
      webhookLog = await SafepayWebhookEvent.create({
        eventToken: event.token,
        eventType: event.type,
        tracker: event.data.tracker || null,
        orderId: event.data.metadata?.order_id || null,
        status: "processing"
      });
    }

    // Find RIHAVO payment
    const orderId = event.data.metadata?.order_id;
    const tracker = event.data.tracker;

    let payment = null;

    if (orderId) {
      payment = await Payment.findOne({
        orderId
      });
    }

    if (!payment && tracker) {
      payment = await Payment.findOne({
        gatewayTrackerToken: tracker
      });
    }

    // Ignore unrelated Safepay events
    if (!payment) {
      webhookLog.status = "processed";
      webhookLog.processedAt = new Date();

      await webhookLog.save();

      return res.status(200).json({
        success: true,
        ignored: true,
        message: "Event does not match a RIHAVO payment."
      });
    }

    // Verify tracker
    if (
      payment.gatewayTrackerToken &&
      tracker !== payment.gatewayTrackerToken
    ) {
      throw new Error("Payment tracker mismatch.");
    }

    // PAYMENT SUCCESSFUL
    if (event.type === "payment.succeeded") {

      const receivedAmount = Number(event.data.amount);

      const expectedAmount = Math.round(
        payment.amount * 100
      );

      if (
        receivedAmount !== expectedAmount ||
        event.data.currency !== payment.currency
      ) {
        throw new Error(
          "Payment amount or currency mismatch."
        );
      }

      if (payment.status !== "paid") {

        payment.status = "paid";

        payment.gatewayReference = tracker || null;

        payment.paidAt =
          event.data.charged_at?.seconds
            ? new Date(
                event.data.charged_at.seconds * 1000
              )
            : new Date();

        await payment.save();

        console.log(
          "RIHAVO PAYMENT SUCCESSFUL:",
          payment.orderId
        );
      }
    }

    // PAYMENT FAILED
    else if (event.type === "payment.failed") {

      if (payment.status !== "paid") {

        payment.status = "failed";

        payment.failureReason =
          event.data.message ||
          event.data.category ||
          "Payment failed.";

        await payment.save();

        console.log(
          "RIHAVO PAYMENT FAILED:",
          payment.orderId
        );
      }
    }

    // PAYMENT REFUNDED
    else if (event.type === "payment.refunded") {

      const refundAmount = Number(
        event.data.refund_amount || 0
      );

      const originalAmount = Math.round(
        payment.amount * 100
      );

      // Current model supports full refund status.
      if (refundAmount === originalAmount) {
        payment.status = "refunded";
        await payment.save();
      }
    }

    // Mark event processed
    webhookLog.status = "processed";
    webhookLog.processedAt = new Date();

    await webhookLog.save();

    return res.status(200).json({
      success: true,
      message: "Safepay webhook processed successfully."
    });

  } catch (error) {

    console.error(
      "Safepay Webhook Error:",
      error.message
    );

    if (webhookLog) {
      webhookLog.status = "failed";

      await webhookLog.save().catch(() => {});
    }

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed."
    });
  }
};


module.exports = {
  handleSafepayWebhook
};