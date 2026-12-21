import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { RefreshCw, WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { fetchCartoTileCommand } from "../services/tauriBridge";
import type { MapStyleId } from "../types/exif";

interface LocationMapPickerProps {
  latitude: number | null;
  longitude: number | null;
  headingDeg: number | null;
  mapStyle?: MapStyleId;
  hasCartoApiKey?: boolean;
  cartoKeyVersion?: number;
  initialCenter?: [number, number];
  flyToKey?: number;
  heightClass?: string;
  onChangeCoordinates: (lat: number, lng: number) => void;
}

function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function normalizeLng(lng: number): number {
  let n = lng;
  while (n > 180) n -= 360;
  while (n < -180) n += 360;
  return roundCoord(n);
}

function clampLat(lat: number): number {
  return roundCoord(Math.max(-90, Math.min(90, lat)));
}

function buildPinIcon(headingDeg: number | null): L.DivIcon {
  const hasHeading =
    typeof headingDeg === "number" && Number.isFinite(headingDeg);
  const normalizedHeading = hasHeading
    ? ((headingDeg % 360) + 360) % 360
    : 0;

  const headingWedge = hasHeading
    ? `<g transform="rotate(${normalizedHeading} 36 36)">
         <path d="M36 36 L20 10 A30 30 0 0 1 52 10 Z" fill="rgba(245, 158, 11, 0.28)" stroke="rgba(217, 119, 6, 0.72)" stroke-width="1.25" />
         <line x1="36" y1="36" x2="36" y2="8" stroke="#d97706" stroke-width="2" stroke-linecap="round" />
         <polygon points="36,3 31.5,11 40.5,11" fill="#d97706" />
       </g>`
    : "";

  const html = `
    <svg width="72" height="72" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;filter:drop-shadow(0 2px 6px rgba(28,18,10,0.38));">
      ${headingWedge}
      <circle cx="36" cy="36" r="10.5" fill="rgba(245, 158, 11, 0.22)" />
      <circle cx="36" cy="36" r="6.5" fill="#f59e0b" stroke="#ffffff" stroke-width="2.25" />
      <circle cx="36" cy="36" r="2" fill="#1c140d" />
    </svg>
  `;

  return L.divIcon({
    className: "perfs-leaflet-pin-icon",
    html,
    iconSize: [72, 72],
    iconAnchor: [36, 36],
  });
}

const TRANSPARENT_TILE_DATA_URL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type CartoTileErrorKind = "key_missing" | "key_invalid" | "transient";

function createCartoProxyTileLayer(
  style: "carto_voyager" | "carto_positron",
  isDisposedRef: { disposed: boolean },
  onTileLoaded: () => void,
  onTileError: (kind: CartoTileErrorKind) => void
): L.GridLayer {
  const retina =
    typeof window !== "undefined" && (window.devicePixelRatio || 1) >= 1.5;

  const CartoLayer = L.GridLayer.extend({
    createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
      const tile = document.createElement("img");
      tile.alt = "";
      tile.setAttribute("role", "presentation");

      const maxTile = 1 << coords.z;
      if (coords.z < 0 || coords.z > 18 || coords.y < 0 || coords.y >= maxTile) {
        tile.src = TRANSPARENT_TILE_DATA_URL;
        window.setTimeout(() => done(undefined, tile), 0);
        return tile;
      }

      const wrappedX = ((coords.x % maxTile) + maxTile) % maxTile;

      fetchCartoTileCommand(style, coords.z, wrappedX, coords.y, retina)
        .then((dataUrl) => {
          if (isDisposedRef.disposed) return;
          tile.onload = () => {
            if (!isDisposedRef.disposed) onTileLoaded();
            done(undefined, tile);
          };
          tile.onerror = () => {
            if (!isDisposedRef.disposed) onTileError("transient");
            done(new Error("CARTO_TILE_DECODE_ERROR"), tile);
          };
          tile.src = dataUrl;
        })
        .catch((err) => {
          if (isDisposedRef.disposed) return;
          const msg = String(err);
          if (msg.includes("CARTO_KEY_MISSING")) {
            onTileError("key_missing");
          } else if (msg.includes("CARTO_KEY_INVALID")) {
            onTileError("key_invalid");
          } else {
            onTileError("transient");
          }
          done(err instanceof Error ? err : new Error(msg), tile);
        });

      return tile;
    },
  });

  return new (CartoLayer as unknown as new (
    opts?: L.TileLayerOptions
  ) => L.GridLayer)({
    maxNativeZoom: 18,
    maxZoom: 20,
    tileSize: 256,
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
  });
}

