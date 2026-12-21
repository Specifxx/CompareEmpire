// Renders a block once per region; CSS (html[data-r]) shows the visitor's. Server component: plain HTML, no script.
import type { ReactNode } from "react";
import { REGION_LIST, type Region } from "@/lib/regions";

export default function PerRegion({ children, as = "div", className }: { children: (r: Region) => ReactNode; as?: "div" | "span"; className?: string }) {
  const Tag = as;
  return (
    <>
      {REGION_LIST.map((r) => (
        <Tag key={r} className={`rp rp-${r}${className ? ` ${className}` : ""}`}>
          {children(r)}
        </Tag>
      ))}
    </>
  );
}
