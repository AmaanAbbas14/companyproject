import { baseSlide, card, COLORS } from "./theme.mjs";

export async function slide04(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Architecture and technology stack");
  card(ctx, slide, { left: 70, top: 204, width: 300, height: 290, fill: "#E9F2FF", title: "Frontend", body: "Next.js 14 and React 18 power the admin and resident portals.\n\nShared UI components, route-based screens, and authenticated flows are handled at the client layer." });
  card(ctx, slide, { left: 390, top: 204, width: 300, height: 290, fill: "#EDF7F5", title: "Backend", body: "Express.js handles REST endpoints for auth, users, flats, subscriptions, monthly records, reports, notifications, and payment operations." });
  card(ctx, slide, { left: 710, top: 204, width: 300, height: 290, fill: "#FFF7ED", title: "Database", body: "PostgreSQL stores societies, flats, users, plans, monthly records, payments, notifications, and operational logs with structured relationships." });
  card(ctx, slide, { left: 1030, top: 204, width: 170, height: 290, fill: "#F5F3FF", title: "Integrations", body: "JWT\nRazorpay\nFirebase FCM\nGoogle OAuth\nPDF export" });
  ctx.addText(slide, { text: "Admin Portal", left: 150, top: 548, width: 120, height: 20, fontSize: 18, color: COLORS.navy, bold: true, align: "center" });
  ctx.addText(slide, { text: "Resident Portal", left: 978, top: 548, width: 160, height: 20, fontSize: 18, color: COLORS.navy, bold: true, align: "center" });
  ctx.addShape(slide, { left: 250, top: 574, width: 720, height: 6, fill: COLORS.blue, line: ctx.line("none", 0) });
  ctx.addText(slide, { text: "JWT-secured APIs connect both portals to the same operational data model.", left: 240, top: 598, width: 760, height: 24, fontSize: 18, color: COLORS.muted, align: "center" });
  return slide;
}
