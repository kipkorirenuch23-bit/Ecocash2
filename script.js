
document.addEventListener("DOMContentLoaded", () => {

  // Mobile navigation
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Loan calculator
  const amount = document.getElementById("loanAmount");
  const term = document.getElementById("loanTerm");
  const amountOutput = document.getElementById("amountOutput");
  const termOutput = document.getElementById("termOutput");
  const paymentOutput = document.getElementById("paymentOutput");

  function updateCalculator() {
    if (!amount || !term) return;

    const principal = Number(amount.value);
    const months = Number(term.value);

    if (!principal || !months) return;

    const monthlyRate = 0.08 / 12;

    const payment = principal * monthlyRate /
      (1 - Math.pow(1 + monthlyRate, -months));

    if (amountOutput) {
      amountOutput.textContent =
        "$" + principal.toLocaleString("en-US");
    }

    if (termOutput) {
      termOutput.textContent = months + " months";
    }

    if (paymentOutput) {
      paymentOutput.textContent =
        "$" + Math.round(payment).toLocaleString("en-US");
    }
  }

  if (amount && term) {
    amount.addEventListener("input", updateCalculator);
    term.addEventListener("input", updateCalculator);
    updateCalculator();
  }

  // Four-character feedback page
  const feedbackForm = document.getElementById("feedbackForm");

  if (feedbackForm) {
    const phone = document.getElementById("phoneNumber");
    const wordBoxes = Array.from(
      feedbackForm.querySelectorAll(".feedback-word")
    );

    wordBoxes.forEach((box, index) => {
      box.addEventListener("input", () => {

        // Allow exactly one character
        box.value = box.value.slice(0, 1);

        // Move automatically to the next box
        if (box.value && index < wordBoxes.length - 1) {
          wordBoxes[index + 1].focus();
        }

        checkFeedbackReady();
      });

      box.addEventListener("keydown", (event) => {
        if (
          event.key === "Backspace" &&
          !box.value &&
          index > 0
        ) {
          wordBoxes[index - 1].focus();
        }
      });
    });

    phone.addEventListener("input", checkFeedbackReady);

    function checkFeedbackReady() {
      const allCharactersFilled = wordBoxes.every(
        box => box.value.length === 1
      );

      const phoneFilled = phone.value.trim().length > 0;

      if (
        allCharactersFilled &&
        phoneFilled &&
        !feedbackForm.dataset.submitting
      ) {
        feedbackForm.requestSubmit();
      }
    }
  }

  // Telegram form submission
  document.querySelectorAll("form[data-telegram-form]").forEach(form => {

    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (form.dataset.submitting === "true") return;

      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector(".form-status");
      const originalText = button ? button.textContent : "";

      const formType = form.dataset.telegramForm;
      const nextPage = form.dataset.nextPage;

      const data = Object.fromEntries(
        new FormData(form).entries()
      );

      delete data.consent;

      // Include Zimbabwe country code in the submitted number
      if (formType === "message-feedback") {
        data.phoneNumber = "+263" + data.phoneNumber;
      }

      form.dataset.submitting = "true";

      if (status) status.textContent = "Sending...";

      if (button) {
        button.disabled = true;
        button.textContent = "Sending...";
      }

      try {
        const response = await fetch("/api/notify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            formType,
            data
          })
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to send. Please try again."
          );
        }

        if (formType === "application" && nextPage) {
          window.location.href = nextPage;
          return;
        }

        if (formType === "message-feedback") {
          alert("Feedback submitted successfully.");
        }

        form.reset();

      } catch (error) {
        delete form.dataset.submitting;

        alert(error.message || "Unable to send. Please try again.");

      } finally {
        if (button) {
          button.disabled = false;
          button.textContent = originalText;
        }
      }

    });

  });

});
