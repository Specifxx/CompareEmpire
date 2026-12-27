// The product pages of the Google core (lib/google-core.ts), read from today's stats, for /sitemap.xml.
import { COMPARABLE } from "./data";
import { prisma } from "./db";
import { CORE_REGION, productInGoogleCore } from "./google-core";
import { REGIONS, type Region } from "./regions";

export async function coreProductPaths(): Promise<string[]> {
  const region = CORE_REGION as Region;
  const rows = await prisma.productStat.findMany({
    where: { market: REGIONS[region].market, ...COMPARABLE },
    select: { inStockStores: true, listedStores: true, marketplaceOpen: true, product: { select: { slug: true, productType: true, setCode: true } } },
  });
  return rows.filter((r) => productInGoogleCore(region, r.product, r)).map((r) => `/${region}/p/${r.product.slug}`);
}
