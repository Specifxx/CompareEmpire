"use client";
// The visitor's own region choice, saved in localStorage; the boot script in <head> reads it before paint on every page.
import { pickRegion, useRegionPick } from "@/lib/use-region-pick";
import { REGION_LIST, REGIONS, type Region } from "@/lib/regions";

export default function RegionPicker() {
  const r = useRegionPick("us");
  return (
    <label className="region">
      <span className="sr">Your country</span>
      <select
        value={r}
        onChange={(e) => pickRegion(e.target.value as Region)}
      >
        {REGION_LIST.map((k) => (
          <option key={k} value={k}>
            {REGIONS[k].market}
          </option>
        ))}
      </select>
    </label>
  );
}
