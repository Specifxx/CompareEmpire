// PikaCompare is a STATIC EXPORT (cost rule): every page is an HTML file on Vercel's CDN, built once per DexCompare release.
// No functions, no ISR, no middleware, no image optimisation. tests/cost-rules.test.ts pins it.
/** @type {import('next').NextConfig} */
module.exports = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
};
