import { EMPTY_FILTER_VALUE, EXCLUDE_REJECTED_FILTER_VALUE } from "../model/filters.js";

const CONSENT_KEY = "lia-analytics-consent";
const GTM_ID = "GTM-K2Z8CDDC";
const TRACKED_FEATURES = new Set([
  "import",
  "export",
  "application_add",
  "application_edit",
  "application_delete",
  "filter_reset",
  "theme_toggle",
]);
const APPLICATION_FIELDS = new Set([
  "date", "company", "city", "contactPerson", "title", "email", "phone", "method", "status",
  "responseReceived", "interview", "offered", "comment", "nextStep", "followUpDate", "notes",
]);
const SAVE_TYPES = new Set(["add", "edit"]);
const FILTER_FIELDS = new Set(["company", "status", "interview", "offered", "followUp"]);
const FILTER_MODES = new Map([
  ["", "all"],
  [EMPTY_FILTER_VALUE, "empty"],
  ["Ja", "yes"],
  ["Nej", "no"],
  ["overdue", "overdue"],
  ["upcoming", "upcoming"],
  ["Ej kontaktat", "not_contacted"],
  ["Ansökan skickad", "application_sent"],
  ["Kontakt etablerad", "contact_established"],
  ["Intervju bokad", "interview_booked"],
  ["Avslag", "rejected"],
  [EXCLUDE_REJECTED_FILTER_VALUE, "exclude_rejected"],
  ["LIA-plats klar", "placement_secured"],
]);

/** Reads the saved analytics choice; storage errors are reported instead of granting consent. */
function readConsent(onError) {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch (error) {
    onError(error, "read");
    return null;
  }
}

/**
 * Manages the user's analytics choice and queues privacy-limited events for Google Tag Manager.
 * GTM is not loaded until the user grants consent.
 */
export function createAnalyticsConsent(toggle, dialog, { onError = () => {} } = {}) {
  const heading = dialog.querySelector("#analytics-consent-title");
  const acceptButton = dialog.querySelector("[data-analytics-accept]");
  const rejectButton = dialog.querySelector("[data-analytics-reject]");
  let enabled = false;
  let tagManagerStarted = false;
  let gtag = null;

  /** Keeps the switch's accessibility state in sync with the current consent choice. */
  const syncToggle = () => {
    toggle.setAttribute("aria-checked", String(enabled));
  };

  /** Saves a granted or denied choice and returns whether browser storage accepted it. */
  const saveConsent = (value) => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
      return true;
    } catch (error) {
      onError(error, "write");
      return false;
    }
  };

  /** Sends an updated analytics-storage signal after GTM's consent API is available. */
  const updateConsent = (allowed) => {
    if (!gtag) return;
    // This is Google's consent mode signal; it is distinct from the user's saved choice.
    gtag("consent", "update", {
      analytics_storage: allowed ? "granted" : "denied",
    });
  };

  /** Creates the dataLayer queue and loads GTM once, after consent has been granted. */
  const loadTagManager = () => {
    if (tagManagerStarted) {
      updateConsent(true);
      return;
    }

    // GTM reads queued dataLayer entries after its script loads, so create the queue first.
    const dataLayer = (window.dataLayer = window.dataLayer || []);
    const originalPush = dataLayer.push.bind(dataLayer);
    // Wrap push to make queued event names visible during development without changing the queue.
    dataLayer.push = (...items) => {
      for (const item of items) {
        console.log("[GTM dataLayer]", item.event ?? "(no event)", { ...item });
      }
      return originalPush(...items);
    };
    // The gtag helper queues its arguments; GTM processes them after the script loads.
    gtag = function () {
      dataLayer.push(arguments);
    };
    gtag("consent", "default", {
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    updateConsent(true);
    dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

    // Load GTM only after consent; async avoids blocking page rendering while it downloads.
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    // If the external script fails, revoke consent for this session and report the failure.
    script.addEventListener("error", () => {
      tagManagerStarted = false;
      enabled = false;
      syncToggle();
      updateConsent(false);
      saveConsent("denied");
      onError(new Error("Google Tag Manager kunde inte laddas."), "load");
    });
    tagManagerStarted = true;
    document.head.append(script);
  };

  /** Applies a consent choice to the UI and to GTM if it has already been loaded. */
  const setEnabled = (value) => {
    enabled = value;
    syncToggle();
    if (enabled) loadTagManager();
    else updateConsent(false);
  };

  /** Opens the consent prompt and moves keyboard focus to its heading. */
  const openDialog = () => {
    if (dialog.open) return;
    dialog.showModal();
    heading.focus();
  };

  // Persist the affirmative choice before enabling analytics.
  acceptButton.addEventListener("click", () => {
    if (!saveConsent("granted")) {
      dialog.close();
      return;
    }
    setEnabled(true);
    dialog.close();
  });

  // A rejection is remembered, so the prompt does not reappear on every page load.
  rejectButton.addEventListener("click", () => {
    saveConsent("denied");
    setEnabled(false);
    dialog.close();
  });

  // Turning analytics off is immediate; turning it on requires an explicit dialog choice.
  toggle.addEventListener("click", () => {
    if (enabled) {
      saveConsent("denied");
      setEnabled(false);
    } else {
      openDialog();
    }
  });

  const consent = readConsent(onError);
  if (consent === "granted") setEnabled(true);
  else {
    setEnabled(false);
    if (consent === null) openDialog();
  }

  syncToggle();

  return {
    /** Queues an allowlisted feature event for GTM when analytics consent is active. */
    trackFeature(featureName) {
      if (!enabled || !TRACKED_FEATURES.has(featureName)) return;
      // GTM can use this event name as a trigger; the allowlist prevents arbitrary event names.
      window.dataLayer.push({ event: "feature_used", feature_name: featureName });
    },
    /** Sends one event per field name (never the value) so field usage can be compared. */
    trackFields(fieldNames, saveType) {
      if (!enabled || !SAVE_TYPES.has(saveType)) return;
      for (const fieldName of fieldNames) {
        if (!APPLICATION_FIELDS.has(fieldName)) continue;
        // Only the field identifier is sent, not the value entered by the user.
        window.dataLayer.push({
          event: "application_field_used",
          field_name: fieldName,
          save_type: saveType,
        });
      }
    },
    /** Queues filter metadata while omitting the contents of free-text searches. */
    trackFilter(field, mode, selected) {
      if (!enabled || !FILTER_FIELDS.has(field)) return;

      if (mode === undefined && field !== "company") return;
      const filterMode = mode === undefined ? "text" : FILTER_MODES.get(mode);
      if (!filterMode) return;

      // Avoid sending free-text searches; the event describes filter type and selection only.
      window.dataLayer.push({
        event: "filter_used",
        filter_field: field,
        filter_mode: filterMode,
        filter_selection: field === "status" && typeof selected === "boolean"
          ? (selected ? "selected" : "deselected")
          : null,
      });
    },
  };
}
