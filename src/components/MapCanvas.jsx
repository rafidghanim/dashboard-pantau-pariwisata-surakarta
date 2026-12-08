import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import L from "leaflet";

const SURAKARTA_CENTER = [-7.568, 110.825];
const SURAKARTA_BOUNDS = [
  [-7.61, 110.78],
  [-7.52, 110.89],
];

const STANDARD_TILES = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: "&copy; OpenStreetMap contributors",
};

const TOPO_TILES = {
  url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  attribution: "&copy; OpenTopoMap contributors",
};

export const MapCanvas = forwardRef(function MapCanvas(
  { points, selectedId, onSelect, onClear, satellite, onOpenDetail },
  ref
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const popupRef = useRef(null);
  const callbacksRef = useRef({ onSelect, onClear, onOpenDetail });

  callbacksRef.current = { onSelect, onClear, onOpenDetail };

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => mapRef.current?.zoomIn(),
      zoomOut: () => mapRef.current?.zoomOut(),
      reset: () => mapRef.current?.fitBounds(SURAKARTA_BOUNDS, { padding: [20, 20] }),
      focusOn: (point) => {
        if (!mapRef.current || !point) return;
        mapRef.current.flyTo([point.latitude, point.longitude], 14, {
          animate: true,
          duration: 0.7,
        });
      },
    }),
    []
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SURAKARTA_CENTER,
      zoom: 12,
      minZoom: 9,
      maxZoom: 16,
      scrollWheelZoom: true,
      zoomControl: false,
    });

    map.on("click", () => {
      callbacksRef.current.onClear?.();
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    // Ensure proper sizing after mount/layout
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 60);

    return () => {
      window.clearTimeout(resizeTimer);
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Swap OpenStreetMap / OpenTopoMap tile layer when `satellite` toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const spec = satellite ? TOPO_TILES : STANDARD_TILES;
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: 17,
    }).addTo(map);
  }, [satellite]);

  // Render CircleMarkers matching `Tourism-Intelligence/frontend/components/map-canvas.tsx`
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    points.forEach((point) => {
      const isSelected = selectedId === point.id;
      const fillColor = isSelected
        ? "#0b5256"
        : point.intensity === "high"
        ? "#0e6e73"
        : point.intensity === "medium"
        ? "#168c8d"
        : "#6aa9a3";

      const marker = L.circleMarker([point.latitude, point.longitude], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? "#f2b84b" : "#ffffff",
        weight: isSelected ? 4 : 2,
        fillColor,
        fillOpacity: 0.95,
      });

      marker.on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        callbacksRef.current.onSelect?.(point.id);
      });

      marker.on("mouseover", () => {
        marker.setStyle({ weight: isSelected ? 5 : 4 });
      });

      marker.on("mouseout", () => {
        marker.setStyle({ weight: isSelected ? 4 : 2 });
      });

      marker.addTo(layer);
    });
  }, [points, selectedId]);

  // Open imperative LeafletPopup for selected marker or list item
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    popupRef.current?.remove();
    popupRef.current = null;

    const point = points.find((item) => item.id === selectedId);
    if (!point) return;

    let disposed = false;

    const openPopup = () => {
      if (disposed || !mapRef.current) return;
      popupRef.current?.remove();

      const intensityLabel =
        point.intensity === "high"
          ? "Tinggi"
          : point.intensity === "medium"
          ? "Sedang"
          : "Rendah";

      const content = document.createElement("div");
      content.className = "destination-compact-info";

      const heading = document.createElement("div");
      heading.className = "destination-compact-heading";

      const title = document.createElement("h3");
      title.textContent = point.name;

      const badge = document.createElement("span");
      badge.className = `destination-intensity ${point.intensity}`;
      badge.textContent = intensityLabel;

      heading.append(title, badge);

      const stat = document.createElement("div");
      stat.className = "destination-compact-stat";
      const label = document.createElement("span");
      label.textContent = "Kunjungan";
      const value = document.createElement("strong");
      value.textContent = new Intl.NumberFormat("id-ID").format(point.visits);
      stat.append(label, value);

      const detail = document.createElement("button");
      detail.className = "destination-detail-button";
      detail.type = "button";
      detail.textContent = "Lihat detail";
      detail.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacksRef.current.onOpenDetail?.();
      });

      content.append(heading, stat, detail);

      popupRef.current = L.popup({
        minWidth: 220,
        maxWidth: 270,
        autoPan: true,
        autoPanPadding: [24, 24],
      })
        .setLatLng([point.latitude, point.longitude])
        .setContent(content)
        .openOn(map);
    };

    const frame = requestAnimationFrame(openPopup);
    map.once("moveend", openPopup);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      map.off("moveend", openPopup);
      popupRef.current?.remove();
      popupRef.current = null;
    };
  }, [points, selectedId]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Peta interaktif sebaran kunjungan Kota Surakarta"
    />
  );
});
