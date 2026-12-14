(function () {
  "use strict";

  var ACCESS_KEY = "fabf8929-2e88-4b59-bd44-843f6415190b";
  var ENDPOINT = "https://api.web3forms.com/submit";
  var SERVICE_BY_SLUG = {
    "google-ads": "Google Ads",
    "meta-ads": "Meta Ads",
    seo: "SEO",
    "automacao-avaliacoes": "Automação de Avaliações no Google",
    "automacao-avaliacoes-google": "Automação de Avaliações no Google",
    "estrutura-digital": "Estrutura Digital Empresarial",
    "estrutura-digital-empresarial": "Estrutura Digital Empresarial",
    "desenvolvimento-sites": "Desenvolvimento de Sites",
    "desenvolvimento-de-sites": "Desenvolvimento de Sites"
  };

  function sourceInfo() {
    var path = window.location.pathname || "/";
    var filename = decodeURIComponent(path.split("/").pop() || "index.html").toLowerCase();
    if (filename === "index.html") return { category: "Home", service: "Atendimento Comercial", path: path };
    if (filename === "contato.html") return { category: "Contato", service: "Contato Geral", path: path };
    var category = filename.indexOf("servicos-") === 0 ? "Serviços" : "Pacotes";
    var slug = filename.replace(/^(servicos|pacotes)-/, "").replace(/\.html$/, "");
    return { category: category, service: SERVICE_BY_SLUG[slug] || "Atendimento Comercial", path: path };
  }

  function setStatus(form, message, error) {
    if (form.id === "sd-lead-form") return;
    var status = form.querySelector("[data-roque-status]") || form.querySelector("#contact-form-status");
    if (!status) {
      status = document.createElement("p");
      status.setAttribute("data-roque-status", "");
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.style.marginTop = "12px";
      status.style.fontSize = "14px";
      status.style.lineHeight = "1.4";
      var target = form.querySelector("#sd-custom-form") || form;
      target.appendChild(status);
    }
    status.textContent = message;
    if (status.id === "contact-form-status") {
      status.classList.toggle("is-visible", Boolean(message));
      status.classList.toggle("is-error", Boolean(error));
    } else {
      status.style.color = error ? "#c33434" : "#167e48";
      status.style.display = message ? "block" : "none";
    }
  }

  function buttonFor(form) {
    return form.querySelector('input[type="submit"], button[type="submit"], input[type="button"].submit-button');
  }

  function dispatchFormError(form, message) {
    form.dispatchEvent(new CustomEvent("roque:error", { detail: { message: message } }));
  }

  function captchaOk(form) {
    var widget = form.querySelector(".h-captcha");
    if (!widget) return true;
    var field = form.querySelector('[name="h-captcha-response"]');
    return Boolean(field && field.value);
  }

  function resetCaptcha() {
    if (window.hcaptcha && typeof window.hcaptcha.reset === "function") {
      try { window.hcaptcha.reset(); } catch (_) { /* no-op */ }
    }
  }

  // Diagnóstico temporário: nunca registra payload, chave, token ou dados do visitante.
  function safeDiagnosticMessage(value, form) {
    var message = String(value || "");
    if (form) {
      new FormData(form).forEach(function (fieldValue) {
        if (typeof fieldValue === "string" && fieldValue.trim().length >= 3) {
          message = message.split(fieldValue.trim()).join("[dado oculto]");
        }
      });
    }
    return message
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email oculto]")
      .replace(/\b(?:\+?\d[\d\s().-]{8,}\d)\b/g, "[telefone oculto]")
      .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "[identificador oculto]")
      .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[token oculto]")
      .slice(0, 240);
  }

  var WEBSITE_FIELDS = 'input[name="site"], input[name="Website"]';
  var WEBSITE_MESSAGE = "Informe um site válido, como empresa.com.br ou https://empresa.com.br.";

  // Aceita o domínio com ou sem https://. Retorna "" se vazio e null se for inválido ou inseguro.
  function normalizeWebsite(raw) {
    var value = String(raw || "").trim();
    if (!value) return "";
    if (/[\s\\]/.test(value)) return null;
    // "nome:" seguido de algo que não é número de porta indica um protocolo.
    var hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value);
    if (hasScheme && !/^https:\/\//i.test(value)) return null;
    var full = hasScheme ? "https://" + value.slice(8) : "https://" + value;
    if (/^https:\/\/\//.test(full)) return null;
    try {
      var url = new URL(full);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i.test(url.hostname)) return null;
    } catch (_) {
      return null;
    }
    return full;
  }

  function applyWebsite(field) {
    var normalized = normalizeWebsite(field.value);
    if (normalized === null) {
      field.setCustomValidity(WEBSITE_MESSAGE);
      return;
    }
    field.value = normalized;
    field.setCustomValidity("");
  }

  function valid(form) {
    form.querySelectorAll(WEBSITE_FIELDS).forEach(applyWebsite);
    if (form.id === "contact-form") {
      var name = form.querySelector('[name="nome"]');
      var phone = form.querySelector('[name="telefone"]');
      if (name) name.setCustomValidity(name.value.trim().split(/\s+/).filter(Boolean).length >= 2 ? "" : "Informe seu nome e sobrenome.");
      if (phone) phone.setCustomValidity(/^\d{10,11}$/.test(phone.value.replace(/\D/g, "")) ? "" : "Informe um telefone brasileiro com DDD.");
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      var invalidMessage = "Revise os campos destacados antes de continuar.";
      setStatus(form, invalidMessage, true);
      dispatchFormError(form, invalidMessage);
      return false;
    }
    if (!captchaOk(form)) {
      var captchaMessage = "Por favor, complete a verificação de segurança (captcha) antes de enviar.";
      setStatus(form, captchaMessage, true);
      dispatchFormError(form, captchaMessage);
      return false;
    }
    return true;
  }

  function payloadFor(form) {
    var info = sourceInfo();
    var data = {};
    new FormData(form).forEach(function (value, key) {
      if (typeof value === "string" && value.trim() && key !== "access_key" && key !== "subject" && key !== "from_name" && key !== "g-recaptcha-response") {
        data[key] = value.trim();
      }
    });
    var email = data.email || data.Email || "";
    var interest = data["Main-Interests"] || info.service;
    data.access_key = ACCESS_KEY;
    data.email = email;
    data.replyto = email;
    data.from_name = "Roque Ads - Central de Leads";
    data.subject = "Roque Ads | Novo Lead | " + (info.category === "Contato" ? "Contato Geral" : info.category === "Home" ? "Home" : info.service + " | " + info.category);
    data.botcheck = Boolean(form.querySelector('[name="botcheck"]') && form.querySelector('[name="botcheck"]').value);
    data.servico_interesse = interest;
    data.categoria_pagina = info.category;
    data.pagina_origem = document.title;
    data.caminho_pagina = info.path;
    data.data_horario_envio = new Date().toISOString();
    return data;
  }

  async function send(form) {
    var honeypot = form.querySelector('[name="botcheck"]');
    if (honeypot && honeypot.value) return;
    if (form.dataset.roqueSending === "true" || form.dataset.roqueCompleted === "true" || !valid(form)) return;
    var button = buttonFor(form);
    if (!button) return;
    var original = button.tagName === "INPUT" ? button.value : button.textContent;
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 15000);
    form.dataset.roqueSending = "true";
    form.setAttribute("aria-busy", "true");
    button.disabled = true;
    if (button.tagName === "INPUT") button.value = "Enviando...";
    else button.textContent = "Enviando...";
    setStatus(form, "", false);
    try {
      var response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payloadFor(form)),
        signal: controller.signal
      });
      var result;
      try { result = await response.json(); } catch (_) {
        console.error("[Roque Ads/Web3Forms] Resposta não JSON", { status: response.status });
        throw new Error("invalid-response");
      }
      if (!response.ok || !result || result.success !== true) {
        console.error("[Roque Ads/Web3Forms] Falha da API", {
          status: response.status,
          success: result && result.success === true,
          message: safeDiagnosticMessage(result && (result.message || (result.body && result.body.message)), form)
        });
        throw new Error(response.status === 429 ? "rate-limit" : "send-failed");
      }
      setStatus(form, "Mensagem enviada com sucesso. Em breve entraremos em contato.", false);
      form.dispatchEvent(new CustomEvent("roque:success"));
      form.reset();
    } catch (error) {
      if (error.message !== "send-failed" && error.message !== "rate-limit" && error.message !== "invalid-response") {
        console.error("[Roque Ads/Web3Forms] Erro de rede ou processamento", {
          name: safeDiagnosticMessage(error.name, form),
          message: safeDiagnosticMessage(error.message, form)
        });
      }
      var message = error.name === "AbortError" ? "O envio demorou mais que o esperado. Tente novamente." :
        error.message === "rate-limit" ? "Limite temporário de envios. Tente novamente mais tarde." :
        "Não foi possível enviar sua mensagem. Tente novamente.";
      setStatus(form, message, true);
      dispatchFormError(form, message);
    } finally {
      clearTimeout(timeout);
      form.dataset.roqueSending = "false";
      form.setAttribute("aria-busy", "false");
      button.disabled = false;
      if (button.tagName === "INPUT") button.value = original;
      else button.textContent = original;
      resetCaptcha();
    }
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.matches || !form.matches("form[data-roque-form]")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    send(form);
  }, true);

  document.addEventListener("click", function (event) {
    var button = event.target.closest && event.target.closest('form[data-roque-form] input[type="button"].submit-button');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    send(button.form);
  }, true);

  // Ajusta o endereço assim que o usuário sai do campo.
  document.addEventListener("change", function (event) {
    var field = event.target;
    if (field && field.matches && field.matches(WEBSITE_FIELDS) && field.closest("form[data-roque-form]")) applyWebsite(field);
  });

  document.addEventListener("input", function (event) {
    var field = event.target;
    if (field && field.matches && field.matches(WEBSITE_FIELDS)) field.setCustomValidity("");
  });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("form[data-roque-form]").forEach(function (form) {
      if (form.querySelector('[name="botcheck"]')) return;
      var honeypot = document.createElement("input");
      honeypot.type = "text";
      honeypot.name = "botcheck";
      honeypot.tabIndex = -1;
      honeypot.autocomplete = "off";
      honeypot.setAttribute("aria-hidden", "true");
      honeypot.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none";
      form.appendChild(honeypot);
    });
  });
})();
