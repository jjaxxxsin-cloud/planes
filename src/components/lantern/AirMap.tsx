import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

const AMBER = "#e0a24a";
const SIGNAL = "#6fbfa4";
const MUTED = "#93a399";
const STEEL = "#7aa2c4";
const RANGE_M = 40 * 1852;
const RADAR_TILES = "https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/ridge::USCOMP-N0Q-0/{z}/{x}/{y}.png";

export type MapRing = {
  id: string;
  lat: number;
  lon: number;
  radiusM: number;
  label: string;
  strong: boolean;
};

export type MapSite = {
  id: string;
  lat: number;
  lon: number;
  label: string;
};

export type MapPoint = {
  id: string;
  lat: number;
  lon: number;
  label: string;
  hot: boolean;
  heading?: number | null;
};

type Props = {
  points: MapPoint[];
  selected: string | null;
  onSelect: (id: string) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
  radar?: boolean;
  rings?: MapRing[];
  sites?: MapSite[];
};

function ahead(lat: number, lon: number, heading: number, miles: number): [number, number] {
  const rad = Math.PI / 180;
  const d = miles / 3958.8;
  const h = heading * rad;
  const lat1 = lat * rad;
  const lon1 = lon * rad;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(h));
  const lon2 = lon1 + Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [lat2 / rad, lon2 / rad];
}

export function AirMap({ points, selected, onSelect, center, zoom = 9, className = "h-64", radar = false, rings = [], sites = [] }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const libRef = useRef<typeof import("leaflet") | null>(null);
  const fitted = useRef(false);
  const framed = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const centerRef = useRef(center);
  centerRef.current = center;
  const radarOn = useRef(radar);
  radarOn.current = radar;
  const ringsRef = useRef(rings);
  ringsRef.current = rings;
  const sitesRef = useRef(sites);
  sitesRef.current = sites;
  const radarLayer = useRef<import("leaflet").TileLayer | null>(null);

  function frame(L: typeof import("leaflet"), map: import("leaflet").Map) {
    const here = centerRef.current;
    if (!here) return;
    const size = map.getSize();
    if (size.x < 80 || size.y < 80) return;
    map.setView(here, 8, { animate: false });
    framed.current = true;
  }

  function attachRadar(L: typeof import("leaflet"), map: import("leaflet").Map) {
    if (!radarOn.current) {
      radarLayer.current?.remove();
      radarLayer.current = null;
      return;
    }
    if (radarLayer.current) return;
    radarLayer.current = L.tileLayer(RADAR_TILES, {
      opacity: 0.72,
      maxZoom: 8,
      attribution: "Radar &copy; IEM",
    }).addTo(map);
  }

  function paint(L: typeof import("leaflet")) {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    const here = centerRef.current;
    if (here) {
      L.circle(here, {
        radius: RANGE_M,
        color: AMBER,
        weight: 1,
        opacity: 0.7,
        fillColor: AMBER,
        fillOpacity: 0.04,
        dashArray: "4 7",
        interactive: false,
      }).addTo(layer);
      L.circleMarker(here, {
        radius: 6,
        color: AMBER,
        weight: 2,
        fillColor: AMBER,
        fillOpacity: 0.35,
      })
        .bindTooltip("Watch point", { direction: "top", opacity: 0.95 })
        .addTo(layer);
    }
    for (const ring of ringsRef.current) {
      L.circle([ring.lat, ring.lon], {
        radius: ring.radiusM,
        color: ring.strong ? STEEL : MUTED,
        weight: ring.strong ? 2 : 1,
        opacity: ring.strong ? 0.9 : 0.45,
        fillOpacity: 0,
        dashArray: ring.strong ? undefined : "2 8",
        interactive: false,
      }).addTo(layer);
    }
    for (const site of sitesRef.current) {
      L.circleMarker([site.lat, site.lon], {
        radius: 5,
        color: STEEL,
        weight: 2,
        fillColor: "#101410",
        fillOpacity: 1,
      })
        .bindTooltip(site.label, { direction: "top", opacity: 0.95 })
        .addTo(layer);
    }
    for (const point of pointsRef.current) {
      if (point.heading != null && !Number.isNaN(point.heading)) {
        L.polyline([ [point.lat, point.lon], ahead(point.lat, point.lon, point.heading, 6) ], {
          color: point.hot ? AMBER : MUTED,
          weight: 2,
          opacity: 0.85,
          interactive: false,
        }).addTo(layer);
      }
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
      const bounds = L.latLngBounds(pointsRef.current.map((point) => [point.lat, point.lon] as [number, number]));
      if (bounds.isValid()) {
        map.fitBounds(bounds.pad(0.2), { maxZoom: 6, animate: false });
        fitted.current = true;
      }
    }
  }

  useEffect(() => {
    let dead = false;
    const el = host.current;
    if (!el) return;

    void (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !host.current || mapRef.current) return;
      libRef.current = L;
      const start = centerRef.current ?? ([28, -90] as [number, number]);
      const map = L.map(host.current, {
        zoomControl: false,
        attributionControl: true,
        minZoom: 2,
        maxZoom: 16,
        worldCopyJump: true,
      }).setView(start, centerRef.current ? zoom : 3);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        attribution: "Tiles &copy; Esri",
        maxZoom: 16,
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      const fix = () => {
        if (!mapRef.current) return;
        map.invalidateSize();
        if (centerRef.current && !framed.current) frame(L, map);
      };
      requestAnimationFrame(fix);
      window.setTimeout(fix, 200);
      attachRadar(L, map);
      paint(L);
    })();

    const watch = new ResizeObserver(() => {
      const map = mapRef.current;
      const L = libRef.current;
      if (!map || !L) return;
      map.invalidateSize();
      if (centerRef.current && !framed.current) frame(L, map);
    });
    watch.observe(el);

    return () => {
      dead = true;
      watch.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      radarLayer.current = null;
      libRef.current = null;
      fitted.current = false;
      framed.current = false;
    };
    // mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = libRef.current;
    if (!map || !L || !center) return;
    frame(L, map);
    map.invalidateSize();
  }, [center?.[0], center?.[1]]);

  useEffect(() => {
    const map = mapRef.current;
    const L = libRef.current;
    if (!map || !L) return;
    attachRadar(L, map);
  }, [radar]);

  useEffect(() => {
    const L = libRef.current;
    if (!L || !mapRef.current || !layerRef.current) return;
    paint(L);
  });

  return <div ref={host} className={`lantern-map h-72 w-full ${className}`} />;
}