export const LocationMapPicker: React.FC<LocationMapPickerProps> = ({
  latitude,
  longitude,
  headingDeg,
  mapStyle = "osm",
  hasCartoApiKey = false,
  cartoKeyVersion = 0,
  initialCenter,
  flyToKey = 0,
  heightClass = "h-[13.5rem]",
  onChangeCoordinates,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.GridLayer | null>(null);

  const onChangeRef = useRef(onChangeCoordinates);
  const headingRef = useRef<number | null>(headingDeg);
  const hasPinRef = useRef<boolean>(false);
  const lastFlyToKeyRef = useRef<number>(flyToKey);
  const isDraggingRef = useRef<boolean>(false);

  const loadedTilesRef = useRef<number>(0);
  const consecutiveErrorsRef = useRef<number>(0);
  const [cartoFallbackActive, setCartoFallbackActive] = useState(false);
  const [tilesOffline, setTilesOffline] = useState<boolean>(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  onChangeRef.current = onChangeCoordinates;
  headingRef.current = headingDeg;

  useEffect(() => {
    setCartoFallbackActive(false);
  }, [mapStyle, hasCartoApiKey, cartoKeyVersion]);

  const useCarto =
    (mapStyle === "carto_voyager" || mapStyle === "carto_positron") &&
    hasCartoApiKey &&
    !cartoFallbackActive;

  const hasValidCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const startHasPin = hasValidCoords;
    const startCenter: [number, number] = startHasPin
      ? [latitude, longitude]
      : initialCenter ?? [20, 0];
    const startZoom = startHasPin ? 16 : initialCenter ? 12 : 2;

    const map = L.map(el, {
      center: startCenter,
      zoom: startZoom,
      zoomControl: true,
      attributionControl: false,
      scrollWheelZoom: true,
      worldCopyJump: true,
    });

    L.control.attribution({ prefix: false }).addTo(map);
    mapRef.current = map;

    const ensureMarker = (lat: number, lng: number) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        return markerRef.current;
      }
      const marker = L.marker([lat, lng], {
        draggable: true,
        autoPan: true,
        icon: buildPinIcon(headingRef.current),
      }).addTo(map);

      marker.on("dragstart", () => {
        isDraggingRef.current = true;
      });
      marker.on("drag", () => {
        const pos = marker.getLatLng();
        onChangeRef.current(clampLat(pos.lat), normalizeLng(pos.lng));
      });
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        isDraggingRef.current = false;
        onChangeRef.current(clampLat(pos.lat), normalizeLng(pos.lng));
      });

      markerRef.current = marker;
      return marker;
    };

    if (startHasPin) {
      ensureMarker(latitude, longitude);
      hasPinRef.current = true;
    }

    map.on("click", (e: L.LeafletMouseEvent) => {
      const lat = clampLat(e.latlng.lat);
      const lng = normalizeLng(e.latlng.lng);
      ensureMarker(lat, lng);
      hasPinRef.current = true;
      onChangeRef.current(lat, lng);
    });

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(el);

    const handleOnline = () => {
      loadedTilesRef.current = 0;
      consecutiveErrorsRef.current = 0;
      setTilesOffline(false);
      tileLayerRef.current?.redraw();
    };
    const handleOffline = () => {
      setTilesOffline(true);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
      hasPinRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap basemap tile layer cleanly whenever style, key status, or fallback changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    loadedTilesRef.current = 0;
    consecutiveErrorsRef.current = 0;
    setTilesOffline(
      typeof navigator !== "undefined" ? !navigator.onLine : false
    );

    const handleTileLoad = () => {
      loadedTilesRef.current += 1;
      consecutiveErrorsRef.current = 0;
      setTilesOffline(false);
    };

    const disposedToken = { disposed: false };
    let nextLayer: L.GridLayer;
    if (
      useCarto &&
      (mapStyle === "carto_voyager" || mapStyle === "carto_positron")
    ) {
      nextLayer = createCartoProxyTileLayer(
        mapStyle,
        disposedToken,
        handleTileLoad,
        (kind) => {
          if (kind === "key_missing") {
            setCartoFallbackActive(true);
            return;
          }
          consecutiveErrorsRef.current += 1;
          if (kind === "key_invalid") {
            if (
              loadedTilesRef.current === 0 ||
              consecutiveErrorsRef.current >= 4
            ) {
              setCartoFallbackActive(true);
            }
            return;
          }
          if (
            loadedTilesRef.current === 0 &&
            consecutiveErrorsRef.current >= 4
          ) {
            setCartoFallbackActive(true);
          } else if (consecutiveErrorsRef.current >= 6) {
            setTilesOffline(true);
          }
        }
      );
    } else {
      nextLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxNativeZoom: 19,
        maxZoom: 20,
        attribution: "&copy; OpenStreetMap contributors",
      });
      nextLayer.on("tileload", handleTileLoad);
      nextLayer.on("tileerror", () => {
        consecutiveErrorsRef.current += 1;
        if (loadedTilesRef.current === 0 && consecutiveErrorsRef.current >= 1) {
          setTilesOffline(true);
        }
      });
    }

    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;

    return () => {
      disposedToken.disposed = true;
      if (tileLayerRef.current === nextLayer && mapRef.current) {
        mapRef.current.removeLayer(nextLayer);
        tileLayerRef.current = null;
      }
    };
  }, [mapStyle, useCarto]);

  // Synchronize external coordinate changes to marker & view
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasValidCoords) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      hasPinRef.current = false;
      return;
    }

    if (markerRef.current) {
      if (!isDraggingRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      }
    } else {
      const marker = L.marker([latitude, longitude], {
        draggable: true,
        autoPan: true,
        icon: buildPinIcon(headingRef.current),
      }).addTo(map);

      marker.on("dragstart", () => {
        isDraggingRef.current = true;
      });
      marker.on("drag", () => {
        const pos = marker.getLatLng();
        onChangeRef.current(clampLat(pos.lat), normalizeLng(pos.lng));
      });
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        isDraggingRef.current = false;
        onChangeRef.current(clampLat(pos.lat), normalizeLng(pos.lng));
      });

      markerRef.current = marker;
    }

    const shouldFly =
      flyToKey !== lastFlyToKeyRef.current || !hasPinRef.current;
    lastFlyToKeyRef.current = flyToKey;
    hasPinRef.current = true;

    if (shouldFly && !isDraggingRef.current) {
      const nextZoom = Math.max(map.getZoom(), 15);
      map.setView([latitude, longitude], nextZoom, { animate: true });
    }
  }, [hasValidCoords, latitude, longitude, flyToKey]);

  // Synchronize directional heading wedge SVG icon
  useEffect(() => {
    if (!markerRef.current) return;
    markerRef.current.setIcon(buildPinIcon(headingDeg));
  }, [headingDeg]);

  const handleRetryTiles = () => {
    loadedTilesRef.current = 0;
    consecutiveErrorsRef.current = 0;
    setTilesOffline(false);
    setCartoFallbackActive(false);
    tileLayerRef.current?.redraw();
  };

  return (
    <div
      data-testid="location-map-picker"
      data-map-tile-mode={useCarto ? "carto" : "osm"}
      className={`perfs-leaflet-container relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#8B7355]/20 dark:border-[#2C2621] bg-[#EAE2D6] dark:bg-[#120F0D]`}
    >
      <div ref={containerRef} className="w-full h-full" />

      {tilesOffline && (
        <div
          data-testid="location-map-offline-banner"
          className="pointer-events-auto absolute top-2 right-2 z-[25] max-w-[16rem] rounded-lg bg-[#FAF7F2]/95 dark:bg-[#1A1613]/95 border border-amber-500/35 px-2.5 py-1.5 shadow-md backdrop-blur-sm flex items-center gap-2 text-[0.625rem] text-[#6E4A16] dark:text-amber-200"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
          <span className="leading-snug">{t("locationMap.offlineNotice")}</span>
          <button
            type="button"
            onClick={handleRetryTiles}
            aria-label={t("locationMap.retryTiles")}
            title={t("locationMap.retryTiles")}
            className="p-1 rounded hover:bg-[#EFE8DC] dark:hover:bg-[#2A231E] text-[#8C5A1E] dark:text-amber-300 shrink-0 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
