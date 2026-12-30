"use client";

import dynamic from "next/dynamic";

// Leaflet needs the browser's window object, so it is not loaded on the server.
const FieldMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-96 items-center justify-center rounded border border-gray-300 bg-gray-200">
      Loading map…
    </div>
  ),
});

export default FieldMap;
