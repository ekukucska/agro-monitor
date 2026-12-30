"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import type { Polygon } from "geojson";
import { formatCoordinates } from "@/lib/geometry";
import "leaflet/dist/leaflet.css";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";

const TIMISOARA: L.LatLngTuple = [45.7489, 21.2087];
const outlineStyle = { color: "#15803d", weight: 3 };

const layerToText = (layer: L.Polygon) =>
  formatCoordinates(layer.toGeoJSON().geometry as Polygon);

type Props = {
  polygon: Polygon | null;
  // Called with the coordinates text after drawing. Without it the map is
  // read-only.
  onChange?: (text: string) => void;
};

export default function LeafletMap({ polygon, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.Polygon | null>(null);
  const editable = Boolean(onChange);
  const reportChange = useEffectEvent((text: string) => onChange?.(text));

  // Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current!).setView(TIMISOARA, 13);
    mapRef.current = map;

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    if (editable) {
      map.pm.setGlobalOptions({
        allowSelfIntersection: false,
        removeLayerBelowMinVertexCount: false,
      });
      map.pm.setPathOptions(outlineStyle);
      map.pm.addControls({
        position: "topleft",
        drawMarker: false,
        drawCircleMarker: false,
        drawPolyline: false,
        drawRectangle: false,
        drawCircle: false,
        drawText: false,
        dragMode: false,
        cutPolygon: false,
        rotateMode: false,
      });

      map.on("pm:create", (event) => {
        layerRef.current?.remove(); // a field has only one outline
        const layer = event.layer as L.Polygon;
        layerRef.current = layer;
        layer.on("pm:edit", () => reportChange(layerToText(layer)));
        reportChange(layerToText(layer));
      });
      map.on("pm:remove", () => {
        layerRef.current = null;
        reportChange("");
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [editable]);

  // Show the polygon on the map when it was not drawn there.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const shown = layerRef.current ? layerToText(layerRef.current) : "";
    if (shown === (polygon ? formatCoordinates(polygon) : "")) return;

    if (editable) map.pm.disableGlobalEditMode();
    layerRef.current?.remove();
    layerRef.current = null;
    if (!polygon) return;

    const corners = L.GeoJSON.coordsToLatLngs(polygon.coordinates[0]);
    const layer = L.polygon(corners as L.LatLng[], outlineStyle).addTo(map);
    layer.on("pm:edit", () => reportChange(layerToText(layer)));
    layerRef.current = layer;
    map.fitBounds(layer.getBounds(), { maxZoom: 17, animate: false });
  }, [polygon, editable]);

  return (
    // "isolate" keeps Leaflet's high z-index values inside the map.
    <div
      ref={containerRef}
      role="region"
      aria-label="Field map"
      className="isolate h-96 rounded border border-gray-300"
    />
  );
}
