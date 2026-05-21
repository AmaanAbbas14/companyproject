const test = require("node:test");
const assert = require("node:assert/strict");

const servicePath = require.resolve("../services/openai");
const originalFetch = global.fetch;

function mockResponse(text) {
  global.fetch = async () =>
    new Response(
      JSON.stringify({
        id: "resp_test_123",
        object: "response",
        model: "gpt-5",
        output: [
          {
            id: "msg_123",
            type: "message",
            role: "assistant",
            content: [
              {
                type: "output_text",
                text
              }
            ]
          }
        ]
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" }
      }
    );
}

function mockErrorResponse(status, payload) {
  global.fetch = async () =>
    new Response(
      JSON.stringify(payload),
      {
        status,
        headers: { "content-type": "application/json" }
      }
    );
}

test.afterEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  global.fetch = originalFetch;
  delete require.cache[servicePath];
});

test("generateNotificationDraft returns parsed title and message", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  process.env.OPENAI_MODEL = "gpt-5";

  mockResponse(JSON.stringify({
    title: "Water Tank Cleaning Notice",
    message: "Water tank cleaning is scheduled for Saturday at 10 AM. Please store water in advance and avoid unnecessary usage during the maintenance window."
  }));

  const { generateNotificationDraft } = require("../services/openai");
  const draft = await generateNotificationDraft({
    prompt: "Water tank cleaning on Saturday at 10 AM. Ask residents to store water.",
    tone: "professional",
    language: "english",
    audienceType: "all",
    selectedCount: 0
  });

  assert.equal(draft.title, "Water Tank Cleaning Notice");
  assert.match(draft.message, /store water in advance/i);
  assert.equal(draft.model, "gpt-5");
});

test("translateNotice returns translated title and message", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockResponse(JSON.stringify({
    title: "Pani Tank Safai Suchna",
    message: "Pani tank ki safai Shanivaar subah 10 baje hogi. Kripya pehle se paani store kar lein."
  }));

  const { translateNotice } = require("../services/openai");
  const translation = await translateNotice({
    title: "Water Tank Cleaning Notice",
    message: "Water tank cleaning will happen on Saturday at 10 AM.",
    targetLanguage: "hindi"
  });

  assert.match(translation.title, /Safai/);
  assert.match(translation.message, /Shanivaar/);
});

test("generatePaymentReminder returns reminder copy", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockResponse(JSON.stringify({
    title: "Maintenance Payment Reminder",
    message: "This is a reminder that INR 1500 for 5/2026 is still pending for Flat A-101. Please complete the payment at your earliest convenience."
  }));

  const { generatePaymentReminder } = require("../services/openai");
  const reminder = await generatePaymentReminder({
    residentName: "Resident One",
    flatNumber: "A-101",
    amount: 1500,
    month: 5,
    year: 2026,
    pendingCycles: 2,
    repeatLateCycles: 1
  });

  assert.match(reminder.title, /Reminder/);
  assert.match(reminder.message, /A-101/);
});

test("classifyResidentRequest returns structured classification", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockResponse(JSON.stringify({
    request_type: "ISSUE",
    priority: "HIGH",
    summary: "Likely a maintenance issue affecting normal resident use.",
    admin_note: "Review quickly because the request mentions an urgent utility problem."
  }));

  const { classifyResidentRequest } = require("../services/openai");
  const classification = await classifyResidentRequest({
    subject: "Water leakage in kitchen",
    description: "There is continuous leakage under the sink and it is getting worse."
  });

  assert.equal(classification.request_type, "ISSUE");
  assert.equal(classification.priority, "HIGH");
});

test("residentAssistantReply returns plain text guidance", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockResponse("Your current pending amount is INR 1500 for this cycle.");

  const { residentAssistantReply } = require("../services/openai");
  const reply = await residentAssistantReply({
    question: "What is my current due?",
    residentContext: {
      pending: { count: 1, total: 1500 },
      current_bill: { month: 5, year: 2026, amount: 1500, status: "PENDING" }
    }
  });

  assert.match(reply.answer, /1500/);
});

test("classifyResidentRequest falls back locally when quota is exhausted", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockErrorResponse(429, {
    error: {
      message: "You exceeded your current quota.",
      type: "insufficient_quota",
      code: "insufficient_quota"
    }
  });

  const { classifyResidentRequest } = require("../services/openai");
  const classification = await classifyResidentRequest({
    subject: "Water leakage in kitchen",
    description: "There is continuous leakage under the sink and it is getting worse."
  });

  assert.equal(classification.request_type, "ISSUE");
  assert.equal(classification.priority, "HIGH");
  assert.equal(classification.model, "local-fallback");
});

test("residentAssistantReply falls back locally when quota is exhausted", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockErrorResponse(429, {
    error: {
      message: "You exceeded your current quota.",
      type: "insufficient_quota",
      code: "insufficient_quota"
    }
  });

  const { residentAssistantReply } = require("../services/openai");
  const reply = await residentAssistantReply({
    question: "What is my current due?",
    residentContext: {
      pending: { count: 1, total: 1500 },
      current_bill: { month: 5, year: 2026, amount: 1500, status: "PENDING" }
    }
  });

  assert.match(reply.answer, /pending amount is INR 1,500/i);
  assert.equal(reply.model, "local-fallback");
});

test("generateDashboardInsights falls back locally when quota is exhausted", async () => {
  process.env.OPENAI_API_KEY = "test-openai-key";
  mockErrorResponse(429, {
    error: {
      message: "You exceeded your current quota.",
      type: "insufficient_quota",
      code: "insufficient_quota"
    }
  });

  const { generateDashboardInsights } = require("../services/openai");
  const insights = await generateDashboardInsights({
    pendingAmount: 12000,
    pendingPayments: 5,
    thisMonthCollected: 54000,
    thisMonthPendingAmount: 12000,
    paymentModes: [{ payment_mode: "ONLINE", total: 32000 }],
    tableHealth: { residents: 10, notificationTokens: 6 }
  });

  assert.match(insights.headline, /12,000|12000/);
  assert.equal(insights.model, "local-fallback");
  assert.equal(insights.insights.length, 3);
});

test("generateNotificationDraft falls back locally without an API key", async () => {
  const { generateNotificationDraft } = require("../services/openai");

  const draft = await generateNotificationDraft({
    prompt: "Lift maintenance tomorrow morning",
    audienceType: "all"
  });

  assert.equal(draft.model, "local-fallback");
  assert.match(draft.title, /Lift Maintenance/i);
  assert.match(draft.message, /tomorrow morning/i);
});
