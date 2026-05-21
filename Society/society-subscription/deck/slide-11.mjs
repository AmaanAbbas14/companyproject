import { baseSlide, bullets, card, COLORS } from "./theme.mjs";

export async function slide11(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Conclusion and future scope");
  card(ctx, slide, { left: 42, top: 190, width: 570, height: 430, fill: "#FFFFFF", title: "Project outcome", body: "The Society Subscription Management System demonstrates a practical full-stack solution for recurring billing, resident account visibility, and society-side operations. It combines authentication, reporting, payment integration, notifications, and role-based workflows inside one coherent platform." });
  card(ctx, slide, { left: 648, top: 190, width: 592, height: 430, fill: "#FFFFFF", title: "Future enhancements", body: "" });
  bullets(ctx, slide, [
    "Automated late fee and reminder schedules",
    "Advanced analytics and forecasting dashboards",
    "Complaint and maintenance workflow expansion",
    "Native mobile applications for residents and staff",
    "Multi-society SaaS deployment and stronger audit tooling"
  ], { left: 676, top: 262, width: 520, fontSize: 19, color: COLORS.text, gap: 56 });
  ctx.addText(slide, { text: "Thank you", left: 36, top: 648, width: 1208, height: 34, fontSize: 28, color: COLORS.navy, bold: true, align: "center" });
  return slide;
}
