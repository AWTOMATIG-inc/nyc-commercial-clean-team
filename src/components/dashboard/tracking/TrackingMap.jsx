"use client";

// DEMO ONLY. Draws the simulated crews on a MapLibre map. Loaded with
// next/dynamic (ssr: false) from the tracking page only.
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { HQ } from "@/constant/tracking/demoData";
import { STATUS_META } from "@/lib/tracking/simulation";

const STYLE_URL = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

function hqElement() {
  const el = document.createElement("div");
  el.className =
    "w-9 h-9 rounded-xl bg-[#1d2f64] text-white flex items-center justify-center shadow-lg border-2 border-white text-[10px] font-extrabold font-jetbrains";
  el.textContent = "HQ";
  el.title = HQ.address;
  return el;
}

function crewElement(onClick) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "relative cursor-pointer";
  el.innerHTML = `
    <span data-dot class="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-md border-2 border-white text-[10px] font-extrabold font-jetbrains transition-colors"></span>
    <span data-count class="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-slate-900 border border-slate-300 text-[10px] font-bold flex items-center justify-center shadow-sm"></span>`;
  el.addEventListener("click", (ev) => {
    ev.stopPropagation();
    onClick();
  });
  return el;
}

export default function TrackingMap({ crews, selectedId, focus, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const readyRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  // Create the map once.
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [-73.885, 40.715],
      zoom: 10.6,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    new maplibregl.Marker({ element: hqElement() }).setLngLat(HQ.coords).addTo(map);

    map.on("load", () => {
      map.addSource("crew-routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "crew-routes",
        type: "line",
        source: "crew-routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["get", "selected"], 4, 2.5],
          "line-opacity": ["case", ["get", "selected"], 0.9, 0.45],
          "line-dasharray": [2, 1.5],
        },
      });
      readyRef.current = true;
    });

    const markers = markersRef.current;
    return () => {
      readyRef.current = false;
      Object.values(markers).forEach((m) => m.remove());
      markersRef.current = {};
      map.remove();
    };
  }, []);

  // Move markers and route lines on every tick.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const visible = new Set(crews.map((c) => c.crewId));

    Object.keys(markers).forEach((id) => {
      if (!visible.has(id)) {
        markers[id].remove();
        delete markers[id];
      }
    });

    // Crews parked at the same spot (HQ) get fanned out slightly.
    const atSpot = {};
    crews.forEach((c) => {
      const key = c.state.coords.join(",");
      atSpot[key] = (atSpot[key] || 0) + 1;
    });
    const seen = {};

    crews.forEach((c) => {
      const meta = STATUS_META[c.state.status];
      let marker = markers[c.crewId];
      if (!marker) {
        marker = new maplibregl.Marker({ element: crewElement(() => onSelectRef.current(c.crewId)) });
        marker.setLngLat(c.state.coords).addTo(map);
        markers[c.crewId] = marker;
      }
      const key = c.state.coords.join(",");
      const n = atSpot[key];
      const i = (seen[key] = (seen[key] || 0) + 1) - 1;
      const atHq = key === HQ.coords.join(",");
      const offset = n > 1 || atHq ? [Math.cos((i / n) * 2 * Math.PI) * 26, Math.sin((i / n) * 2 * Math.PI) * 26 - 30] : [0, 0];
      marker.setOffset(offset);
      marker.setLngLat(c.state.coords);

      const el = marker.getElement();
      const dot = el.querySelector("[data-dot]");
      dot.textContent = c.code;
      dot.style.backgroundColor = meta.color;
      dot.style.outline = c.crewId === selectedId ? `3px solid ${meta.color}55` : "none";
      el.querySelector("[data-count]").textContent = String(c.activeMembers);
      el.title = `${c.name}: ${meta.label} (${c.activeMembers} on shift)`;
      el.style.zIndex = c.crewId === selectedId ? "5" : "1";
    });

    if (readyRef.current) {
      map.getSource("crew-routes")?.setData({
        type: "FeatureCollection",
        features: crews
          .filter((c) => c.state.line && c.state.line.length > 1)
          .map((c) => ({
            type: "Feature",
            properties: { color: STATUS_META[c.state.status].color, selected: c.crewId === selectedId },
            geometry: { type: "LineString", coordinates: c.state.line },
          })),
      });
    }
  }, [crews, selectedId]);

  // Fly to a crew when picked from the list.
  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.flyTo({ center: focus.coords, zoom: Math.max(mapRef.current.getZoom(), 12.5), duration: 900 });
  }, [focus]);

  return <div ref={containerRef} className="w-full h-full min-h-[420px]" />;
}
