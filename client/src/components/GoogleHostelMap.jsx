import { useEffect, useRef, useState } from "react";

const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };
const GEOCODE_CACHE_KEY = "rihavoGoogleGeocodeCacheV1";

let googleMapsLoaderPromise;

function loadGoogleMaps(apiKey) {
  if (!apiKey) {
    return Promise.reject(
      new Error("Google Maps Demo API Key missing hai.")
    );
  }

  if (window.google?.maps?.importLibrary) {
    return Promise.resolve(window.google.maps);
  }
function loadGoogleMaps(apiKey) {
  if (!apiKey) {
    return Promise.reject(
      new Error("Google Maps Demo API Key missing hai.")
    );
  }

  if (window.google?.maps?.importLibrary) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsLoaderPromise) {
    return googleMapsLoaderPromise;
  }

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const callbackName = "__rihavoGoogleMapsCallback";

    window[callbackName] = () => {
      delete window[callbackName];

      if (window.google?.maps?.importLibrary) {
        resolve(window.google.maps);
      } else {
        googleMapsLoaderPromise = null;

        reject(
          new Error("Google Maps importLibrary available nahi hai.")
        );
      }
    };

    const script = document.createElement("script");

    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}` +
      `&v=weekly&loading=async&callback=${callbackName}`;

    script.async = true;
    script.defer = true;

    script.onerror = () => {
      delete window[callbackName];
      googleMapsLoaderPromise = null;

      reject(
        new Error(
          "Google Maps script load nahi hui. Internet aur Demo API Key check karein."
        )
      );
    };

    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}
  if (googleMapsLoaderPromise) {
    return googleMapsLoaderPromise;
  }

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const callbackName = "__rihavoGoogleMapsCallback";

    window[callbackName] = () => {
      delete window[callbackName];

      if (window.google?.maps?.importLibrary) {
        resolve(window.google.maps);
      } else {
        googleMapsLoaderPromise = null;

        reject(
          new Error("Google Maps importLibrary available nahi hai.")
        );
      }
    };

    const script = document.createElement("script");

    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}` +
      `&v=weekly&loading=async&callback=${callbackName}`;

    script.async = true;
    script.defer = true;

    script.onerror = () => {
      delete window[callbackName];
      googleMapsLoaderPromise = null;

      reject(
        new Error(
          "Google Maps script load nahi hui. Internet aur Demo API Key check karein."
        )
      );
    };

    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function parsePosition(value) {
  if (!value) return null;

  // GeoJSON coordinates: [longitude, latitude]
  if (Array.isArray(value) && value.length >= 2) {
    const lng = numberOrNull(value[0]);
    const lat = numberOrNull(value[1]);

    if (
      lat !== null &&
      lng !== null &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    ) {
      return { lat, lng };
    }
  }

  if (typeof value === "object") {
    if (Array.isArray(value.coordinates)) {
      return parsePosition(value.coordinates);
    }

    const lat = numberOrNull(value.lat ?? value.latitude);
    const lng = numberOrNull(
      value.lng ?? value.lon ?? value.longitude
    );

    if (
      lat !== null &&
      lng !== null &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    ) {
      return { lat, lng };
    }
  }

  return null;
}

function getHostelPosition(hostel) {
  const candidates = [
    hostel?.locationCoordinates,
    hostel?.coordinates,
    hostel?.geoLocation,
    hostel?.geo,
    hostel?.location?.coordinates,
    hostel?.location,
    hostel,
  ];

  for (const candidate of candidates) {
    const position = parsePosition(candidate);

    if (position) return position;
  }

  return null;
}

function hostelKey(hostel) {
  return String(
    hostel?._id ||
      hostel?.id ||
      `${hostel?.hostelName || "hostel"}-${hostel?.city || ""}-${hostel?.location || ""}`
  );
}

function getHostelAddress(hostel) {
  const parts = [
    typeof hostel?.location === "string" ? hostel.location : "",
    hostel?.address,
    hostel?.area,
    hostel?.city,
    "Pakistan",
  ].filter(Boolean);

  return [...new Set(parts)].join(", ");
}

function readGeocodeCache() {
  try {
    return JSON.parse(
      localStorage.getItem(GEOCODE_CACHE_KEY) || "{}"
    );
  } catch {
    return {};
  }
}

