import { baseSlide, ASSETS, image, card } from "./theme.mjs";

export async function slide07(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Resident portal: clarity, self-service, and account access");
  await image(ctx, slide, ASSETS.landing, 42, 184, 620, 248);
  await image(ctx, slide, ASSETS.residentProfile, 694, 184, 546, 248);
  card(ctx, slide, { left: 42, top: 458, width: 620, height: 170, fill: "#FFFFFF", title: "Landing and resident entry", body: "The landing page communicates the platform’s dual audience clearly and guides residents toward bill visibility, subscriptions, payments, and account access." });
  card(ctx, slide, { left: 694, top: 458, width: 546, height: 170, fill: "#FFFFFF", title: "Resident profile and statement view", body: "Residents can update their details, raise requests, and review payment statement information from a self-service screen designed to reduce admin dependency." });
  return slide;
}
