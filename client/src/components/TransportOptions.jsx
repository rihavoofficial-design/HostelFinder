import { useState } from "react";

const transportServices = [
  {
    id: "indrive",
    name: "inDrive",
    icon: "🚘",
    color: "#b8f36b",
    subtitle: "City Rides",
    description:
      "Ride offers dekhein, drivers compare karein aur apni pasand ka fare offer karein.",
    options: ["City rides", "Fare offer", "Driver selection"],
    url: "https://indrive.com/en-pk/city-rides",
    button: "Open inDrive",
  },
  {
    id: "bykea",
    name: "Bykea",
    icon: "🏍️",
    color: "#fce7eb",
    subtitle: "Affordable Local Rides",
    description:
      "Daily travel ke liye bike, rickshaw aur car ride options dekhein.",
    options: ["Bike", "Rickshaw", "Car"],
    url: "https://bykea.com/bykea-ride/",
    button: "Open Bykea",
  },
  {
    id: "yango",
    name: "Yango",
    icon: "🚕",
    color: "#fff3c4",
    subtitle: "Ride Booking",
    description:
      "Apne route ke mutabiq available ride categories aur fare check karein.",
    options: ["Economy", "Comfort", "Bike", "Rickshaw"],
    url: "https://yango.com/en_pk/city/karachi/",
    button: "Open Yango",
  },
];