// Address ko latitude aur longitude mein convert karna
async function geocodeAddress(address, apiKey) {
  const url = new URL(
    `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(
      address
    )}`
  );

  url.searchParams.set("key", apiKey);
  url.searchParams.set("regionCode", "PK");
  url.searchParams.set("languageCode", "en");

  const response = await fetch(url.toString());
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
        `Geocoding request failed (${response.status}).`
    );
  }

  const location = data?.results?.[0]?.location;

  const position = parsePosition({
    lat: location?.latitude,
    lng: location?.longitude,
  });

  if (!position) {
    throw new Error("Is address ki map location nahi mili.");
  }

  return position;
}

function formatDistance(meters) {
  const km = Number(meters || 0) / 1000;

  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

function formatDuration(milliseconds) {
  const totalMinutes = Math.max(
    1,
    Math.round(Number(milliseconds || 0) / 60000)
  );

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours && minutes) return `${hours} hr ${minutes} min`;
  if (hours) return `${hours} hr`;

  return `${minutes} min`;
}

function safeText(value, fallback = "Not available") {
  return value === null || value === undefined || value === ""
    ? fallback
    : String(value);
}

export default function GoogleHostelMap({
  hostels = [],
  onViewHostel,
}) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const librariesRef = useRef(null);

  const markersRef = useRef([]);
  const polylinesRef = useRef([]);
  const infoWindowRef = useRef(null);

  const onViewHostelRef = useRef(onViewHostel);
  const positionsRef = useRef({});

  onViewHostelRef.current = onViewHostel;

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [markerCount, setMarkerCount] = useState(0);

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [hostelSearch, setHostelSearch] = useState("");
  const [travelMode, setTravelMode] = useState("DRIVING");

  const [selectedHostel, setSelectedHostel] = useState(null);
  const [routeResult, setRouteResult] = useState(null);

  const [routeError, setRouteError] = useState("");
  const [geocodeMessage, setGeocodeMessage] = useState("");

  const [routing, setRouting] = useState(false);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const getHostelLabel = (hostel) =>
  `${hostel.hostelName || "Hostel"} - ${
    hostel.city || hostel.location || ""
  }`;

