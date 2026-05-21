import { baseSlide, ASSETS, image, card, bullets } from "./theme.mjs";

export async function slide10(presentation, ctx) {
  const slide = baseSlide(presentation, ctx, "Sequence flow: admin login and secure request handling");
  await image(ctx, slide, ASSETS.sequence, 48, 190, 720, 450);
  card(ctx, slide, { left: 804, top: 204, width: 410, height: 422, fill: "#FFFFFF", title: "Flow summary", body: "" });
  bullets(ctx, slide, [
    "Admin opens the login page and submits credentials",
    "Frontend calls the Express API login endpoint",
    "Backend validates the user against PostgreSQL",
    "JWT is signed and returned after successful verification",
    "Protected requests then use bearer-token authorization"
  ], { left: 830, top: 274, width: 340, fontSize: 18, gap: 58 });
  return slide;
}
