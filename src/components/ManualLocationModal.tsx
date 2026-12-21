import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Compass,
  Layers,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { searchLocationPlacesCommand } from "../services/tauriBridge";
import {
  formatHeadingCardinal,
  type FrameGpsOverride,
  type GeocodingSearchResult,
  type ImageItem,
  type MapStyleId,
  parseCoordinatePairInput,
} from "../types/exif";
import { FrameRangeSelector } from "./FrameRangeSelector";
import { LocationMapPicker } from "./LocationMapPicker";

interface ManualLocationModalProps {
  isOpen: boolean;
  targetFrame: ImageItem | null;
  targetRollFrames: ImageItem[];
  selectedFrameIds: string[];
  mapStyle: MapStyleId;
  hasCartoApiKey: boolean;
  cartoKeyVersion?: number;
  onClose: () => void;
  onApplyToFrame: (framePath: string, gps: FrameGpsOverride) => void;
  onApplyToSelectedFrames: (gps: FrameGpsOverride) => void;
  onApplyToRange: (
    startIdx: number,
    endIdx: number,
    gps: FrameGpsOverride
  ) => void;
}

function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function formatCoordInput(value: number): string {
  return roundCoord(value).toFixed(6);
}

export const ManualLocationModal: React.FC<ManualLocationModalProps> = ({
  isOpen,
  targetFrame,
  targetRollFrames,
  selectedFrameIds,
  mapStyle,
  hasCartoApiKey,
  cartoKeyVersion = 0,
  onClose,
  onApplyToFrame,
  onApplyToSelectedFrames,
  onApplyToRange,
}) => {
  const { t, i18n } = useTranslation();

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodingSearchResult[]>(
    []
  );
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const [headingInput, setHeadingInput] = useState("");
  const [locationName, setLocationName] = useState("");
  const [region, setRegion] = useState("");
  const [flyToKey, setFlyToKey] = useState(0);
  const [isRangePickerOpen, setIsRangePickerOpen] = useState(false);

  const requestIdRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const targetIdx = useMemo(() => {
    if (!targetFrame) return -1;
    return targetRollFrames.findIndex((f) => f.path === targetFrame.path);
  }, [targetFrame, targetRollFrames]);

  const initialMapCenter = useMemo<[number, number] | undefined>(() => {
    if (!targetFrame) return undefined;
    if (targetFrame.gpsOverride) {
      return [
        targetFrame.gpsOverride.latitude,
        targetFrame.gpsOverride.longitude,
      ];
    }
    let bestDist = Number.POSITIVE_INFINITY;
    let bestCenter: [number, number] | undefined;
    targetRollFrames.forEach((frame, idx) => {
      if (!frame.gpsOverride) return;
      const dist = targetIdx >= 0 ? Math.abs(idx - targetIdx) : idx;
      if (dist < bestDist) {
        bestDist = dist;
        bestCenter = [frame.gpsOverride.latitude, frame.gpsOverride.longitude];
      }
    });
    return bestCenter;
  }, [targetFrame, targetRollFrames, targetIdx]);

  useEffect(() => {
    if (!isOpen || !targetFrame) return;

    requestIdRef.current += 1;
    if (debounceTimerRef.current != null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    setQuery("");
    setSearchResults([]);
    setIsSearching(false);
    setSearchError(null);
    setHasSearched(false);
    setIsDropdownOpen(false);
    setIsRangePickerOpen(false);

    if (targetFrame.gpsOverride) {
      const gps = targetFrame.gpsOverride;
      const lat = roundCoord(gps.latitude);
      const lng = roundCoord(gps.longitude);
      setLatitude(lat);
      setLongitude(lng);
      setLatInput(formatCoordInput(lat));
      setLngInput(formatCoordInput(lng));
      if (gps.headingDeg != null && Number.isFinite(gps.headingDeg)) {
        const h = ((Math.round(gps.headingDeg) % 360) + 360) % 360;
        setHeadingDeg(h);
        setHeadingInput(String(h));
      } else {
        setHeadingDeg(null);
        setHeadingInput("");
      }
      setLocationName(gps.locationName ?? "");
      setRegion(gps.region ?? "");
    } else {
      setLatitude(null);
      setLongitude(null);
      setLatInput("");
      setLngInput("");
      setHeadingDeg(null);
      setHeadingInput("");
      setLocationName("");
      setRegion("");
    }
    setFlyToKey((k) => k + 1);
  }, [isOpen, targetFrame]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else if (isRangePickerOpen) {
          setIsRangePickerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isDropdownOpen, isRangePickerOpen, onClose]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [isDropdownOpen]);

  const executeSearch = useCallback(
    async (rawQuery: string, isExplicitSubmit: boolean) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        setSearchResults([]);
        setSearchError(null);
        setHasSearched(false);
        setIsDropdownOpen(false);
        setIsSearching(false);
        return;
      }

      const coordPair = parseCoordinatePairInput(trimmed);
      if (coordPair) {
        if (isExplicitSubmit) {
          setLatitude(coordPair.latitude);
          setLongitude(coordPair.longitude);
          setLatInput(formatCoordInput(coordPair.latitude));
          setLngInput(formatCoordInput(coordPair.longitude));
          setFlyToKey((k) => k + 1);
          setSearchResults([]);
          setSearchError(null);
          setHasSearched(false);
          setIsDropdownOpen(false);
        }
        return;
      }

      const reqId = ++requestIdRef.current;
      setIsSearching(true);
      setSearchError(null);
      setIsDropdownOpen(true);

      try {
        const res = await searchLocationPlacesCommand(trimmed, i18n.language);
        if (reqId !== requestIdRef.current) return;
        setSearchResults(res);
        setHasSearched(true);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        const msg = String(err);
        setSearchResults([]);
        setHasSearched(true);
        setSearchError(
          msg.includes("GEOCODE_OFFLINE")
            ? t("manualLocationModal.searchOfflineError")
            : t("manualLocationModal.searchOfflineError")
        );
      } finally {
        if (reqId === requestIdRef.current) {
          setIsSearching(false);
        }
      }
    },
    [i18n.language, t]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current != null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  if (!isOpen || !targetFrame) return null;

  const hasMultiSelection = selectedFrameIds.length > 1;
  const hasAdjacentOption = targetRollFrames.length > 1;

  const hasValidCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const hasAnyCoordText = latInput.trim() !== "" || lngInput.trim() !== "";
  const parsedLat = Number(latInput.trim());
  const parsedLng = Number(lngInput.trim());
  const isCoordTextInvalid =
    hasAnyCoordText &&
    (latInput.trim() === "" ||
      lngInput.trim() === "" ||
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180);

  const canApply = Boolean(hasValidCoords && !isCoordTextInvalid);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setSearchError(null);
    if (debounceTimerRef.current != null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (!val.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      setIsDropdownOpen(false);
      setIsSearching(false);
      return;
    }
    if (parseCoordinatePairInput(val)) {
      setSearchResults([]);
      setHasSearched(false);
      setIsDropdownOpen(false);
      return;
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void executeSearch(val, false);
    }, 600);
  };

  const handleSelectSearchResult = (item: GeocodingSearchResult) => {
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setLatInput(formatCoordInput(item.latitude));
    setLngInput(formatCoordInput(item.longitude));
    setLocationName(item.shortName);
    setRegion(item.region);
    setQuery(item.shortName);
    setIsDropdownOpen(false);
    setSearchError(null);
    setFlyToKey((k) => k + 1);
  };

  const handleMapCoordinatesChange = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setLatInput(formatCoordInput(lat));
    setLngInput(formatCoordInput(lng));
  };

  const handleLatInputChange = (val: string) => {
    setLatInput(val);
    const num = Number(val.trim());
    if (val.trim() === "") {
      setLatitude(null);
      return;
    }
    if (Number.isFinite(num) && num >= -90 && num <= 90) {
      setLatitude(roundCoord(num));
      setFlyToKey((k) => k + 1);
    }
  };

  const handleLngInputChange = (val: string) => {
    setLngInput(val);
    const num = Number(val.trim());
    if (val.trim() === "") {
      setLongitude(null);
      return;
    }
    if (Number.isFinite(num) && num >= -180 && num <= 180) {
      setLongitude(roundCoord(num));
      setFlyToKey((k) => k + 1);
    }
  };

  const handleHeadingInputChange = (val: string) => {
    setHeadingInput(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setHeadingDeg(null);
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      const normalized = ((Math.round(num) % 360) + 360) % 360;
      setHeadingDeg(normalized);
    }
  };

  const buildFinalGpsOverride = (): FrameGpsOverride | null => {
    if (!canApply || latitude == null || longitude == null) return null;
    const cleanName = locationName.trim();
    const cleanRegion = region.trim();
    return {
      latitude,
      longitude,
      headingDeg,
      locationName: cleanName || null,
      region: cleanRegion || null,
    };
  };

  return (
    <div
      data-testid="manual-location-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#8B7355]/25 dark:border-white/[0.09] bg-white dark:bg-[#161310] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="shrink-0 py-2.5 px-4 border-b border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#8C5A1E] dark:text-amber-400 shrink-0" />
            <h2 className="text-xs font-semibold text-[#2C2218] dark:text-[#F4EFE6] truncate">
              {t("manualLocationModal.title")}
            </h2>
            <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] font-mono bg-[#EFE8DC] dark:bg-[#1D1915] text-[#6E563D] dark:text-[#A89C8E] truncate">
              {targetFrame.fileName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("aiLocationModal.cancel")}
            className="p-1 rounded-lg text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-xs">
          {/* Nominatim Place Search Bar */}
          <div ref={searchBoxRef} className="relative z-30">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (debounceTimerRef.current != null) {
                  window.clearTimeout(debounceTimerRef.current);
                  debounceTimerRef.current = null;
                }
                void executeSearch(query, true);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[#8B7355] dark:text-[#8E8173] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-testid="manual-location-search-input"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  onFocus={() => {
                    if (searchResults.length > 0 || searchError) {
                      setIsDropdownOpen(true);
                    }
                  }}
                  placeholder={t("manualLocationModal.searchPlaceholder")}
                  className="w-full pl-8 pr-7 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915] border border-[#8B7355]/25 dark:border-[#2C2621] text-xs text-[#2C2218] dark:text-[#F4EFE6] placeholder:text-[#8B7355]/70 dark:placeholder:text-[#786D61] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => handleQueryChange("")}
                    aria-label={t("inspector.clearGpsBtn")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[#EFE8DC] dark:hover:bg-[#2A231E] text-[#8B7355] dark:text-[#A89C8E]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                data-testid="manual-location-search-btn"
                disabled={isSearching || !query.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                {isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C5A1E] dark:text-amber-400" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                )}
                <span>{t("manualLocationModal.searchBtn")}</span>
              </button>
            </form>

            {isDropdownOpen && (
              <div
                data-testid="manual-location-search-results"
                className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-[#8B7355]/25 dark:border-white/10 bg-white dark:bg-[#1D1915] shadow-2xl overflow-hidden max-h-56 overflow-y-auto"
              >
                {isSearching ? (
                  <div className="px-3 py-3 flex items-center gap-2 text-[0.6875rem] text-[#6E563D] dark:text-[#A89C8E]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                    <span>{t("manualLocationModal.searching")}</span>
                  </div>
                ) : searchError ? (
                  <div className="px-3 py-2.5 text-[0.6875rem] text-[#7A4B14] dark:text-amber-200 bg-amber-500/[0.08]">
                    {searchError}
                  </div>
                ) : hasSearched && searchResults.length === 0 ? (
                  <div className="px-3 py-2.5 text-[0.6875rem] text-[#8B7355] dark:text-[#A89C8E]">
                    {t("manualLocationModal.noResults")}
                  </div>
                ) : (
                  searchResults.map((item, idx) => (
                    <button
                      key={`${item.latitude}-${item.longitude}-${idx}`}
                      type="button"
                      onClick={() => handleSelectSearchResult(item)}
                      className="w-full px-3 py-2 text-left hover:bg-[#FAF7F2] dark:hover:bg-[#25201B] border-b last:border-b-0 border-[#8B7355]/10 dark:border-white/[0.05] flex items-start gap-2 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#2C2218] dark:text-[#F4EFE6] truncate">
                          {item.shortName}
                        </div>
                        <div className="text-[0.625rem] text-[#6E563D] dark:text-[#A89C8E] truncate">
                          {item.displayName}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Interactive Leaflet Map */}
          <div className="space-y-1.5">
            <LocationMapPicker
              latitude={latitude}
              longitude={longitude}
              headingDeg={headingDeg}
              mapStyle={mapStyle}
              hasCartoApiKey={hasCartoApiKey}
              cartoKeyVersion={cartoKeyVersion}
              initialCenter={initialMapCenter}
              flyToKey={flyToKey}
              heightClass="h-[15rem]"
              onChangeCoordinates={handleMapCoordinatesChange}
            />
            <p className="text-[0.625rem] text-[#8B7355] dark:text-[#8E8173]">
              {hasValidCoords
                ? t("locationMap.dragHint")
                : t("manualLocationModal.pickLocationHint")}
            </p>
          </div>

          {/* Editable Location Details Card */}
          <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#1D1915]/90 border border-[#8B7355]/20 dark:border-[#2C2621] p-3 space-y-2.5">
            <div>
              <label className="block text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] mb-1">
                {t("manualLocationModal.locationNameLabel")}
              </label>
              <input
                type="text"
                data-testid="manual-location-name-input"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder={t("manualLocationModal.locationNamePlaceholder")}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] text-xs text-[#2C2218] dark:text-[#F4EFE6] placeholder:text-[#8B7355]/60 dark:placeholder:text-[#786D61] focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] mb-1">
                  {t("locationMap.latLabel")}
                </span>
                <input
                  type="number"
                  step="0.000001"
                  min={-90}
                  max={90}
                  data-testid="manual-location-lat-input"
                  value={latInput}
                  onChange={(e) => handleLatInputChange(e.target.value)}
                  placeholder="22.281900"
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </label>

              <label className="block">
                <span className="block text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61] mb-1">
                  {t("locationMap.lngLabel")}
                </span>
                <input
                  type="number"
                  step="0.000001"
                  min={-180}
                  max={180}
                  data-testid="manual-location-lng-input"
                  value={lngInput}
                  onChange={(e) => handleLngInputChange(e.target.value)}
                  placeholder="114.158500"
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </label>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[0.625rem] uppercase tracking-wider text-[#8B7355] dark:text-[#786D61]">
                    {t("aiLocationModal.headingLabel")}
                  </span>
                  {headingDeg != null && (
                    <span className="font-mono text-[0.625rem] text-[#8C5A1E] dark:text-amber-300 tabular-nums">
                      {formatHeadingCardinal(headingDeg)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <div className="relative flex-1 min-w-0">
                    <Compass className="w-3 h-3 text-[#8C5A1E] dark:text-amber-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      step="1"
                      min={0}
                      max={359}
                      data-testid="manual-location-heading-input"
                      value={headingInput}
                      onChange={(e) => handleHeadingInputChange(e.target.value)}
                      placeholder={t("aiLocationModal.headingPlaceholder")}
                      className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-white dark:bg-[#161310] border border-[#8B7355]/20 dark:border-[#2C2621] font-mono text-[0.6875rem] font-semibold text-[#2C2218] dark:text-[#F4EFE6] tabular-nums focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  {headingInput !== "" && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeadingInput("");
                        setHeadingDeg(null);
                      }}
                      title={t("aiLocationModal.headingClearTooltip")}
                      aria-label={t("aiLocationModal.headingClearTooltip")}
                      className="p-1.5 rounded-lg hover:bg-[#EFE8DC] dark:hover:bg-[#25201B] text-[#8B7355] hover:text-[#2C2218] dark:text-[#A89C8E] dark:hover:text-[#F4EFE6] transition-colors shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isCoordTextInvalid && (
              <p className="text-[0.625rem] text-rose-600 dark:text-rose-400">
                {t("locationMap.invalidCoords")}
              </p>
            )}
          </div>
        </div>

        {/* Inline Expandable Range Slider Selector */}
        {isRangePickerOpen && canApply && (
          <FrameRangeSelector
            frames={targetRollFrames}
            anchorIndex={targetIdx >= 0 ? targetIdx : 0}
            onCancel={() => setIsRangePickerOpen(false)}
            onConfirmRange={(startIdx, endIdx) => {
              const gps = buildFinalGpsOverride();
              if (!gps) return;
              onApplyToRange(startIdx, endIdx, gps);
            }}
          />
        )}

        {/* Footer Actions */}
        <div className="shrink-0 px-4 py-3 border-t border-[#8B7355]/15 dark:border-[#2C2621] bg-[#FAF7F2] dark:bg-[#120F0D] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5C4934] dark:text-[#A89C8E] hover:bg-[#EFE8DC] dark:hover:bg-[#1D1915] transition-colors"
          >
            {t("aiLocationModal.cancel")}
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasMultiSelection ? (
              <button
                type="button"
                data-testid="manual-apply-selected-btn"
                disabled={!canApply}
                onClick={() => {
                  const gps = buildFinalGpsOverride();
                  if (gps) onApplyToSelectedFrames(gps);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <Check className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                <span>
                  {t("aiLocationModal.applyToSelected", {
                    count: selectedFrameIds.length,
                  })}
                </span>
              </button>
            ) : (
              hasAdjacentOption && (
                <button
                  type="button"
                  data-testid="manual-apply-adjacent-btn"
                  disabled={!canApply}
                  onClick={() => setIsRangePickerOpen((open) => !open)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                    isRangePickerOpen
                      ? "bg-amber-500/20 text-[#7A4B14] dark:text-amber-200 ring-1 ring-amber-500/40"
                      : "bg-[#EFE8DC] dark:bg-[#25201B] hover:bg-[#E5D9C6] dark:hover:bg-[#302922] text-[#2C2218] dark:text-[#F4EFE6]"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-amber-400" />
                  <span>{t("aiLocationModal.applyToAdjacentToggle")}</span>
                </button>
              )
            )}

            <button
              type="button"
              data-testid="manual-apply-frame-btn"
              disabled={!canApply}
              onClick={() => {
                const gps = buildFinalGpsOverride();
                if (gps) onApplyToFrame(targetFrame.path, gps);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t("aiLocationModal.applyToThisFrame")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
