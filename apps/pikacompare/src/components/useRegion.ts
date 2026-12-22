"use client";
// The visitor's region in the browser: html[data-r], set before paint and changed by RegionPicker.
import { useEffect, useState } from "react";
import { REGIONS, type Region } from "@/lib/regions";

export function useRegion(): Region {
  const [r, setR] = useState<Region>("us");
  useEffect(() => {
    const read = () => {
      const v = document.documentElement.getAttribute("data-r") as Region | null;
      if (v && REGIONS[v]) setR(v);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-r"] });
    return () => mo.disconnect();
  }, []);
  return r;
}
