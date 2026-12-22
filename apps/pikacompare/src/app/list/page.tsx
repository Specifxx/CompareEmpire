import type { Metadata } from "next";
import GiftList from "@/components/GiftList";
import { catalogue } from "@/lib/data";
import { giftItem } from "@/lib/gift-item";

export const metadata: Metadata = {
  title: "My Pokémon gift list",
  description: "Save Pokémon card gifts and send the list to family, with today's cheapest in-stock price where they live.",
  alternates: { canonical: "/list" },
  robots: { index: false, follow: true },
};

export default function ListPage() {
  return (
    <>
      <h1>My gift list</h1>
      <p className="lede">Save the gifts a fan would love and send the list to family. It stays in this browser until you share it.</p>
      <GiftList items={catalogue().products.map(giftItem)} />
    </>
  );
}