const handleHostelSearch = (value) => {
  setHostelSearch(value);
  setRouteResult(null);
  setRouteError("");

  const matchedHostel = hostels.find(
    (hostel) => getHostelLabel(hostel) === value
  );

  setSelectedHostel(matchedHostel || null);

  if (matchedHostel) {
    const position =
      positionsRef.current[hostelKey(matchedHostel)] ||
      getHostelPosition(matchedHostel);

    if (position && mapRef.current) {
      mapRef.current.panTo(position);
      mapRef.current.setZoom(15);
    }
  }
};

  const mapId =
    import.meta.env.VITE_GOOGLE_MAP_ID || "DEMO_MAP_ID";

  // --------------------------------
  // 1. GOOGLE MAP INITIALIZE
  // --------------------------------

  useEffect(() => {
    let cancelled = false;

    if (!apiKey) {
      setMapError(
        "VITE_GOOGLE_MAPS_API_KEY .env file mein nahi mili."
      );

      return undefined;
    }

    setMapReady(false);

    async function initializeMap() {
      try {
        await loadGoogleMaps(apiKey);

        const [{ Map }, { AdvancedMarkerElement }] =
          await Promise.all([
            window.google.maps.importLibrary("maps"),
            window.google.maps.importLibrary("marker"),
          ]);

        if (cancelled || !mapElementRef.current) return;

        const map = new Map(mapElementRef.current, {
          center: DEFAULT_CENTER,
          zoom: 11,
          mapId,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
        });

        mapRef.current = map;

        librariesRef.current = {
          Map,
          AdvancedMarkerElement,
        };

        infoWindowRef.current =
          new window.google.maps.InfoWindow();

        setMapReady(true);
        setMapError("");
      } catch (error) {
        if (!cancelled) {
          setMapError(
            error.message || "Google Map initialize nahi ho saka."
          );
        }
      }
    }

    initializeMap();

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => {
        marker.map = null;
      });

      markersRef.current = [];

      polylinesRef.current.forEach((polyline) => {
        polyline.setMap(null);
      });

      polylinesRef.current = [];

      mapRef.current = null;
    };
  }, [apiKey, mapId]);

  // --------------------------------
  // 2. HOSTEL MARKERS
  // --------------------------------

  useEffect(() => {
    let cancelled = false;

    async function placeHostelMarkers() {
      if (
        !mapReady ||
        !mapRef.current ||
        !librariesRef.current
      ) {
        return;
      }

      markersRef.current.forEach((marker) => {
        marker.map = null;
      });

      markersRef.current = [];

      infoWindowRef.current?.close();

      const cache = readGeocodeCache();
      const resolvedPositions = {};

      let approximateCount = 0;
      let failedCount = 0;

      const bounds = new window.google.maps.LatLngBounds();

      for (const hostel of hostels) {
        if (cancelled) return;

        const key = hostelKey(hostel);

        // Pehle saved coordinates check karein
        let position = getHostelPosition(hostel);

        // Coordinates na hon to address se location find karein
        if (!position) {
          const address = getHostelAddress(hostel);
          const cacheKey = address.toLowerCase();

          if (cache[cacheKey]) {
            position = parsePosition(cache[cacheKey]);
          } else if (address) {
            try {
              position = await geocodeAddress(address, apiKey);

              cache[cacheKey] = position;
              approximateCount += 1;
            } catch (error) {
              failedCount += 1;

              console.warn(
                `${hostel?.hostelName || "Hostel"} geocode nahi hua:`,
                error.message
              );
            }
          }
        }

        if (!position) continue;

        resolvedPositions[key] = position;

        const marker =
          new librariesRef.current.AdvancedMarkerElement({
            map: mapRef.current,
            position,
            title: safeText(
              hostel?.hostelName,
              "Student Hostel"
            ),
            gmpClickable: true,
          });

        marker.addEventListener("gmp-click", () => {
          setSelectedHostel(hostel);
          setHostelSearch(getHostelLabel(hostel));
          setRouteResult(null);
          setRouteError("");

          const card = document.createElement("div");

          card.style.maxWidth = "230px";
          card.style.padding = "4px";

          const title = document.createElement("strong");

          title.textContent = safeText(
            hostel?.hostelName,
            "Student Hostel"
          );

          title.style.display = "block";
          title.style.marginBottom = "6px";

          const addressText = document.createElement("div");

          addressText.textContent =
            getHostelAddress(hostel) || "Address not available";

          addressText.style.fontSize = "12px";
          addressText.style.marginBottom = "6px";

          const rent = document.createElement("div");

          rent.textContent = `Monthly rent: PKR ${Number(
            hostel?.monthlyRent || 0
          ).toLocaleString()}`;

          rent.style.fontSize = "12px";
          rent.style.marginBottom = "8px";

          const viewButton = document.createElement("button");

          viewButton.type = "button";
          viewButton.textContent = "View Hostel Details";

          viewButton.style.cssText =
            "border:0;border-radius:6px;padding:7px 10px;background:#0f766e;color:white;font-weight:700;cursor:pointer;";

          viewButton.addEventListener("click", () => {
            onViewHostelRef.current?.(hostel);
          });

          card.append(title, addressText, rent, viewButton);

          infoWindowRef.current?.setContent(card);

          infoWindowRef.current?.open({
            map: mapRef.current,
            anchor: marker,
          });
        });

        markersRef.current.push(marker);
        bounds.extend(position);
      }

      if (cancelled) return;

      positionsRef.current = resolvedPositions;

      setMarkerCount(markersRef.current.length);

      setSelectedHostel((previous) => {
        if (!previous) return previous;

        const stillExists = hostels.some(
          (item) => hostelKey(item) === hostelKey(previous)
        );

        return stillExists ? previous : null;
      });

      try {
        localStorage.setItem(
          GEOCODE_CACHE_KEY,
          JSON.stringify(cache)
        );
      } catch {
        // Storage unavailable ho to current session mein map phir bhi chalega.
      }

      if (markersRef.current.length > 0) {
        mapRef.current.fitBounds(bounds);

        if (markersRef.current.length === 1) {
          mapRef.current.setZoom(15);
        }
      }

      if (approximateCount || failedCount) {
        setGeocodeMessage(
          `${approximateCount} address map par locate hua${
            failedCount
              ? `; ${failedCount} address locate nahi ho sake`
              : ""
          }. Address se milne wali pin approximate ho sakti hai.`
        );
      } else {
        setGeocodeMessage("");
      }
    }

    placeHostelMarkers();

    return () => {
      cancelled = true;
    };
  }, [hostels, mapReady, apiKey]);

  // --------------------------------
  // 3. CLEAR OLD ROUTE
  // --------------------------------

  const clearRoute = () => {
    polylinesRef.current.forEach((polyline) => {
      polyline.setMap(null);
    });

    polylinesRef.current = [];

    setRouteResult(null);
  };

  // --------------------------------
  // 4. CALCULATE ROUTE
  // --------------------------------

  const calculateRoute = async () => {
  setRouteError("");
  setRouteResult(null);

  if (!origin.trim()) {
    setRouteError("Please enter your starting location.");
    return;
  }

  if (!destination.trim()) {
    setRouteError("Please enter your destination.");
    return;
  }

  try {
    setRouting(true);

    clearRoute();

    const { Route } =
      await window.google.maps.importLibrary("routes");

    const request = {
      origin: origin.trim(),
      destination: destination.trim(),
      travelMode,
      fields: [
        "path",
        "distanceMeters",
        "durationMillis"
      ]
    };

    if (
      travelMode === "DRIVING" ||
      travelMode === "TWO_WHEELER"
    ) {
      request.routingPreference = "TRAFFIC_AWARE";
    }

    const response = await Route.computeRoutes(request);

    const route = response?.routes?.[0];

    if (!route) {
      throw new Error("No route found between these locations.");
    }

    // Draw route on Google Map
    const polylines = route.createPolylines();

    polylines.forEach((polyline) => {
      polyline.setMap(mapRef.current);
    });

    polylinesRef.current = polylines;

    // Automatically zoom to route
    if (route.path?.length) {
      const bounds = new window.google.maps.LatLngBounds();

      route.path.forEach((point) => {
        bounds.extend(point);
      });

      mapRef.current.fitBounds(bounds);
    }

    setRouteResult({
      origin: origin.trim(),
      destination: destination.trim(),
      distance: formatDistance(route.distanceMeters),
      duration: formatDuration(route.durationMillis),
      mode: travelMode
    });

  } catch (error) {
    setRouteError(
      error.message || "Route calculate nahi ho saka."
    );
  } finally {
    setRouting(false);
  }
};

  // --------------------------------
  // 5. OPEN GOOGLE MAPS
  // --------------------------------
