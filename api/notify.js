
// Vercel serverless function.
// Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID
// under Vercel Project Settings > Environment Variables.

const ALLOWED_TYPES = new Set(["application", "message-feedback"]);

const LABELS = {
  fullName: "Full name",
  employment: "Employment status",
  monthlyIncome: "Monthly income",
  loanAmount: "Requested loan amount",
  repaymentPeriod: "Repayment period (months)",
  phoneNumber: "Phone number",
  message: "Message",
  feedback: "Feedback"
};

const MAX_FIELD_LENGTH = 1000;

function clean(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return "";
  }

  return String(value).trim().slice(0, MAX_FIELD_LENGTH);
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      message: "Method not allowed."
    });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({
      message: "Notification service is not configured."
    });
  }

  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : (req.body || {});

    const formType = clean(body.formType);

    const data =
      body.data && typeof body.data === "object"
        ? body.data
        : {};

    if (!ALLOWED_TYPES.has(formType)) {
      return res.status(400).json({
        message: "Invalid submission type."
      });
    }

    const keys =
      formType === "application"
        ? [
            "fullName",
            "employment",
            "monthlyIncome",
            "loanAmount",
            "repaymentPeriod"
          ]
        : [
            "phoneNumber",
            "fullName",
            "message",
            "feedback"
          ];

    const lines = keys
      .map((key) => {
        const value = clean(data[key]);

        return value
          ? `${LABELS[key]}: ${value}`
          : "";
      })
      .filter(Boolean);

    if (lines.length < 2) {
      return res.status(400).json({
        message: "Please complete the required fields."
      });
    }

    const heading =
      formType === "application"
        ? "NEW HANTON CASH DEMONSTRATION APPLICATION"
        : "NEW HANTON CASH MESSAGE & FEEDBACK";

    const message = [
      heading,
      "",
      ...lines,
      "",
      "Note: Submitted through the Hanton Cash demonstration website."
    ].join("\n");

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          disable_web_page_preview: true
        })
      }
    );

    const telegramResult = await telegramResponse.json();

    if (!telegramResponse.ok || !telegramResult.ok) {
      return res.status(502).json({
        message: "Telegram could not deliver the notification."
      });
    }

    return res.status(200).json({
      success: true
    });

  } catch (error) {
    return res.status(400).json({
      message: "Invalid submission."
    });
  }
};
