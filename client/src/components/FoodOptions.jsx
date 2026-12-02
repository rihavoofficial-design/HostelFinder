import React, { useMemo, useState } from "react";
import "./FoodOptions.css";

const categories = [
  "All",
  "Food Streets",
  "Fast Food",
  "Pizza",
  "BBQ & Desi",
  "Coffee & Cafes",
  "Desserts",
  "Local Food",
];

// Sirf permission/licence milne ke baad original logo add karein.
// Images: client/public/food-logos/
const authorizedLogoAssets = {
  // Example:
  // "Cheezious": {
  //   path: "/food-logos/cheezious.png",
  //   approved: true
  // },
};

const makeBrand = (name, category, icon, description, query) => {
  const authorizedAsset = authorizedLogoAssets[name];

  return {
    name,
    category,
    icon,
    description,
    query,
    menuQuery: `${name} official menu`,
    logoPath: authorizedAsset?.path || null,
    logoApproved: authorizedAsset?.approved === true,
    kind: "brand",
  };
};

const makeArea = (name, category, icon, description, query) => ({
  name,
  category,
  icon,
  description,
  query,
  menuQuery: `${name} restaurants menu`,
  logoPath: null,
  logoApproved: false,
  kind: "area",
});

const foodPlaces = [
  // FOOD STREETS / AREAS
  makeArea(
    "Burns Road Food Street",
    "Food Streets",
    "🍢",
    "Traditional food, BBQ, biryani and famous local eateries.",
    "Burns Road food street Karachi"
  ),
  makeArea(
    "Boat Basin",
    "Food Streets",
    "🍽️",
    "Restaurants, BBQ and late-night food options.",
    "Boat Basin restaurants Karachi"
  ),
  makeArea(
    "Hussainabad Food Street",
    "Food Streets",
    "🍜",
    "Popular local food and family restaurants.",
    "Hussainabad food street Karachi"
  ),
  makeArea(
    "Port Grand",
    "Food Streets",
    "🌃",
    "Food outlets and waterfront dining options.",
    "Port Grand restaurants Karachi"
  ),
  makeArea(
    "Do Darya",
    "Food Streets",
    "🌊",
    "Restaurants and sea-view dining options.",
    "Do Darya restaurants Karachi"
  ),
  makeArea(
    "Bahadurabad Food Area",
    "Food Streets",
    "🍔",
    "Restaurants, cafes and fast-food outlets.",
    "Bahadurabad food restaurants Karachi"
  ),
  makeArea(
    "Tariq Road Food Area",
    "Food Streets",
    "🍕",
    "Shopping area with restaurants and food outlets.",
    "Tariq Road restaurants Karachi"
  ),
  makeArea(
    "Sindhi Muslim Food Area",
    "Food Streets",
    "🍛",
    "Local restaurants and popular food spots.",
    "Sindhi Muslim restaurants Karachi"
  ),
  makeArea(
    "Shahbaz Commercial",
    "Food Streets",
    "☕",
    "Restaurants and coffee shops in the commercial area.",
    "Shahbaz Commercial restaurants Karachi"
  ),

  // FAST FOOD
  ...[
    "McDonald's",
    "KFC",
    "Burger King",
    "Hardee's",
    "OPTP",
    "Burger Lab",
    "Burger O'Clock",
    "Howdy",
    "Ranchers",
    "Johnny & Jugnu",
    "Daily Deli Co.",
    "Subway",
    "Jucy Lucy",
  ].map((name) =>
    makeBrand(
      name,
      "Fast Food",
      "🍔",
      "Search for nearby branches and restaurant information.",
      `${name} restaurant`
    )
  ),

  // PIZZA
  ...[
    "Pizza Hut",
    "Domino's Pizza",
    "Broadway Pizza",
    "California Pizza",
    "14th Street Pizza",
    "NY212",
    "Pizza Max",
  ].map((name) =>
    makeBrand(
      name,
      "Pizza",
      "🍕",
      "Search for nearby pizza outlets and branch details.",
      `${name} pizza`
    )
  ),

  // BBQ & DESI
  ...[
    "Kababjees",
    "BBQ Tonight",
    "Kolachi",
    "Student Biryani",
    "Javed Nihari",
    "Waheed Kabab House",
    "Al-Habib Restaurant",
    "Nando's",
  ].map((name) =>
    makeBrand(
      name,
      "BBQ & Desi",
      "🍗",
      "Search for nearby branches and dining information.",
      `${name} restaurant`
    )
  ),

  // COFFEE & CAFES
  ...[
    "Coffee Planet",
    "Gloria Jean's Coffees",
    "Second Cup",
    "Espresso",
    "Mocca Coffee",
    "Tim Hortons",
    "Butlers Chocolate Cafe",
    "Chai Wala",
    "Chai Master",
    "Chai Shai",
  ].map((name) =>
    makeBrand(
      name,
      "Coffee & Cafes",
      "☕",
      "Search for nearby cafes, coffee shops and opening information.",
      `${name} cafe`
    )
  ),

  // DESSERTS
  ...[
    "Baskin-Robbins",
    "Sweet Creme",
    "Layers Bakeshop",
    "Guilt-Free",
    "Cold Stone Creamery",
    "Dip Shop",
  ].map((name) =>
    makeBrand(
      name,
      "Desserts",
      "🍰",
      "Search for nearby dessert, bakery and ice-cream outlets.",
      `${name} desserts`
    )
  ),

  // LOCAL FOOD DISCOVERY
  ...[
    ["Biryani Shops", "🍚", "biryani shops"],
    ["Shawarma & Rolls", "🌯", "shawarma and roll shops"],
    ["Nihari Restaurants", "🥘", "nihari restaurants"],
    ["Chinese Restaurants", "🥡", "Chinese restaurants"],
    ["Sajji Restaurants", "🍗", "sajji restaurants"],
    ["Local Bakeries", "🥐", "bakeries"],
    ["Juice & Shake Shops", "🥤", "juice and shake shops"],
    ["Street Food", "🌮", "street food"],
  ].map(([name, icon, query]) =>
    makeArea(
      name,
      "Local Food",
      icon,
      "Explore independent local food businesses near your area.",
      query
    )
  ),
];

