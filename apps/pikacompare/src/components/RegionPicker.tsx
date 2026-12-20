"use client";
// The visitor's own region choice, saved in localStorage; the boot script in <head> reads it before paint on every page.
import { useEffect, useState } from "react";
import { REGION_LIST, REGIONS, type Region } from "@/lib/regions";

export default function RegionPicker() {
  const [r, setR] = useState<Region>("us");
  useEffect(() => {
    const cur = document.documentElement.getAttribute("data-r") as Region | null;
    if (cur && REGIONS[cur]) setR(cur);
  }, []);
  return (
    <label className="region">
      <span className="sr">Your country</span>
      <select
        value={r}
        onChange={(e) => {
          const v = e.target.value as Region;
          setR(v);
          document.documentElement.setAttribute("data-r", v);
          try {
            localStorage.setItem("pika-region", v);
          } catch {
            /* private mode */
          }
        }}
      >
        {REGION_LIST.map((k) => (
          <option key={k} value={k}>
            {REGIONS[k].flag} {REGIONS[k].market}
          </option>
        ))}
      </select>
    </label>
  );
}
