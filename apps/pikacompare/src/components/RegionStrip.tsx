"use client";
import { REGION_LIST, REGIONS } from "@/lib/regions";
import { pickRegion, useRegionPick } from "@/lib/use-region-pick";
import { Flag } from "./Flag";

/** The home hero's region row on phones (owner, 2027-01-01): the same choice as the header's menu, in plain sight. */
export function RegionStrip() {
  const region = useRegionPick("us");
  return (
    <div className="region-strip">
      <div role="group" aria-label="Choose your region">
        {REGION_LIST.map((r) => (
          <button key={r} type="button" aria-pressed={r === region} onClick={() => pickRegion(r)} title={REGIONS[r].name}>
            <Flag code={r} />
            {REGIONS[r].market}
          </button>
        ))}
      </div>
    </div>
  );
}