function getInitials(name) {
  const words = name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function BrandMark({ place }) {
  const [imageFailed, setImageFailed] = useState(false);

  const canShowLogo = Boolean(
    place.logoPath && place.logoApproved && !imageFailed
  );

  return (
    <div className="food-brand-logo">
      {canShowLogo ? (
        <img
          src={place.logoPath}
          alt={`${place.name} logo`}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span
          className="food-brand-initials"
          aria-label={`${place.name} initials`}
        >
          {getInitials(place.name)}
        </span>
      )}
    </div>
  );
}

function FoodOptions() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [locationMessage, setLocationMessage] = useState("");

  // Get student's current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage(
        "Your browser does not support location services."
      );
      return;
    }

    setLocationMessage("Getting your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setLocationMessage(
          "Location ready. Nearby searches can now be more specific."
        );
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Location permission was not allowed. You can still search by restaurant or area."
            : "Could not get your location. Please try again or search by area.";

        setLocationMessage(message);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  // Open Google Maps search
  const openGoogleMaps = (query) => {
    const searchText = userLocation
      ? `${query} near ${userLocation.latitude},${userLocation.longitude}`
      : `${query} near me`;

    const mapsUrl =
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(searchText);

    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  };

  // Search restaurant menu
  const openMenuSearch = (place) => {
    const searchText = userLocation
      ? `${place.menuQuery} near ${userLocation.latitude},${userLocation.longitude}`
      : place.menuQuery;

    const searchUrl =
      "https://www.google.com/search?q=" +
      encodeURIComponent(searchText);

    window.open(searchUrl, "_blank", "noopener,noreferrer");
  };

  // Filter food cards
  const filteredPlaces = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return foodPlaces.filter((place) => {
      const matchesCategory =
        activeCategory === "All" ||
        place.category === activeCategory;

      const searchableText =
        `${place.name} ${place.category} ${place.description}`.toLowerCase();

      const matchesSearch =
        !searchTerm || searchableText.includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  const approvedLogoCount = filteredPlaces.filter(
    (place) => place.logoPath && place.logoApproved
  ).length;

  return (
    <div className="food-page">
      {/* HERO SECTION */}
      <section className="food-hero">
        <div className="food-hero-content">
          <span className="food-eyebrow">
            RIHAVO FOOD DISCOVERY
          </span>

          <h1>Discover Food Around You</h1>

          <p>
            Explore food streets, restaurants, coffee shops, desserts and
            local food places around your area.
          </p>

          <button
            type="button"
            className="food-location-btn"
            onClick={getCurrentLocation}
          >
            <span aria-hidden="true">⌖</span> Find My Location
          </button>

          {locationMessage && (
            <p className="food-location-message" role="status">
              {locationMessage}
            </p>
          )}
        </div>

        <div className="food-hero-art" aria-hidden="true">
          <span>🍕</span>
          <span>☕</span>
          <span>🍔</span>
        </div>
      </section>

      {/* SEARCH SECTION */}
      <section
        className="food-search-area"
        aria-label="Search food places"
      >
        <div className="food-search-input-wrap">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            placeholder="Search McDonald's, Pizza, Coffee, Biryani..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search restaurants and food places"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            openGoogleMaps(search.trim() || "restaurants")
          }
        >
          Search Nearby
        </button>
      </section>

      {/* CATEGORY FILTERS */}
      <nav
        className="food-category-list"
        aria-label="Food categories"
      >
        {categories.map((category) => (
          <button
            type="button"
            key={category}
            className={
              activeCategory === category
                ? "food-category active"
                : "food-category"
            }
            onClick={() => setActiveCategory(category)}
            aria-pressed={activeCategory === category}
          >
            {category}
          </button>
        ))}
      </nav>

      {/* SECTION HEADING */}
      <div className="food-section-heading">
        <div>
          <span className="food-section-kicker">
            EXPLORE YOUR OPTIONS
          </span>

          <h2>
            {activeCategory === "All"
              ? "Food places and popular brands"
              : activeCategory}
          </h2>

          <p>{filteredPlaces.length} listings to explore</p>
        </div>

        {approvedLogoCount > 0 && (
          <span className="food-verified-note">
            {approvedLogoCount} approved brand logo(s)
          </span>
        )}
      </div>

      {/* RESTAURANT CARDS */}
      <div className="food-grid">
        {filteredPlaces.map((place) => (
          <article
            className="food-card"
            key={`${place.category}-${place.name}`}
          >
            <div className="food-card-topline">
              <BrandMark place={place} />

              <span className="food-card-type">
                {place.kind === "area"
                  ? "Local discovery"
                  : "Brand listing"}
              </span>
            </div>

            <div className="food-card-content">
              <span className="food-card-category">
                {place.category}
              </span>

              <h3>{place.name}</h3>

              <p>{place.description}</p>

              <div className="food-card-actions">
                <button
                  type="button"
                  className="food-map-btn"
                  onClick={() => openGoogleMaps(place.query)}
                >
                  Find Nearby
                </button>

                <button
                  type="button"
                  className="food-menu-btn"
                  onClick={() => openMenuSearch(place)}
                >
                  View Menu
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* NO RESULTS */}
      {filteredPlaces.length === 0 && (
        <div className="food-empty">
          <h3>No food places found</h3>
          <p>
            Try another restaurant name, food type or category.
          </p>
        </div>
      )}

      {/* FOOD DELIVERY */}
      <section className="food-delivery-box">
        <div className="food-delivery-copy">
          <span>ONLINE FOOD DELIVERY</span>

          <h2>Want food delivered?</h2>

          <p>
            Check delivery availability and participating restaurants on
            Foodpanda.
          </p>
        </div>

        <a
          href="https://www.foodpanda.pk/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Explore Foodpanda <span aria-hidden="true">↗</span>
        </a>
      </section>

      {/* LEGAL DISCLAIMER */}
      <p className="food-disclaimer">
        RIHAVO is an independent food discovery platform. Listed names are
        used to identify food businesses. RIHAVO does not claim affiliation,
        sponsorship or endorsement unless a partnership is expressly stated.
        Brand logos and photographs are displayed only when their use has
        been authorized or appropriately licensed.
      </p>
    </div>
  );
}

export default FoodOptions;