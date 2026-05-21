const OpenAI = require("openai");

let client;

function fail(message, status = 500) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw fail("AI drafting is not configured. Add OPENAI_API_KEY in the backend environment.", 503);
  }

  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return client;
}

function resetOpenAIClientForTests() {
  client = null;
}

function modelName() {
  return process.env.OPENAI_MODEL || "gpt-5";
}

function fallbackModelName() {
  return "local-fallback";
}

function shouldUseLocalFallback(error) {
  return error?.status === 429 || error?.status === 503 || error?.code === "insufficient_quota";
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function ensureSentence(value) {
  const text = cleanText(value);
  if (!text) return "";
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function formatInr(value) {
  return `INR ${Number(value || 0).toLocaleString("en-IN")}`;
}

function billingLabel(month, year) {
  return `${String(month).padStart(2, "0")}/${year}`;
}

function titleFromPrompt(prompt, fallback = "Society Notice") {
  const words = cleanText(prompt)
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);

  if (!words.length) return fallback;
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function normalizeTone(tone) {
  const allowed = new Set(["professional", "friendly", "urgent", "firm", "supportive"]);
  return allowed.has(tone) ? tone : "professional";
}

function normalizeLanguage(language) {
  const allowed = new Set(["english", "hindi", "hinglish"]);
  return allowed.has(language) ? language : "english";
}

function audienceSummary(audienceType, selectedCount) {
  if (audienceType === "selected") {
    return `Selected residents (${selectedCount || 0})`;
  }
  return "All residents";
}

function fallbackNotificationDraft({
  prompt,
  audienceType = "all",
  selectedCount = 0
}) {
  const message = ensureSentence(prompt);
  return {
    title: titleFromPrompt(prompt),
    message:
      audienceType === "selected" && selectedCount > 0
        ? `${message} This notice is intended for the selected residents only.`
        : message,
    model: fallbackModelName()
  };
}

function fallbackTranslation({
  title,
  message
}) {
  return {
    title: cleanText(title),
    message: ensureSentence(message),
    model: fallbackModelName()
  };
}

function fallbackPaymentReminder({
  residentName,
  flatNumber,
  amount,
  month,
  year,
  pendingCycles
}) {
  const resident = cleanText(residentName) || "Resident";
  const cycleText = Number(pendingCycles || 0) > 1
    ? ` You currently have ${Number(pendingCycles)} pending billing cycles on the account.`
    : "";

  return {
    title: "Maintenance Payment Reminder",
    message:
      `${resident}, this is a reminder that ${formatInr(amount)} for Flat ${flatNumber} for ${billingLabel(month, year)} is pending.` +
      ` Please complete the payment at the earliest to keep your account current.${cycleText}`,
    model: fallbackModelName()
  };
}

function fallbackRequestClassification({
  subject,
  description
}) {
  const combined = cleanText(`${subject} ${description}`).toLowerCase();
  const hasAny = (words) => words.some((word) => combined.includes(word));

  let requestType = "GENERAL";
  if (hasAny(["payment", "bill", "due", "charged", "charge", "receipt", "refund", "invoice"])) {
    requestType = "PAYMENT_DISPUTE";
  } else if (hasAny(["profile", "name change", "phone", "email", "update account", "account details"])) {
    requestType = "PROFILE_REQUEST";
  } else if (hasAny(["leak", "water", "electric", "lift", "parking", "gate", "sewage", "repair", "broken", "issue", "complaint", "maintenance"])) {
    requestType = "ISSUE";
  }

  let priority = "NORMAL";
  if (hasAny(["urgent", "immediately", "emergency", "fire", "safety"])) {
    priority = "URGENT";
  } else if (hasAny(["leak", "water", "electric", "lift", "blocked", "worse", "not working", "unable"])) {
    priority = "HIGH";
  } else if (hasAny(["whenever", "minor", "general question"])) {
    priority = "LOW";
  }

  const summaryBase = cleanText(description) || cleanText(subject) || "Resident request received";
  const summary = ensureSentence(summaryBase).slice(0, 220);
  const adminNote = requestType === "ISSUE"
    ? "Likely an operational issue. Verify the location, impact, and whether maintenance action is required."
    : requestType === "PAYMENT_DISPUTE"
      ? "Likely a billing or payment clarification. Review the resident ledger, receipt trail, and current bill status."
      : requestType === "PROFILE_REQUEST"
        ? "Likely an account profile update request. Confirm identity and required profile fields before applying changes."
        : "General resident request. Review the details and route it to the appropriate admin owner.";

  return {
    request_type: requestType,
    priority,
    summary,
    admin_note: adminNote,
    model: fallbackModelName()
  };
}

function fallbackReportSummary({
  month,
  year,
  monthly,
  trend,
  blockAnalytics
}) {
  const pendingAmount = Number(monthly?.pending_amount || 0);
  const pendingCount = Number(monthly?.pending_count || 0);
  const collected = Number(monthly?.total_collected || 0);
  const currentTotal = Number(trend?.comparison?.current_total || 0);
  const previousTotal = Number(trend?.comparison?.previous_total || 0);
  const weakestBlock = (blockAnalytics || [])
    .slice()
    .sort((a, b) => Number(b.pending_flats || 0) - Number(a.pending_flats || 0))[0];

  const risks = [];
  if (pendingCount > 0) {
    risks.push(`${pendingCount} bill(s) remain pending for ${billingLabel(month, year)}.`);
  }
  if (pendingAmount > 0) {
    risks.push(`Open dues for the month total ${formatInr(pendingAmount)}.`);
  }
  if (weakestBlock && Number(weakestBlock.pending_flats || 0) > 0) {
    risks.push(`Block ${weakestBlock.block} has the highest pending flats count right now.`);
  }
  if (currentTotal < previousTotal) {
    risks.push("Collections are lower than the previous month and need follow-up.");
  }
  while (risks.length < 2) {
    risks.push("No major operational risk is visible from the current report snapshot.");
  }

  return {
    headline: pendingAmount > 0
      ? `Collections are active, but ${formatInr(pendingAmount)} is still pending for ${billingLabel(month, year)}.`
      : `Collections for ${billingLabel(month, year)} are fully up to date.`,
    summary:
      `For ${billingLabel(month, year)}, total collected is ${formatInr(collected)} and pending dues stand at ${formatInr(pendingAmount)} across ${pendingCount} bill(s).` +
      ` Current-month collections are ${formatInr(currentTotal)} compared with ${formatInr(previousTotal)} in the previous month.` +
      (weakestBlock ? ` The weakest collection pocket is Block ${weakestBlock.block}.` : ""),
    risks: risks.slice(0, 4),
    model: fallbackModelName()
  };
}

function fallbackDashboardInsights(stats) {
  const pendingAmount = Number(stats?.pendingAmount || 0);
  const pendingPayments = Number(stats?.pendingPayments || 0);
  const thisMonthCollected = Number(stats?.thisMonthCollected || 0);
  const thisMonthPendingAmount = Number(stats?.thisMonthPendingAmount || 0);
  const paymentModes = Array.isArray(stats?.paymentModes) ? stats.paymentModes : [];
  const topMode = paymentModes
    .slice()
    .sort((a, b) => Number(b.total || 0) - Number(a.total || 0))[0];
  const residents = Number(stats?.tableHealth?.residents || 0);
  const tokens = Number(stats?.tableHealth?.notificationTokens || 0);
  const tokenCoverage = residents > 0 ? Math.round((tokens / residents) * 100) : 0;

  return {
    headline: pendingAmount > 0
      ? `Pending exposure is ${formatInr(pendingAmount)} across ${pendingPayments} unpaid bills.`
      : "No pending exposure is visible in the current dashboard snapshot.",
    insights: [
      `This month collections stand at ${formatInr(thisMonthCollected)} with ${formatInr(thisMonthPendingAmount)} still open.`,
      topMode
        ? `${topMode.payment_mode || "UNKNOWN"} is the leading payment mode by value so far.`
        : "No payment mode trend is available yet.",
      `Notification reach covers ${tokens} device token(s), about ${tokenCoverage}% of resident accounts.`
    ],
    recommended_action: pendingAmount > 0
      ? "Prioritize follow-ups for pending bills and target residents who are still missing notification coverage."
      : "Keep collections steady and improve notification coverage for residents who are not yet linked to a device token.",
    model: fallbackModelName()
  };
}

function fallbackResidentAnswer({
  question,
  residentContext
}) {
  const text = cleanText(question).toLowerCase();
  const pending = residentContext?.pending || {};
  const currentBill = residentContext?.current_bill || null;
  const recentPayments = Array.isArray(residentContext?.recent_payments) ? residentContext.recent_payments : [];
  const notifications = Array.isArray(residentContext?.latest_notifications) ? residentContext.latest_notifications : [];
  const resident = residentContext?.resident || {};

  if (text.includes("due") || text.includes("pending") || text.includes("current bill") || text.includes("bill amount")) {
    if (Number(pending.total || 0) <= 0) {
      return {
        answer: "Your account does not show any pending amount right now.",
        model: fallbackModelName()
      };
    }

    const currentBillText = currentBill
      ? ` Your current bill for ${billingLabel(currentBill.month, currentBill.year)} is ${formatInr(currentBill.amount)} and its status is ${currentBill.status}.`
      : "";

    return {
      answer: `Your current pending amount is ${formatInr(pending.total)} across ${Number(pending.count || 0)} bill(s).${currentBillText}`,
      model: fallbackModelName()
    };
  }

  if (text.includes("payment") || text.includes("paid") || text.includes("last payment")) {
    const latest = recentPayments[0];
    if (!latest) {
      return {
        answer: "I could not find a recent payment in your account history.",
        model: fallbackModelName()
      };
    }

    return {
      answer: `Your latest recorded payment is ${formatInr(latest.amount)} for ${billingLabel(latest.month, latest.year)} via ${latest.payment_mode || "the recorded payment mode"}.`,
      model: fallbackModelName()
    };
  }

  if (text.includes("notification") || text.includes("notice") || text.includes("announcement")) {
    if (!notifications.length) {
      return {
        answer: "There are no recent notifications visible on your account right now.",
        model: fallbackModelName()
      };
    }

    return {
      answer: `Your latest notification is "${notifications[0].title}". I can also see ${notifications.length} recent notification(s) on your account.`,
      model: fallbackModelName()
    };
  }

  if (text.includes("flat") || text.includes("profile") || text.includes("account")) {
    return {
      answer: `Your account is linked to Flat ${resident.flat_number || "-"}. The registered resident name is ${resident.name || "not available"} and the flat type is ${resident.flat_type || "not available"}.`,
      model: fallbackModelName()
    };
  }

  return {
    answer:
      `Here is your current account snapshot: pending amount ${formatInr(pending.total || 0)} across ${Number(pending.count || 0)} bill(s).` +
      (currentBill ? ` Current bill status: ${currentBill.status} for ${billingLabel(currentBill.month, currentBill.year)}.` : "") +
      " Ask about your current due, recent payments, notifications, or profile details for a more specific answer.",
    model: fallbackModelName()
  };
}

async function parseJson({
  instructions,
  prompt,
  schemaName,
  schema
}) {
  try {
    const response = await getClient().responses.parse({
      model: modelName(),
      reasoning: { effort: "low" },
      store: false,
      instructions,
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: schemaName,
          strict: true,
          schema
        }
      }
    });

    if (!response.output_parsed) {
      throw fail("AI response could not be parsed", 502);
    }

    return response.output_parsed;
  } catch (error) {
    if (error.status) throw error;
    throw fail(error.message || "AI request failed", 502);
  }
}