const openInGoogleMaps = () => {
  if (!origin.trim() || !destination.trim()) return;

  const params = new URLSearchParams({
    api: "1",
    origin: origin.trim(),
    destination: destination.trim()
  });

  if (travelMode !== "TWO_WHEELER") {
    params.set(
      "travelmode",
      travelMode === "WALKING"
        ? "walking"
        : travelMode === "TRANSIT"
          ? "transit"
          : "driving"
    );
  }

  window.open(
    `https://www.google.com/maps/dir/?${params.toString()}`,
    "_blank",
    "noopener,noreferrer"
  );
};

  // --------------------------------
  // 6. COMPONENT UI
  // --------------------------------

  return (
    <section className="rihavo-map-section">
      <style>{`
        .rihavo-map-section {
          margin: 28px 0;
          padding: 22px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(15,23,42,.06);
        }

        .rihavo-map-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .rihavo-map-heading h2 {
          margin: 0 0 6px;
          color: #17345b;
          font-size: 22px;
        }

        .rihavo-map-heading p {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }

        .rihavo-map-count {
          border-radius: 999px;
          background: #ecfdf5;
          color: #047857;
          padding: 7px 12px;
          font-size: 13px;
          font-weight: 700;
        }

        .rihavo-map-controls {
  display: grid;
  grid-template-columns: minmax(200px, 1fr) minmax(200px, 1fr) 170px auto;
          gap: 12px;
          align-items: end;
          margin-bottom: 14px;
        }

        .rihavo-map-controls label {
          display: block;
          margin-bottom: 6px;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
        }

        .rihavo-map-controls input,
        .rihavo-map-controls select {
          box-sizing: border-box;
          width: 100%;
          min-height: 42px;
          padding: 10px 12px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          background: #fff;
          color: #0f172a;
        }

        .rihavo-map-button {
          min-height: 42px;
          border: 0;
          border-radius: 8px;
          padding: 10px 16px;
          background: #0f766e;
          color: #fff;
          font-weight: 700;
          cursor: pointer;
        }

        .rihavo-map-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .rihavo-map-canvas {
          width: 100%;
          height: 480px;
          min-height: 340px;
          border-radius: 12px;
          background: #e2e8f0;
          overflow: hidden;
        }

        .rihavo-map-message {
          margin: 10px 0;
          color: #64748b;
          font-size: 13px;
        }

        .rihavo-map-error {
          margin: 10px 0;
          padding: 10px 12px;
          border-radius: 8px;
          background: #fef2f2;
          color: #b91c1c;
          font-size: 13px;
        }

        .rihavo-map-note {
          margin: 10px 0;
          padding: 10px 12px;
          border-radius: 8px;
          background: #fffbeb;
          color: #92400e;
          font-size: 13px;
        }

        .rihavo-map-result {
          display: flex;
          gap: 12px;
          align-items: center;
          flex-wrap: wrap;
          margin-top: 12px;
          padding: 12px;
          background: #f0fdfa;
          border: 1px solid #99f6e4;
          border-radius: 10px;
          color: #115e59;
          font-size: 14px;
        }

        .rihavo-map-result strong {
          color: #134e4a;
        }

        @media (max-width: 700px) {
          .rihavo-map-section {
            padding: 14px;
          }

          .rihavo-map-controls {
            grid-template-columns: 1fr;
          }

          .rihavo-map-canvas {
            height: 400px;
          }
        }
      `}</style>

      <div className="rihavo-map-heading">
        <div>
          <h2>Hostels on Google Maps</h2>

          <p>
            Map par hostel marker select karein, phir university
            se route calculate karein.
          </p>
        </div>

        <span className="rihavo-map-count">
          {markerCount} hostels on map
        </span>
      </div>

      <div className="rihavo-map-controls">

  {/* STARTING LOCATION */}

  <div>
    <label htmlFor="rihavo-route-origin">
      Starting Location
    </label>

    <input
      id="rihavo-route-origin"
      type="text"
      value={origin}
      onChange={(e) => setOrigin(e.target.value)}
      placeholder="Example: Defence View, Karachi"
    />
  </div>

  {/* DESTINATION */}

  <div>
    <label htmlFor="rihavo-route-destination">
      Destination
    </label>

    <input
      id="rihavo-route-destination"
      type="text"
      value={destination}
      onChange={(e) => setDestination(e.target.value)}
      placeholder="Example: Saddar, Karachi"
    />
  </div>

  {/* TRAVEL MODE */}

  <div>
    <label htmlFor="rihavo-travel-mode">
      Travel Mode
    </label>

    <select
      id="rihavo-travel-mode"
      value={travelMode}
      onChange={(e) => setTravelMode(e.target.value)}
    >
      <option value="DRIVING">Car</option>
      <option value="TWO_WHEELER">Motorcycle</option>
      <option value="WALKING">Walking</option>
      <option value="TRANSIT">Public Transport</option>
    </select>
  </div>

  {/* CALCULATE BUTTON */}

  <button
    className="rihavo-map-button"
    type="button"
    onClick={calculateRoute}
    disabled={!mapReady || routing}
  >
    {routing ? "Finding Route..." : "Find Route"}
  </button>

</div>

      {!mapReady && !mapError && (
        <p className="rihavo-map-message">
          Google Map load ho raha hai...
        </p>
      )}

      {mapError && (
        <div className="rihavo-map-error">{mapError}</div>
      )}

      {routeError && (
        <div className="rihavo-map-error">{routeError}</div>
      )}

      {geocodeMessage && (
        <div className="rihavo-map-note">
          {geocodeMessage}
        </div>
      )}

      {travelMode === "TWO_WHEELER" && (
        <div className="rihavo-map-note">
          Motorcycle route Google Maps ke TWO_WHEELER mode se
          calculate hota hai. External Google Maps link par
          mode alag ho sakta hai.
        </div>
      )}

      <div
        ref={mapElementRef}
        className="rihavo-map-canvas"
        aria-label="Google map showing student hostels"
      />

      {routeResult && (
  <div className="rihavo-map-result">

    <div>
      <strong>Starting Point:</strong>
      <p>{routeResult.origin}</p>
    </div>

    <div>
      <strong>Destination:</strong>
      <p>{routeResult.destination}</p>
    </div>

    <div>
      <strong>Travel Mode:</strong>
      <p>{routeResult.mode}</p>
    </div>

    <div>
      <strong>Distance:</strong>
      <p>{routeResult.distance}</p>
    </div>

    <div>
      <strong>Estimated Time:</strong>
      <p>{routeResult.duration}</p>
    </div>

    <button
      className="rihavo-map-button"
      type="button"
      onClick={openInGoogleMaps}
    >
      Open Directions in Google Maps
    </button>

  </div>
)}
    </section>
  );
}