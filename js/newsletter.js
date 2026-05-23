(function () {
  const form = document.getElementById("newsletter-form");
  if (!form) return;

  const formWrap = document.getElementById("newsletter-form-wrap");
  const successPanel = document.getElementById("newsletter-success");
  const successTitle = document.getElementById("newsletter-success-title");
  const successDesc = document.getElementById("newsletter-success-desc");
  const input = document.getElementById("newsletter-email");
  const errorEl = document.getElementById("newsletter-error");
  const feedbackEl = document.getElementById("newsletter-feedback");
  const toastEl = document.getElementById("newsletter-toast");
  const modalEl = document.getElementById("newsletter-modal");
  const submitBtn = document.getElementById("newsletter-submit");

  const config = window.AKKA_CONFIG || {};
  const OWNER_EMAIL = config.newsletterTo || "info@akkagroup.com";
  const WEB3_KEY = (config.web3formsKey || "").trim();

  if (modalEl && modalEl.parentElement !== document.body) {
    document.body.appendChild(modalEl);
  }
  if (toastEl && toastEl.parentElement !== document.body) {
    document.body.appendChild(toastEl);
  }

  const messages = {
    tr: {
      empty: "Lütfen e-posta adresinizi yazın.",
      invalid: "Lütfen geçerli bir e-posta adresi girin.",
      sending: "Gönderiliyor…",
      submit: "Kayıt Ol",
      sentBtn: "✓ Gönderildi",
      successTitle: "Gönderildi!",
      successText:
        "E-posta adresiniz kaydedildi. Bülten kaydınız tarafımıza iletildi — teşekkür ederiz.",
      errorTitle: "Gönderilemedi",
      errorText:
        "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin veya info@akkagroup.com adresine yazın.",
      serverText:
        "Form yalnızca web sunucusu üzerinden çalışır. Sayfayı Live Server veya canlı siteden açıp tekrar deneyin.",
      close: "Tamam",
    },
    en: {
      empty: "Please enter your email address.",
      invalid: "Please enter a valid email address.",
      sending: "Sending…",
      submit: "Subscribe",
      sentBtn: "✓ Sent",
      successTitle: "Sent!",
      successText: "Your email has been saved. Thank you for subscribing!",
      errorTitle: "Could not send",
      errorText: "Connection failed. Please try again or email info@akkagroup.com.",
      serverText: "This form only works when the site is opened via a web server (not as a local file).",
      close: "OK",
    },
  };

  function getLang() {
    return localStorage.getItem("akka_lang") === "en" ? "en" : "tr";
  }

  function msg(key) {
    return messages[getLang()][key];
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value || "").trim());
  }

  function iconSvg(type) {
    if (type === "success") {
      return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`;
    }
    return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>`;
  }

  function showSuccessPanel() {
    if (successTitle) successTitle.textContent = msg("successTitle");
    if (successDesc) successDesc.textContent = msg("successText");
    if (formWrap) formWrap.hidden = true;
    if (successPanel) {
      successPanel.hidden = false;
      successPanel.classList.add("is-visible");
      successPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function hideSuccessPanel() {
    if (successPanel) {
      successPanel.hidden = true;
      successPanel.classList.remove("is-visible");
    }
    if (formWrap) formWrap.hidden = false;
  }

  function openFeedback(type, customText) {
    if (!feedbackEl) return;
    const ok = type === "success";
    const title = ok ? msg("successTitle") : msg("errorTitle");
    const text = customText || (ok ? msg("successText") : msg("errorText"));

    feedbackEl.className = `home-newsletter__feedback home-newsletter__feedback--${type} is-visible`;
    feedbackEl.innerHTML = `
      <span class="home-newsletter__feedback-icon">${iconSvg(type)}</span>
      <div class="home-newsletter__feedback-text">
        <strong>${title}</strong>
        <span>${text}</span>
      </div>
    `;
    feedbackEl.removeAttribute("hidden");
    feedbackEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function openToast(type, customText) {
    if (!toastEl) return;
    const ok = type === "success";
    const title = ok ? msg("successTitle") : msg("errorTitle");
    const text = customText || (ok ? msg("successText") : msg("errorText"));

    toastEl.className = `newsletter-toast newsletter-toast--${type} is-visible`;
    toastEl.innerHTML = `
      <div class="newsletter-toast__inner">
        <span class="newsletter-toast__icon">${iconSvg(type)}</span>
        <div class="newsletter-toast__body">
          <p class="newsletter-toast__title">${title}</p>
          <p class="newsletter-toast__text">${text}</p>
        </div>
        <button type="button" class="newsletter-toast__close" data-close-toast aria-label="${msg("close")}">×</button>
      </div>
    `;
    toastEl.removeAttribute("hidden");
    toastEl.querySelector("[data-close-toast]")?.addEventListener("click", closeToast);
    clearTimeout(openToast._t);
    openToast._t = setTimeout(closeToast, 10000);
  }

  function openModal(type, customText) {
    if (!modalEl) return;
    const ok = type === "success";
    const title = ok ? msg("successTitle") : msg("errorTitle");
    const text = customText || (ok ? msg("successText") : msg("errorText"));

    modalEl.className = `newsletter-modal newsletter-modal--${type} is-visible`;
    modalEl.innerHTML = `
      <div class="newsletter-modal__backdrop" data-close-modal></div>
      <div class="newsletter-modal__panel" role="dialog" aria-modal="true" aria-labelledby="newsletter-modal-title">
        <span class="newsletter-modal__icon">${iconSvg(type)}</span>
        <h3 id="newsletter-modal-title" class="newsletter-modal__title">${title}</h3>
        <p class="newsletter-modal__text">${text}</p>
        <button type="button" class="btn btn--primary newsletter-modal__btn" data-close-modal>${msg("close")}</button>
      </div>
    `;
    modalEl.removeAttribute("hidden");
    document.body.classList.add("newsletter-modal-open");
    modalEl.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", closeModal);
    });
  }

  function closeToast() {
    if (!toastEl) return;
    toastEl.classList.remove("is-visible");
    toastEl.setAttribute("hidden", "");
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove("is-visible");
    modalEl.setAttribute("hidden", "");
    modalEl.innerHTML = "";
    document.body.classList.remove("newsletter-modal-open");
  }

  function showResult(type, customText) {
    if (type === "success") {
      showSuccessPanel();
    } else {
      hideSuccessPanel();
    }
    openFeedback(type, customText);
    openToast(type, customText);
    openModal(type, customText);
  }

  function setButtonState(state) {
    if (!submitBtn) return;
    submitBtn.classList.remove("home-newsletter__submit--loading", "home-newsletter__submit--done");

    if (state === "loading") {
      submitBtn.disabled = true;
      submitBtn.textContent = msg("sending");
      submitBtn.classList.add("home-newsletter__submit--loading");
      return;
    }

    if (state === "success") {
      submitBtn.disabled = false;
      submitBtn.textContent = msg("sentBtn");
      submitBtn.classList.add("home-newsletter__submit--done");
      setTimeout(() => {
        submitBtn.textContent = msg("submit");
        submitBtn.classList.remove("home-newsletter__submit--done");
      }, 4000);
      return;
    }

    submitBtn.disabled = false;
    submitBtn.textContent = msg("submit");
  }

  function showError(text) {
    closeModal();
    closeToast();
    hideSuccessPanel();
    if (feedbackEl) {
      feedbackEl.className = "home-newsletter__feedback";
      feedbackEl.setAttribute("hidden", "");
    }
    if (!errorEl) return;
    errorEl.textContent = text;
    errorEl.hidden = false;
    input?.classList.add("home-newsletter__input--invalid");
    input?.setAttribute("aria-invalid", "true");
  }

  function clearError() {
    if (!errorEl) return;
    errorEl.hidden = true;
    errorEl.textContent = "";
    input?.classList.remove("home-newsletter__input--invalid");
    input?.removeAttribute("aria-invalid");
  }

  function isFormSubmitOk(data) {
    if (!data || typeof data !== "object") return false;
    const s = data.success;
    if (s === true || s === "true") return true;
    if (s === false || s === "false") return false;
    const message = String(data.message || "");
    if (/thank you|thanks|success/i.test(message)) return true;
    if (/web server|html files|will not work/i.test(message)) return false;
    return false;
  }

  async function sendViaWeb3Forms(email) {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3_KEY,
        subject: "AKKA Group — Bülten kaydı",
        email: email,
        from_name: "AKKA Web Bülten",
        message: `Yeni bülten kaydı: ${email}`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && data.success === true;
  }

  async function sendViaFormSubmit(email) {
    const payload = {
      email,
      _replyto: email,
      _subject: "AKKA Group — Bülten kaydı",
      message: `Yeni bülten kayıt talebi:\n\nE-posta: ${email}\nTarih: ${new Date().toLocaleString("tr-TR")}`,
      _captcha: "false",
    };

    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(OWNER_EMAIL)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = { message: raw };
    }

    if (!res.ok) {
      const err = new Error("send failed");
      err.apiMessage = data.message;
      throw err;
    }

    if (!isFormSubmitOk(data)) {
      const err = new Error("send failed");
      err.apiMessage = data.message;
      throw err;
    }

    return true;
  }

  async function sendNewsletter(email) {
    if (WEB3_KEY) {
      const ok = await sendViaWeb3Forms(email);
      if (ok) return true;
    }
    return sendViaFormSubmit(email);
  }

  input?.addEventListener("input", () => {
    if (input.value.trim()) clearError();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();
    closeModal();
    closeToast();
    hideSuccessPanel();

    const email = input?.value.trim() || "";

    if (!email) {
      showError(msg("empty"));
      input?.focus();
      return;
    }

    if (!isValidEmail(email)) {
      showError(msg("invalid"));
      input?.focus();
      return;
    }

    setButtonState("loading");

    try {
      await sendNewsletter(email);
      setButtonState("success");
      showResult("success");
      form.reset();
    } catch (err) {
      console.error("Newsletter gönderim hatası:", err);
      setButtonState("idle");

      const apiMsg = String(err.apiMessage || "");
      let errorText = msg("errorText");
      if (/web server|html files|will not work/i.test(apiMsg)) {
        errorText = msg("serverText");
      }

      showResult("error", errorText);
    }
  });
})();