async function generateText({ instructions, input }) {
  try {
    const response = await getClient().responses.create({
      model: modelName(),
      reasoning: { effort: "low" },
      store: false,
      instructions,
      input
    });

    const text = String(response.output_text || "").trim();
    if (!text) {
      throw fail("AI response was empty", 502);
    }
    return text;
  } catch (error) {
    if (error.status) throw error;
    throw fail(error.message || "AI request failed", 502);
  }
}

async function generateNotificationDraft({
  prompt,
  tone = "professional",
  language = "english",
  audienceType = "all",
  selectedCount = 0
}) {
  const trimmedPrompt = String(prompt || "").trim();
  if (!trimmedPrompt) {
    throw fail("Prompt is required", 400);
  }

  try {
    const parsed = await parseJson({
      instructions:
        "You write short, practical society-management notifications for residents. " +
        "Keep the title crisp. Keep the message clear, accurate, and ready to send. " +
        "Do not invent dates, times, amounts, or penalties unless the prompt gives them. " +
        "Avoid markdown, bullet points, greetings, or signatures.",
      prompt: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                `Draft a society notification.\n` +
                `Audience: ${audienceSummary(audienceType, selectedCount)}\n` +
                `Tone: ${normalizeTone(tone)}\n` +
                `Language: ${normalizeLanguage(language)}\n` +
                `Admin prompt: ${trimmedPrompt}\n\n` +
                "Return a concise title and a message of 2 to 4 sentences."
            }
          ]
        }
      ],
      schemaName: "society_notification_draft",
      schema: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 5, maxLength: 90 },
          message: { type: "string", minLength: 30, maxLength: 700 }
        },
        required: ["title", "message"],
        additionalProperties: false
      }
    });

    return {
      title: parsed.title.trim(),
      message: parsed.message.trim(),
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackNotificationDraft({
        prompt: trimmedPrompt,
        audienceType,
        selectedCount
      });
    }
    throw error;
  }
}

