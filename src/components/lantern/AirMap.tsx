import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

const AMBER = "#e0a24a";
const SIGNAL = "#6fbfa4";
const MUTED = "#93a399";

export type MapPoint = {
  id: string;
  lat: number;
  lon: number;
  label: string;
  hot: boolean;
};

type Props = {
  points: MapPoint[];
  selected: string | null;
  onSelect: (id: string) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
};

export function AirMap({ points, selected, onSelect, center, zoom = 9, className = "h-64" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const fitted = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const centerRef = useRef(center);
  centerRef.current = center;

  useEffect(() => {
    let dead = false;
    const el = host.current;
    if (!el) return;

    void (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !host.current) return;
      const start = centerRef.current ?? [28, -90];
      const map = L.map(host.current, {
        zoomControl: false,
        attributionControl: true,
        minZoom: 2,
        worldCopyJump: true,
      }).setView(start, centerRef.current ? zoom : 3);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      const fix = () => map.invalidateSize();
      requestAnimationFrame(fix);
      window.setTimeout(fix, 250);
      paint(L);
    })();

    const watch = new ResizeObserver(() => mapRef.current?.invalidateSize());
    watch.observe(el);

    return () => {
      dead = true;
      watch.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      fitted.current = false;
    };
    // mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !center) return;
    mapRef.current.setView(center, zoom, { animate: false });
    mapRef.current.invalidateSize();
  }, [center?.[0], center?.[1], zoom]);

  useEffect(() => {
    void import("leaflet").then((mod) => {
      if (!mapRef.current || !layerRef.current) return;
      paint(mod.default);
    });
  });

  function paint(L: typeof import("leaflet")) {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    const here = centerRef.current;
    if (here) {
      L.circleMarker(here, {
        radius: 7,
        color: AMBER,
        weight: 2,
        fillColor: AMBER,
        fillOpacity: 0.2,
      })
        .bindTooltip("Watch point", { direction: "top", opacity: 0.95 })
        .addTo(layer);
    }
    for (const point of pointsRef.current) {
      const active = point.id === selectedRef.current;
      const marker = L.circleMarker([point.lat, point.lon], {
        radius: active ? 8 : point.hot ? 5 : 4,
        color: active || point.hot ? AMBER : MUTED,
        weight: active ? 2 : 1,
        fillColor: point.hot ? SIGNAL : MUTED,
        fillOpacity: 0.9,
      });
      marker.on("click", () => onSelectRef.current(point.id));
      marker.bindTooltip(point.label, { direction: "top", opacity: 0.95 });
      marker.addTo(layer);
    }
    if (!here && !fitted.current && pointsRef.current.length > 0) {
      const bounds = L.latLngBounds(pointsRef.current.map((point) => [point.lat, point.lon]));
      map.fitBounds(bounds.pad(0.25), { maxZoom: 5, animate: false });
      fitted.current = true;
    }
  }

  return <div ref={host} className={`lantern-map w-full ${className}`} />;
}
