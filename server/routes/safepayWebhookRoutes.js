const express = require("express");
const router = express.Router();

const {
  handleSafepayWebhook
} = require("../controllers/safepayWebhookController");

if (typeof handleSafepayWebhook !== "function") {
  throw new Error(
    "Safepay webhook controller function not found."
  );
}

router.post(
  "/",
  express.raw({
    type: "application/json"
  }),
  handleSafepayWebhook
);

module.exports = router;