async function translateNotice({
  title,
  message,
  targetLanguage = "hindi"
}) {
  if (!String(title || "").trim() || !String(message || "").trim()) {
    throw fail("Title and message are required for translation", 400);
  }

  try {
    const parsed = await parseJson({
      instructions:
        "You translate society notices for residents. Preserve the meaning, dates, amounts, and action items exactly. " +
        "Do not add new information. Keep the title concise and the message natural.",
      prompt: `Translate this society notice into ${normalizeLanguage(targetLanguage)}.\nTitle: ${title}\nMessage: ${message}`,
      schemaName: "translated_notice",
      schema: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 3, maxLength: 120 },
          message: { type: "string", minLength: 10, maxLength: 900 }
        },
        required: ["title", "message"],
        additionalProperties: false
      }
    });

    return {
      title: parsed.title.trim(),
      message: parsed.message.trim(),
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackTranslation({ title, message });
    }
    throw error;
  }
}

async function generatePaymentReminder({
  residentName,
  flatNumber,
  amount,
  month,
  year,
  pendingCycles,
  repeatLateCycles,
  tone = "firm",
  language = "english"
}) {
  if (!flatNumber || !month || !year) {
    throw fail("Flat, month, and year are required for reminder generation", 400);
  }

  try {
    const parsed = await parseJson({
      instructions:
        "You write payment reminders for a housing society. Be clear, polite, and specific. " +
        "Do not threaten, shame, or invent penalties. Keep it ready for WhatsApp, push, or email.",
      prompt:
        `Create a payment reminder.\n` +
        `Resident: ${residentName || "Resident"}\n` +
        `Flat: ${flatNumber}\n` +
        `Due amount: INR ${Number(amount || 0)}\n` +
        `Billing period: ${month}/${year}\n` +
        `Pending cycles: ${Number(pendingCycles || 0)}\n` +
        `Repeat late cycles: ${Number(repeatLateCycles || 0)}\n` +
        `Tone: ${normalizeTone(tone)}\n` +
        `Language: ${normalizeLanguage(language)}`,
      schemaName: "payment_reminder",
      schema: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 4, maxLength: 90 },
          message: { type: "string", minLength: 30, maxLength: 500 }
        },
        required: ["title", "message"],
        additionalProperties: false
      }
    });

    return {
      title: parsed.title.trim(),
      message: parsed.message.trim(),
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackPaymentReminder({
        residentName,
        flatNumber,
        amount,
        month,
        year,
        pendingCycles
      });
    }
    throw error;
  }
}

