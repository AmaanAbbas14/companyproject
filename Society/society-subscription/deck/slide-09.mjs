import { baseSlide, ASSETS, image, card } from "./theme.mjs";

export async function slide09(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Use case and class diagrams");
  await image(ctx, slide, ASSETS.useCase, 42, 190, 570, 420);
  await image(ctx, slide, ASSETS.classDiagram, 646, 190, 594, 420);
  card(ctx, slide, { left: 42, top: 626, width: 570, height: 64, fill: "#FFFFFF", title: "Use case view", body: "Actors: Administrator and Resident. Core actions include login, monthly record management, payment processing, profile actions, and notifications." });
  card(ctx, slide, { left: 646, top: 626, width: 594, height: 64, fill: "#FFFFFF", title: "Class view", body: "The class-level model highlights how core entities such as Society, Flat, User, SubscriptionPlan, MonthlyRecord, and Payment support the platform." });
  return slide;
}
