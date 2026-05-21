import { baseSlide, bullets, card, COLORS } from "./theme.mjs";

export async function slide02(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Problem statement and project objectives");
  card(ctx, slide, {
    left: 36, top: 180, width: 570, height: 420, fill: "#FFFFFF",
    title: "Problems in manual society management",
    body: "Most apartment societies still depend on ledgers, spreadsheets, and scattered chats. That makes billing follow-up slow, payment visibility weak, and record consistency hard to maintain."
  });
  bullets(ctx, slide, [
    "Fragmented monthly dues and resident records",
    "No single dashboard for collections and pending bills",
    "Manual reconciliation of online and offline payments",
    "Weak transparency for residents checking their dues",
    "Difficult communication for reminders and notices"
  ], { left: 66, top: 294, width: 500, fontSize: 18, color: COLORS.text, gap: 52 });
  card(ctx, slide, {
    left: 640, top: 180, width: 604, height: 420, fill: "#F8FAFC",
    title: "Objectives of SSMS",
    body: ""
  });
  bullets(ctx, slide, [
    "Centralize society, flat, resident, and billing data",
    "Generate monthly records and track payment status",
    "Support Razorpay-based online payments and manual entries",
    "Provide separate admin and resident portals",
    "Enable reports, analytics, and resident notifications"
  ], { left: 670, top: 248, width: 520, fontSize: 19, color: COLORS.text, gap: 56 });
  return slide;
}
