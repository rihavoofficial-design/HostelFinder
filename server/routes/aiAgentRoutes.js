const express = require("express");
const router = express.Router();
const { GoogleGenAI } = require("@google/genai");
const OpenAI = require("openai");
const Hostel = require("../models/Hostel");

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const withTimeout = (promise, ms = 7000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("AI_TIMEOUT")), ms)),
  ]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function extractBudget(text) {
  const lower = text.toLowerCase();
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
  const hazarMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:hazar|hazaar|thousand)/);
  if (hazarMatch) return Math.round(parseFloat(hazarMatch[1]) * 1000);
  const numMatch = lower.match(/\b(\d{4,6})\b/);
  if (numMatch) return parseInt(numMatch[1], 10);
  return null;
}

function detectRomanUrdu(text) {
  const urduKeywords = [
    "hai", "hain", "ho", "ka", "ki", "ke", "ko", "mein", "me", "se",
    "kya", "kaise", "kitna", "kitne", "chahiye", "chahte", "batao", "batayein",
    "sasta", "mehenga", "acha", "behtareen", "karna", "karein", "paisa",
    "paise", "kiraya", "kamra", "ladko", "ladkiyon", "shukriya", "theek",
    "nahi", "haan", "ji", "mujhe", "hum", "aap", "tum", "konsa", "kahan"
  ];
  const words = text.toLowerCase().split(/\W+/);
  let matchCount = 0;
  for (const w of words) {
    if (urduKeywords.includes(w)) matchCount++;
  }
  return matchCount >= 1;
}

function formatHostelCard(h, index, isUrdu) {
  const amenitiesText = Array.isArray(h.amenities) && h.amenities.length > 0
    ? h.amenities.slice(0, 4).join(", ")
    : "Wi-Fi, Security, Clean Rooms";

  if (isUrdu) {
    return (
      `${index}. **${h.hostelName}** — ${h.city} (${h.location || "Main Area"})\n` +
      `   • Mahana Rent: **Rs. ${Number(h.monthlyRent || 0).toLocaleString()}**\n` +
      `   • Category: ${h.gender || "Students"} | Room: ${h.roomType || "Standard"}\n` +
      `   • Sahuliyat: ${amenitiesText}`
    );
  }
  return (
    `${index}. **${h.hostelName}** — ${h.city} (${h.location || "Main Area"})\n` +
    `   • Monthly Rent: **Rs. ${Number(h.monthlyRent || 0).toLocaleString()}**\n` +
    `   • Category: ${h.gender || "Students"} | Room: ${h.roomType || "Standard"}\n` +
    `   • Amenities: ${amenitiesText}`
  );
}

// 100% Dynamic Local Intent Engine (Jab APIs busy hon)
function smartDatabaseFallback(message, hostels) {
  const q = message.toLowerCase().trim();
  const isUrdu = detectRomanUrdu(q);
  const budget = extractBudget(q);

  if (/^(hi|hello|salam|assalam|aoa)\b/.test(q)) {
    return isUrdu
      ? `Walaikum Assalam! Main **RIHAVO AI Assistant** hoon. Hamare paas is waqt **${hostels.length} verified hostels** available hain. Aap kis city ya budget mein hostel dhoond rahe hain?`
      : `Hello! Welcome to RIHAVO AI Support. We have ${hostels.length} verified hostels available. Which city or budget are you looking in?`;
  }

  if (/\b(pay|payment|safepay|easypaisa|jazzcash|card)\b/.test(q)) {
    return isUrdu
      ? `**Safepay Payment:** Hostel card par "Book Now" click karke aap Safepay secure checkout ke zariye Debit/Credit Card, JazzCash ya Easypaisa se payment kar sakte hain.`
      : `**Safepay Payment:** Click "Book Now" on any hostel card to complete secure payment via Cards, JazzCash, or Easypaisa.`;
  }

  let filtered = [...hostels];
  if (budget) {
    filtered = filtered.filter((h) => Number(h.monthlyRent) > 0 && Number(h.monthlyRent) <= budget);
  }

  const topResults = (filtered.length > 0 ? filtered : hostels).slice(0, 4);
  const cards = topResults.map((h, idx) => formatHostelCard(h, idx + 1, isUrdu)).join("\n\n");

  return isUrdu
    ? `Aapke sawal "${message}" ke mutabiq yeh behtareen hostels maujood hain:\n\n${cards}`
    : `Here are the matching options for "${message}":\n\n${cards}`;
}

router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    // 1. Fetch live database hostels
    const hostels = await Hostel.find({})
      .select("hostelName city location monthlyRent gender roomType amenities description")
      .limit(30)
      .lean();

    const hostelContext = hostels.length > 0
      ? hostels.map((h, i) => `${i + 1}. **${h.hostelName}** | City: ${h.city} | Area: ${h.location || "N/A"} | Rent: Rs. ${h.monthlyRent}/month | For: ${h.gender} | Room: ${h.roomType} | Amenities: ${Array.isArray(h.amenities) ? h.amenities.join(", ") : "Standard"}`).join("\n")
      : "No hostels listed.";

    // System instruction ko mazeed dynamic aur strict banaya hai taake har bar alag jawab de
    const systemInstruction = `
      You are the official RIHAVO (HostelFinder) AI Student Support Assistant.
      - User's Current Question: "${message}"
      - Match the user's language (Roman Urdu or English).
      - Directly address the user's specific query. Do not give a generic stock answer.
      - Only recommend hostels from this live database list based on the user's exact needs:
      ${hostelContext}
    `;

    let aiReply = null;

    // STEP A: Try Google Gemini
    if (ai) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents: [
              ...history.slice(-8), 
              { role: "user", parts: [{ text: message }] }
            ],
            config: { systemInstruction, temperature: 0.8 }, // Temperature barha di hai taake har bar fresh jawab aaye
          }),
          7000
        );
        if (response?.text) {
          aiReply = response.text.trim();
        }
      } catch (geminiErr) {
        console.warn(`[Gateway] Gemini failed (${geminiErr.message}), switching to OpenAI...`);
      }
    }

    // STEP B: Try OpenAI GPT-4o-mini
    if (!aiReply && openai) {
      try {
        const completion = await withTimeout(
          openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: systemInstruction },
              ...history.slice(-8).map(h => ({
                role: h.role === "model" ? "assistant" : "user",
                content: h.parts?.[0]?.text || h.content || ""
              })),
              { role: "user", content: message }
            ],
            temperature: 0.8,
          }),
          7000
        );
        if (completion?.choices?.[0]?.message?.content) {
          aiReply = completion.choices[0].message.content.trim();
        }
      } catch (openAiErr) {
        console.warn(`[Gateway] OpenAI failed (${openAiErr.message}), switching to Local Engine...`);
      }
    }

    // STEP C: Local Engine Fallback
    if (!aiReply) {
      aiReply = smartDatabaseFallback(message, hostels);
    }

    return res.json({ reply: aiReply });

  } catch (error) {
    console.error("[RIHAVO AI Gateway Error]:", error);
    return res.status(500).json({ error: "Server par temporary masla hai." });
  }
});

module.exports = router;