// Is today a launch day? Read by .github/workflows/dexcompare-launch-day.yml, which then runs extra prices-only imports.
// A launch day: a set came out today or yesterday (lib/launch.ts isLaunchDay), or a product with its own day comes out today
// (lib/product-releases.ts). Dates only, no network. Prints launch=true|false and why, in GITHUB_OUTPUT's form.
import { isLaunchDay } from "../src/lib/launch";
import { PRODUCT_RELEASES } from "../src/lib/product-releases";
import { SETS } from "../src/lib/sets";

export function launchReason(now: Date): string | null {
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  if (isLaunchDay(SETS, now)) return SETS.filter((s) => s.releaseDate === today || s.releaseDate === yesterday).map((s) => s.name).join(", ");
  const products = PRODUCT_RELEASES.filter((p) => p.releaseDate === today);
  return products.length ? products.map((p) => p.name).join(", ") : null;
}

if (process.argv[1]?.endsWith("launch-day.ts")) {
  const why = launchReason(new Date(process.env.LAUNCH_NOW || Date.now()));
  console.log(`launch=${why ? "true" : "false"}`);
  console.log(`why=${why ?? ""}`);
}
