"use client";
// The visitor's region, shared by the header's menu and the home hero's row (owner, 2027-01-01), so a pick in one shows in the other.
// Read from <html data-r> (set before paint by the head script), kept in this browser only.
import { useEffect, useState } from "react";
import { REGION_LIST, type Region } from "@/lib/regions";

const EVENT = "pika-region";

export function pickRegion(r: Region) {
  document.documentElement.setAttribute("data-r", r);
  try {
    localStorage.setItem("pika-region", r);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useRegionPick(first: Region): Region {
  const [r, setR] = useState<Region>(first);
  useEffect(() => {
    const read = () => {
      const cur = document.documentElement.getAttribute("data-r") as Region | null;
      if (cur && REGION_LIST.includes(cur)) setR(cur);
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  return r;
}
