// Link pictures with product photos go out as JPEGs (lib/og/jpeg.ts): next/og writes PNG only, a PNG of photos weighs up to 700 KB, and
// WhatsApp asks for less than 600 KB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { decode } from "jpeg-js";
import { ImageResponse } from "next/og";
import React, { createElement } from "react";
import { GET as upcPicture } from "../src/app/og/upc/route";
import { asJpeg } from "../src/lib/og/jpeg";

// tsx compiles the route's JSX to React.createElement (Next uses the automatic runtime).
(globalThis as { React?: unknown }).React = React;

test("a drawing comes out as a JPEG in the colours it was drawn in, under its own headers", async () => {
  const half = (background: string) => createElement("div", { style: { display: "flex", width: 600, height: 630, background } });
  const drawn = new ImageResponse(createElement("div", { style: { display: "flex", width: "100%", height: "100%" } }, half("#d2300a"), half("#f6f6f3")), {
    width: 1200,
    height: 630,
    headers: { "Vercel-CDN-Cache-Control": "public, s-maxage=86400" },
  });
  const res = await asJpeg(drawn);
  assert.equal(res.headers.get("content-type"), "image/jpeg");
  assert.equal(res.headers.get("vercel-cdn-cache-control"), "public, s-maxage=86400");
  const got = decode(Buffer.from(await res.arrayBuffer()), { useTArray: true });
  assert.deepEqual([got.width, got.height], [1200, 630]);
  const at = (x: number) => [...got.data.subarray((300 * 1200 + x) * 4, (300 * 1200 + x) * 4 + 3)];
  for (const [x, want] of [[200, [210, 48, 10]], [1000, [246, 246, 243]]] as const) assert.ok(at(x).every((v, i) => Math.abs(v - want[i]) <= 3), `${x}: ${at(x)}`);
});

test("two large box photos stay far under WhatsApp's 600 KB", async () => {
  const jpeg = Buffer.from(await (await upcPicture()).arrayBuffer());
  assert.equal(jpeg.readUInt16BE(0), 0xffd8, "a JPEG");
  assert.ok(jpeg.length < 300_000, `${jpeg.length} bytes`);
});

test("every drawing with a photo in it goes out as a JPEG", () => {
  const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join("src", f));
  let photos = 0;
  for (const f of files) {
    const code = readFileSync(f, "utf8");
    // Our own mark is the one image a picture of words draws.
    if (!code.includes("new ImageResponse(") || ![...code.matchAll(/<img\s[^>]*src=\{([^}]+)\}/g)].some(([, src]) => src !== "BALL_DATA_URI")) continue;
    assert.ok(code.includes("asJpeg(new ImageResponse("), f);
    photos++;
  }
  assert.ok(photos >= 6, `only ${photos} found`);
});
