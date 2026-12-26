"use client";
import { RouteError } from "@/components/route-states";

// Also covers failures in the site header itself, which (site)/error.tsx cannot catch.
export default function Error(props: { error: unknown; retry: () => void }) {
  return <div className="px-4 py-16"><RouteError {...props} /></div>;
}