export default function TransportOptions() {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [routeError, setRouteError] = useState("");

  const openPublicTransport = (event) => {
    event.preventDefault();
    setRouteError("");

    if (!pickup.trim() || !destination.trim()) {
      setRouteError(
        "Please enter both starting location and destination."
      );
      return;
    }

    const params = new URLSearchParams({
      api: "1",
      origin: pickup.trim(),
      destination: destination.trim(),
      travelmode: "transit",
    });

    window.open(
      `https://www.google.com/maps/dir/?${params.toString()}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <section className="rihavo-transport">

      <style>{`
        .rihavo-transport {
          width: 100%;
          margin: 10px 0 30px;
        }

        .transport-intro {
          margin-bottom: 22px;
        }

        .transport-intro h3 {
          color: #17345b;
          font-size: 20px;
          margin: 0 0 7px;
        }

        .transport-intro p {
          color: #64748b;
          margin: 0;
          line-height: 1.6;
        }

        .transport-public-card {
          padding: 23px;
          margin-bottom: 22px;
          background: linear-gradient(135deg, #ecfdf5, #f0fdfa);
          border: 1px solid #a7f3d0;
          border-radius: 16px;
        }

        .transport-public-top {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 18px;
        }

        .transport-public-icon {
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          flex-shrink: 0;
          border-radius: 14px;
          background: white;
          font-size: 27px;
        }

        .transport-public-top h3 {
          margin: 0 0 5px;
          color: #134e4a;
        }

        .transport-public-top p {
          margin: 0;
          color: #47736c;
          font-size: 13px;
        }

        .transport-route-form {
          display: grid;
          grid-template-columns: 1fr 1fr auto;
          gap: 12px;
          align-items: end;
        }

        .transport-route-form label {
          display: block;
          margin-bottom: 7px;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
        }

        .transport-route-form input {
          box-sizing: border-box;
          width: 100%;
          min-height: 44px;
          padding: 11px 13px;
          border: 1px solid #cbd5e1;
          border-radius: 9px;
          background: white;
        }

        .transport-route-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          min-height: 44px;
          padding: 10px 17px;
          border: none;
          border-radius: 9px;
          background: #0f766e;
          color: white;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
        }

        .transport-route-button:hover {
          background: #115e59;
        }

        .transport-error {
          margin-top: 10px;
          color: #b91c1c;
          font-size: 13px;
        }

        .transport-provider-heading {
          margin: 26px 0 15px;
          color: #17345b;
          font-size: 20px;
        }

        .transport-provider-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .transport-provider-card {
          display: flex;
          flex-direction: column;
          padding: 21px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 15px;
          box-shadow: 0 6px 20px rgba(15, 35, 65, .05);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .transport-provider-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 25px rgba(15, 35, 65, .09);
        }

        .transport-provider-icon {
          display: grid;
          place-items: center;
          width: 58px;
          height: 58px;
          margin-bottom: 15px;
          border-radius: 15px;
          font-size: 29px;
        }

        .transport-provider-card h3 {
          margin: 0 0 5px;
          color: #17345b;
          font-size: 21px;
        }

        .transport-provider-subtitle {
          color: #0f766e;
          font-size: 12px;
          font-weight: 800;
          margin-bottom: 10px;
        }

        .transport-provider-card p {
          color: #64748b;
          font-size: 13px;
          line-height: 1.6;
          min-height: 62px;
        }

        .transport-option-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin: 5px 0 18px;
        }

        .transport-option-tags span {
          padding: 6px 9px;
          border-radius: 20px;
          background: #f1f5f9;
          color: #475569;
          font-size: 11px;
          font-weight: 700;
        }

        .transport-provider-link {
          display: block;
          margin-top: auto;
          padding: 12px;
          border-radius: 9px;
          background: #0f766e;
          color: white;
          text-align: center;
          text-decoration: none;
          font-size: 13px;
          font-weight: 800;
        }

        .transport-provider-link:hover {
          background: #115e59;
        }

        .transport-disclaimer {
          margin-top: 20px;
          padding: 13px;
          border-radius: 9px;
          background: #f8fafc;
          color: #64748b;
          font-size: 12px;
          line-height: 1.6;
        }

        @media (max-width: 850px) {
          .transport-provider-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .transport-route-form {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 560px) {
          .transport-provider-grid,
          .transport-route-form {
            grid-template-columns: 1fr;
          }

          .transport-public-card,
          .transport-provider-card {
            padding: 16px;
          }
        }
      `}</style>

      <div className="transport-intro">
        <h3>Explore Local Transport Options</h3>
        <p>
          Apne city mein public transport aur private ride
          services ko RIHAVO se access karein.
        </p>
      </div>

      {/* PUBLIC TRANSPORT */}

      <div className="transport-public-card">

        <div className="transport-public-top">
          <div className="transport-public-icon">🚌</div>

          <div>
            <h3>Local Public Transport</h3>
            <p>Bus, Metro aur available public transit routes.</p>
          </div>
        </div>

        <form
          className="transport-route-form"
          onSubmit={openPublicTransport}
        >
          <div>
            <label>Starting Location</label>
            <input
              type="text"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Example: Defence View, Karachi"
            />
          </div>

          <div>
            <label>Destination</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Example: Saddar, Karachi"
            />
          </div>

          <button
            type="submit"
            className="transport-route-button"
          >
            Find Public Transport
          </button>
        </form>

        {routeError && (
          <div className="transport-error">{routeError}</div>
        )}

      </div>

      {/* PRIVATE RIDE SERVICES */}

      <h3 className="transport-provider-heading">
        Private Ride Services
      </h3>

      <div className="transport-provider-grid">

        {transportServices.map((service) => (
          <article
            className="transport-provider-card"
            key={service.id}
          >
            <div
              className="transport-provider-icon"
              style={{ background: service.color }}
            >
              {service.icon}
            </div>

            <h3>{service.name}</h3>

            <span className="transport-provider-subtitle">
              {service.subtitle}
            </span>

            <p>{service.description}</p>

            <div className="transport-option-tags">
              {service.options.map((option) => (
                <span key={option}>{option}</span>
              ))}
            </div>

            <a
              className="transport-provider-link"
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {service.button} ↗
            </a>
          </article>
        ))}

      </div>

      <div className="transport-disclaimer">
        <strong>Note:</strong> RIHAVO aapko transport providers ki
        official websites tak direct access deta hai. Ride booking,
        fare confirmation, driver details aur payment provider ki
        official app ya website par honge. Public transport routes
        Google Maps ki available local information par depend karte hain.
      </div>

    </section>
  );
}