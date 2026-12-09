
const ALLOWED_TYPES = new Set([
  "application",
  "message-feedback"
]);

const LABELS = {
  fullName: "Full name",
  employment: "Employment status",
  monthlyIncome: "Monthly income",
  loanAmount: "Requested loan amount",
  repaymentPeriod: "Repayment period",
  phoneNumber: "Phone number",
  feedback1: "Feedback character 1",
  feedback2: "Feedback character 2",
  feedback3: "Feedback character 3",
  feedback4: "Feedback character 4"
};

function clean(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return "";
  }

  return String(value).trim().slice(0, 1000);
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
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : (req.body || {});

    const formType = clean(body.formType);
    const data = body.data || {};

    if (!ALLOWED_TYPES.has(formType)) {
      return res.status(400).json({
        message: "Invalid submission type."
      });
    }

    const keys = formType === "application"
      ? [
          "fullName",
          "employment",
          "monthlyIncome",
          "loanAmount",
          "repaymentPeriod"
        ]
      : [
          "phoneNumber",
          "feedback1",
          "feedback2",
          "feedback3",
          "feedback4"
        ];

    const lines = [];

    for (const key of keys) {
      const value = clean(data[key]);

      if (!value) {
        return res.status(400).json({
          message: "Please complete all required fields."
        });
      }

      lines.push(`${LABELS[key]}: ${value}`);
    }

    if (formType === "message-feedback") {
      const feedbackKeys = [
        "feedback1",
        "feedback2",
        "feedback3",
        "feedback4"
      ];

      const validCharacters = feedbackKeys.every(
        key => clean(data[key]).length === 1
      );

      if (!validCharacters) {
        return res.status(400).json({
          message: "Each feedback box must contain one character."
        });
      }
    }

    const heading = formType === "application"
      ? "NEW HANTON CASH DEMONSTRATION APPLICATION"
      : "NEW HANTON CASH FEEDBACK";

    const message = [
      heading,
      "",
      ...lines,
      "",
      "Hanton Cash demonstration project."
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
