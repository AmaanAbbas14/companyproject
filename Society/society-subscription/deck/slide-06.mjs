import { baseSlide, ASSETS, image, card } from "./theme.mjs";

export async function slide06(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Admin portal: pricing, outreach, and profile controls");
  await image(ctx, slide, ASSETS.subscriptions, 42, 188, 380, 216);
  await image(ctx, slide, ASSETS.notifications, 450, 188, 380, 216);
  await image(ctx, slide, ASSETS.adminProfile, 858, 188, 380, 216);
  card(ctx, slide, { left: 42, top: 430, width: 380, height: 190, fill: "#FFFFFF", title: "Subscription plans", body: "Plan versions are managed with effective date ranges so billing history remains consistent even when monthly amounts change for a flat type." });
  card(ctx, slide, { left: 450, top: 430, width: 380, height: 190, fill: "#FFFFFF", title: "Notifications", body: "Admins can compose announcements, choose their audience, and send notices through a centralized communication workflow backed by FCM registration." });
  card(ctx, slide, { left: 858, top: 430, width: 380, height: 190, fill: "#FFFFFF", title: "Admin profile", body: "Profile and role screens support account settings, role visibility, password changes, and identity maintenance for staff-side operations." });
  return slide;
}
