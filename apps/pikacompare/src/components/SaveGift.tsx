"use client";
// "Add to my gift list" on a product page (lib/gift-list.ts).
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { readList, toggle, writeList } from "@/lib/gift-list";

export default function SaveGift({ slug }: { slug: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(readList().includes(slug)), [slug]);
  return (
    <p className="save-gift">
      <button
        type="button"
        className="btn ghost"
        aria-pressed={on}
        onClick={() => {
          const next = toggle(readList(), slug);
          writeList(next);
          setOn(next.includes(slug));
          track("gift_list", { action: next.includes(slug) ? "add" : "remove" });
        }}
      >
        {on ? "On my gift list" : "Add to my gift list"}
      </button>
      {on ? <a href="/list">See the list</a> : null}
    </p>
  );
}
