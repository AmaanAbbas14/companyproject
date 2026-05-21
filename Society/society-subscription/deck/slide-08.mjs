import { baseSlide, ASSETS, image, card, bullets } from "./theme.mjs";

export async function slide08(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "ER diagram and billing data model");
  await image(ctx, slide, ASSETS.erDiagram, 36, 182, 760, 470);
  card(ctx, slide, { left: 826, top: 200, width: 390, height: 420, fill: "#FFFFFF", title: "What the ER model shows", body: "" });
  bullets(ctx, slide, [
    "Societies contain multiple flats",
    "Flats are linked with residents/users",
    "Subscription plans define amount rules by flat type",
    "Monthly records capture cycle-wise billing status",
    "Payments are tied back to monthly records"
  ], { left: 850, top: 272, width: 330, fontSize: 18, gap: 56 });
  return slide;
}
