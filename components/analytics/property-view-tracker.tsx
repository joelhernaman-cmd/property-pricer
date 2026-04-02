"use client";

import { useEffect, useRef } from "react";

type PropertyViewTrackerProps = {
  propertyId: string;
};

export function PropertyViewTracker({ propertyId }: PropertyViewTrackerProps) {
  const hasTrackedRef = useRef(false);

  useEffect(() => {
    if (hasTrackedRef.current) {
      return;
    }

    hasTrackedRef.current = true;

    void fetch("/api/analytics", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        eventType: "property_view",
        propertyId,
      }),
      keepalive: true,
    }).catch(() => {
      return;
    });
  }, [propertyId]);

  return null;
}
