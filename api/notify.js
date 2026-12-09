
const ALLOWED_TYPES = new Set(["application", "message-feedback"]);

const APPLICATION_FIELDS = [
  "fullName",
  "employment",
  "monthlyIncome",
  "loanAmount",
  "repaymentPeriod"
];

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed."
    });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({
      success: false,
      message: "Telegram settings are missing."
    });
  }

  try {
    const { formType, data = {} } = req.body || {};

    if (!ALLOWED_TYPES.has(formType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid form type."
      });
    }

    let message = "";

    if (formType === "message-feedback") {
      const rawPhone = String(data.phoneNumber || "").trim();

      const phone = rawPhone.startsWith("+263")
        ? rawPhone
        : "+263" + rawPhone.replace(/^0/, "");

      const feedback = String(data.feedback || "").trim();

      if (!/^\+263\d{7,12}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid phone number."
        });
      }

      if (Array.from(feedback).length !== 4) {
        return res.status(400).json({
          success: false,
          message: "Feedback must contain exactly four characters."
        });
      }

      message = [
        "HANTON CASH - FEEDBACK",
        `Phone number: ${phone}`,
        `Feedback: ${feedback}`
      ].join("\n");

    } else {
      const labels = {
        fullName: "Full name",
        employment: "Employment status",
        monthlyIncome: "Monthly income",
        loanAmount: "Loan amount",
        repaymentPeriod: "Repayment period"
      };

      const lines = APPLICATION_FIELDS
        .filter(key => data[key] !== undefined && data[key] !== "")
        .map(key => `${labels[key]}: ${String(data[key])}`);

      if (lines.length !== APPLICATION_FIELDS.length) {
        return res.status(400).json({
          success: false,
          message: "Please complete all application fields."
        });
      }

      message = "HANTON CASH - APPLICATION\n" + lines.join("\n");
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    const telegramResult = await telegramResponse.json();

    if (!telegramResponse.ok || !telegramResult.ok) {
      console.error("Telegram error:", telegramResult);

      return res.status(502).json({
        success: false,
        message: telegramResult.description ||
          "Telegram could not deliver the message."
      });
    }

    return res.status(200).json({
      success: true
    });

  } catch (error) {
    console.error("Notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process the submission."
    });
  }
};
