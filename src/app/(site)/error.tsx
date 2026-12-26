"use client";
import { RouteError } from "@/components/route-states";

export default function Error(props: { error: unknown; retry: () => void }) {
  return <div className="px-4 py-16"><RouteError {...props} /></div>;
}
