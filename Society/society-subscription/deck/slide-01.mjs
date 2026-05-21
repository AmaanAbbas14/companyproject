import { baseSlide, COLORS, ASSETS, image } from "./theme.mjs";

export async function slide01(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Billing, collections, and resident visibility in one society platform.");
  ctx.addText(slide, {
    text: "A full-stack system for flats, subscriptions, monthly records, payments, reports, and notifications.",
    left: 36, top: 184, width: 560, height: 60, fontSize: 22, color: COLORS.muted
  });
  ctx.addShape(slide, { left: 36, top: 278, width: 330, height: 138, fill: COLORS.navy, line: { style: "solid", fill: "#23324E", width: 1 } });
  ctx.addText(slide, { text: "Project Stack", left: 58, top: 298, width: 240, height: 28, fontSize: 22, color: COLORS.white, bold: true });
  ctx.addText(slide, { text: "Next.js 14 • Express.js • PostgreSQL\nJWT Auth • Razorpay • Firebase FCM", left: 58, top: 336, width: 270, height: 62, fontSize: 18, color: "#CBD5E1" });
  await image(ctx, slide, ASSETS.landing, 640, 110, 590, 530);
  ctx.addText(slide, { text: "Guide: Dr. Siddhartha Sankar Biswas", left: 36, top: 610, width: 420, height: 26, fontSize: 18, color: COLORS.text, bold: true });
  ctx.addText(slide, { text: "Department of Computer Science & Engineering, Jamia Hamdard", left: 36, top: 638, width: 520, height: 24, fontSize: 16, color: COLORS.muted });
  return slide;
}
