export const COLORS = {
  bg: "#EEF5FA",
  navy: "#0B1020",
  panel: "#14213A",
  blue: "#4B61FF",
  teal: "#2E8B7F",
  text: "#0F172A",
  muted: "#64748B",
  white: "#FFFFFF",
  line: "#D7E0EA",
  soft: "#F8FAFC",
};

export const ASSETS = {
  landing: "/Users/amaanabbas/Desktop/Screenshot 2026-05-18 at 1.42.10 AM.png",
  adminDashboard: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.06 AM.png",
  flats: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.21 AM.png",
  subscriptions: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.30 AM.png",
  notifications: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.05 AM.png",
  adminProfile: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.12 AM.png",
  residentProfile: "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.54 AM.png",
  useCase: "/Users/amaanabbas/p/Society/society-subscription/generated-diagrams/use_case_ssms.png",
  classDiagram: "/Users/amaanabbas/p/Society/society-subscription/generated-diagrams/class_diagram_ssms.png",
  erDiagram: "/Users/amaanabbas/p/Society/society-subscription/generated-diagrams/er_diagram_ssms.png",
  sequence: "/Users/amaanabbas/p/Society/society-subscription/generated-diagrams/sequence_diagram_ssms.png",
};

export function baseSlide(presentation, ctx, title, kicker = "Society Subscription Management System") {
  const slide = presentation.slides.add();
  ctx.addShape(slide, { left: 0, top: 0, width: ctx.W, height: ctx.H, fill: COLORS.bg, line: ctx.line("none", 0) });
  ctx.addShape(slide, { left: 0, top: 0, width: ctx.W, height: 56, fill: COLORS.navy, line: ctx.line("none", 0) });
  ctx.addText(slide, { text: kicker.toUpperCase(), left: 36, top: 14, width: 500, height: 26, fontSize: 18, color: "#C7D2FE", bold: true, face: "Aptos" });
  ctx.addText(slide, { text: title, left: 36, top: 82, width: 840, height: 56, fontSize: 30, color: COLORS.text, bold: true, face: "Aptos Display" });
  ctx.addShape(slide, { left: 36, top: 148, width: 150, height: 4, fill: COLORS.blue, line: ctx.line("none", 0) });
  ctx.addText(slide, { text: "MCA Major Project Presentation", left: 1010, top: 18, width: 230, height: 22, fontSize: 14, color: "#CBD5E1", align: "right" });
  ctx.addText(slide, { text: "Syed Amaan Abbas", left: 1010, top: 682, width: 230, height: 18, fontSize: 12, color: COLORS.muted, align: "right" });
  return slide;
}

export function card(ctx, slide, { left, top, width, height, fill = COLORS.white, title, body, titleColor = COLORS.text, bodyColor = COLORS.muted }) {
  ctx.addShape(slide, { left, top, width, height, fill, line: { style: "solid", fill: COLORS.line, width: 1 } });
  if (title) ctx.addText(slide, { text: title, left: left + 18, top: top + 16, width: width - 36, height: 28, fontSize: 22, color: titleColor, bold: true });
  if (body) ctx.addText(slide, { text: body, left: left + 18, top: top + 52, width: width - 36, height: height - 68, fontSize: 17, color: bodyColor });
}

export function bullets(ctx, slide, items, { left, top, width, fontSize = 20, color = COLORS.text, gap = 44 }) {
  items.forEach((item, i) => {
    ctx.addShape(slide, { left, top: top + i * gap + 8, width: 12, height: 12, fill: COLORS.blue, line: ctx.line("none", 0) });
    ctx.addText(slide, { text: item, left: left + 24, top: top + i * gap, width, height: gap, fontSize, color });
  });
}

export async function image(ctx, slide, path, left, top, width, height) {
  await ctx.addImage(slide, { path, left, top, width, height, fit: "contain" });
}