async function classifyResidentRequest({
  subject,
  description
}) {
  if (!String(subject || "").trim()) {
    throw fail("Subject is required for AI classification", 400);
  }

  try {
    const parsed = await parseJson({
      instructions:
        "You classify housing-society resident requests. Choose the closest request type and priority from the allowed values only. " +
        "Summaries should be short and useful for the admin team.",
      prompt:
        `Classify this resident request.\n` +
        `Subject: ${subject}\n` +
        `Description: ${description || "No description"}\n\n` +
        "Allowed request_type values: GENERAL, ISSUE, PAYMENT_DISPUTE, PROFILE_REQUEST.\n" +
        "Allowed priority values: LOW, NORMAL, HIGH, URGENT.",
      schemaName: "resident_request_classification",
      schema: {
        type: "object",
        properties: {
          request_type: {
            type: "string",
            enum: ["GENERAL", "ISSUE", "PAYMENT_DISPUTE", "PROFILE_REQUEST"]
          },
          priority: {
            type: "string",
            enum: ["LOW", "NORMAL", "HIGH", "URGENT"]
          },
          summary: { type: "string", minLength: 12, maxLength: 220 },
          admin_note: { type: "string", minLength: 12, maxLength: 260 }
        },
        required: ["request_type", "priority", "summary", "admin_note"],
        additionalProperties: false
      }
    });

    return {
      ...parsed,
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackRequestClassification({ subject, description });
    }
    throw error;
  }
}

