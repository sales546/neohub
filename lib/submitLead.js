import { buildWhatsAppUrl } from "./siteData";
import { validateLeadForm } from "./formValidation";

function openPendingWhatsAppTab() {
  if (typeof window === "undefined") return null;
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  return tab;
}

export async function submitLead({ type, payload, formStartedAt, sourcePath, openWhatsApp = false }) {
  // Defense in depth — never send invalid payloads even if a caller skipped UI checks
  const validation = validateLeadForm(payload, { type, formStartedAt });
  if (validation.spamSilent) {
    return {
      ok: true,
      message: "Thank you! Our team will contact you within 24 hours.",
    };
  }
  if (!validation.ok) {
    const firstFieldError = Object.values(validation.errors || {})[0];
    throw new Error(validation.formError || firstFieldError || "Invalid form data.");
  }

  // Reserve the tab synchronously inside the click gesture, but only navigate it after the save succeeds.
  const waTab = openWhatsApp ? openPendingWhatsAppTab() : null;

  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        payload: validation.cleaned,
        formStartedAt: formStartedAt || null,
        sourcePath: sourcePath || (typeof window !== "undefined" ? window.location.pathname : null),
        submittedAt: new Date().toISOString(),
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Unable to submit your request. Please try WhatsApp.");
    }

    const whatsAppUrl = openWhatsApp
      ? buildWhatsAppUrl(formatLeadWhatsApp(validation.cleaned, type))
      : null;

    if (waTab && !waTab.closed && whatsAppUrl) {
      waTab.location.replace(whatsAppUrl);
    }

    return { ...data, whatsAppUrl };
  } catch (err) {
    if (waTab && !waTab.closed) {
      waTab.close();
    }
    throw err;
  }
}

export function openWhatsAppForLead(message) {
  window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
}

export function formatLeadWhatsApp(formData, type) {
  return [
    type === "tour" ? "Hi NeoHub, I would like to book a workspace tour." : "Hi NeoHub, I have an enquiry.",
    `Name: ${formData.name}`,
    formData.company ? `Company: ${formData.company}` : null,
    `Phone: ${formData.phone}`,
    formData.email ? `Email: ${formData.email}` : null,
    formData.date ? `Preferred date: ${formData.date}` : null,
    formData.amenity ? `Interested in: ${formData.amenity}` : null,
    formData.subject ? `Message: ${formData.subject}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
