import { baseSlide, ASSETS, image, card } from "./theme.mjs";

export async function slide05(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Admin portal: operational visibility and housing directory");
  await image(ctx, slide, ASSETS.adminDashboard, 42, 184, 590, 258);
  await image(ctx, slide, ASSETS.flats, 650, 184, 590, 258);
  card(ctx, slide, { left: 42, top: 470, width: 580, height: 170, fill: "#FFFFFF", title: "Dashboard highlights", body: "The admin dashboard surfaces total flats, collection status, pending bills, and notification reach in one summary screen. It gives a quick view of the active monthly cycle." });
  card(ctx, slide, { left: 650, top: 470, width: 590, height: 170, fill: "#FFFFFF", title: "Flats management", body: "The flats page lets the admin maintain the flat directory, review occupancy status, search entries, and handle resident assignment context from one module." });
  return slide;
}
