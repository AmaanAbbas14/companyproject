import { baseSlide, card, COLORS } from "./theme.mjs";

export async function slide03(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Solution overview: two portals, one operational workflow");
  const stages = [
    ["Admin setup", "Society, flats, residents, and subscription plans are configured."],
    ["Monthly cycle", "Admin generates monthly records and pending bills for the selected cycle."],
    ["Payment processing", "Residents pay online using Razorpay or admin records offline payments."],
    ["Visibility and follow-up", "Reports, receipts, dashboards, and notifications keep both sides updated."]
  ];
  stages.forEach(([title, body], i) => {
    card(ctx, slide, {
      left: 70 + i * 292, top: 220, width: 250, height: 290,
      fill: i % 2 === 0 ? "#FFFFFF" : "#F8FAFC",
      title: `${i + 1}. ${title}`, body
    });
    if (i < stages.length - 1) {
      ctx.addShape(slide, { left: 320 + i * 292, top: 348, width: 34, height: 6, fill: COLORS.blue, line: ctx.line("none", 0) });
      ctx.addShape(slide, { left: 348 + i * 292, top: 338, width: 18, height: 26, fill: COLORS.blue, line: ctx.line("none", 0), geometry: "chevron" });
    }
  });
  ctx.addText(slide, { text: "Result: the platform reduces manual dependency and gives both admin teams and residents a shared source of truth.", left: 82, top: 560, width: 1110, height: 46, fontSize: 22, color: COLORS.navy, bold: true, align: "center" });
  return slide;
}
