"use client";
// Every buy link: opens the store in a new tab, marked sponsored when it earns, and sends ONE buy_click event to Vercel Web
// Analytics (site "pika", retailer, placement) so the network's click reports can count PikaCompare on its own.
import { track } from "@vercel/analytics";
import type { ReactNode } from "react";

export default function OutboundLink({
  href,
  retailer,
  placement,
  paid,
  product,
  className,
  children,
}: {
  href: string;
  retailer: string;
  placement: string;
  paid: boolean;
  product?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel={paid ? "sponsored nofollow noopener" : "nofollow noopener"}
      className={className}
      onClick={() => {
        try {
          const region = document.documentElement.getAttribute("data-r") || "us";
          track("buy_click", { site: "pika", retailer, placement, region, product: product ?? "" });
        } catch {
          /* analytics never blocks a click */
        }
      }}
    >
      {children}
    </a>
  );
}
