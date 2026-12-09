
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
    const monthlyRate = 0.08 / 12;

    const payment = monthlyRate === 0
      ? principal / months
      : principal * monthlyRate /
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

  // Telegram form submission
  document.querySelectorAll("form[data-telegram-form]").forEach((form) => {

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector(".form-status");
      const originalText = button
        ? button.textContent
        : "Submit";

      const formType = form.dataset.telegramForm;
      const nextPage = form.dataset.nextPage;

      const data = Object.fromEntries(
        new FormData(form).entries()
      );

      delete data.consent;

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

        form.reset();

        if (status) {
          status.textContent =
            "Thank you. Your submission has been sent.";
        }

      } catch (error) {
        if (status) {
          status.textContent =
            error.message || "Unable to send. Please try again.";
        }

      } finally {
        if (button) {
          button.disabled = false;
          button.textContent = originalText;
        }
      }
    });

  });

});