async function summarizeReport({
  month,
  year,
  monthly,
  yearly,
  trend,
  blockAnalytics
}) {
  try {
    const parsed = await parseJson({
      instructions:
        "You summarize society finance reports for admin users. Focus on what happened, what needs attention, and where collections are weak. " +
        "Use only the provided data.",
      prompt:
        `Summarize this society report for admins in plain English.\n` +
        `Month: ${month}\nYear: ${year}\n` +
        `Monthly summary: ${JSON.stringify(monthly)}\n` +
        `Yearly summary: ${JSON.stringify(yearly)}\n` +
        `Trend data: ${JSON.stringify(trend)}\n` +
        `Block analytics: ${JSON.stringify(blockAnalytics)}`,
      schemaName: "report_summary",
      schema: {
        type: "object",
        properties: {
          headline: { type: "string", minLength: 12, maxLength: 140 },
          summary: { type: "string", minLength: 50, maxLength: 500 },
          risks: {
            type: "array",
            items: { type: "string", minLength: 5, maxLength: 140 },
            minItems: 2,
            maxItems: 4
          }
        },
        required: ["headline", "summary", "risks"],
        additionalProperties: false
      }
    });

    return {
      ...parsed,
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackReportSummary({
        month,
        year,
        monthly,
        trend,
        blockAnalytics
      });
    }
    throw error;
  }
}

async function generateDashboardInsights(stats) {
  try {
    const parsed = await parseJson({
      instructions:
        "You generate short operational insights for an admin dashboard of a housing society billing system. " +
        "Use only the supplied metrics. Focus on collections, pending exposure, communication reach, and operational priorities.",
      prompt: `Generate admin dashboard insights from this data: ${JSON.stringify(stats)}`,
      schemaName: "dashboard_insights",
      schema: {
        type: "object",
        properties: {
          headline: { type: "string", minLength: 12, maxLength: 140 },
          insights: {
            type: "array",
            items: { type: "string", minLength: 12, maxLength: 180 },
            minItems: 3,
            maxItems: 5
          },
          recommended_action: { type: "string", minLength: 12, maxLength: 180 }
        },
        required: ["headline", "insights", "recommended_action"],
        additionalProperties: false
      }
    });

    return {
      ...parsed,
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackDashboardInsights(stats);
    }
    throw error;
  }
}

async function residentAssistantReply({
  question,
  residentContext
}) {
  const trimmedQuestion = String(question || "").trim();
  if (!trimmedQuestion) {
    throw fail("Question is required", 400);
  }

  try {
    const answer = await generateText({
      instructions:
        "You are a resident help assistant for a housing society app. Answer only from the supplied resident account context. " +
        "If the answer is not available in the context, say that clearly and suggest the closest next step. " +
        "Keep replies concise and practical. Never reveal another resident's information.",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                `Resident context: ${JSON.stringify(residentContext)}\n\n` +
                `Resident question: ${trimmedQuestion}`
            }
          ]
        }
      ]
    });

    return {
      answer,
      model: modelName()
    };
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      return fallbackResidentAnswer({
        question: trimmedQuestion,
        residentContext
      });
    }
    throw error;
  }
}

module.exports = {
  classifyResidentRequest,
  generateDashboardInsights,
  generateNotificationDraft,
  generatePaymentReminder,
  resetOpenAIClientForTests,
  residentAssistantReply,
  summarizeReport,
  translateNotice
};
