import { useState } from "react";
import "./Home.css";

function Home({ onLogin, onRegister, onExplore }) {
  const [searchLocation, setSearchLocation] = useState("");

  const cities = [
    ["Karachi", "🏙️"],
    ["Lahore", "🏛️"],
    ["Islamabad", "🌆"],
    ["Hyderabad", "🌇"],
    ["Multan", "🏘️"],
    ["Peshawar", "🌃"]
  ];

  const handleExplore = (location = searchLocation) => {
    if (!location.trim()) {
      alert("Please enter a city or hostel name.");
      return;
    }

    onExplore(location.trim());
  };

  return (
    <div className="rihavo-home">

      {/* Navigation */}
      <nav className="home-navbar">
        <h2>RIHAVO<span>.</span></h2>

        <div className="home-nav-links">
          <a href="#home">Home</a>
          <a href="#cities">Explore Cities</a>
          <a href="#services">Services</a>
          <a href="#about">About Us</a>
        </div>

        <div className="home-auth-buttons">
          <button onClick={onLogin}>Login</button>
          <button onClick={onRegister}>Sign Up</button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="home-hero" id="home">
        <div className="hero-content">

          <span className="hero-tag">
            YOUR STUDENT LIVING PARTNER
          </span>

          <h1>
            Find Your Place.
            <br />
            <span>Live Your Way.</span>
          </h1>

          <p>
            Discover comfortable hostels, affordable rooms
            and student-friendly services across Pakistan.
          </p>

          <div className="hero-search">
            <input
              type="text"
              placeholder="Search city or hostel..."
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleExplore();
                }
              }}
            />

            <button onClick={() => handleExplore()}>
              Explore Hostels
            </button>
          </div>

        </div>
      </section>

      {/* Popular Cities */}
      <section className="home-section" id="cities">

        <div className="section-heading">
          <h2>Explore Popular Cities</h2>
          <p>Find accommodation in Pakistan's major cities.</p>
        </div>

        <div className="city-grid">
          {cities.map(([city, icon]) => (
            <div
              className="city-card"
              key={city}
              onClick={() => handleExplore(city)}
              style={{ cursor: "pointer" }}
            >
              <span>{icon}</span>
              <h3>{city}</h3>
              <p>Explore Accommodation</p>
            </div>
          ))}
        </div>

      </section>

      {/* Why Choose RIHAVO */}
      <section className="home-section why-section" id="about">

        <div className="section-heading">
          <h2>Why Choose RIHAVO?</h2>
          <p>Everything students need in one place.</p>
        </div>

        <div className="feature-grid">

          <div className="feature-card">
            <span>🏠</span>
            <h3>Verified Hostels</h3>
            <p>Explore hostel listings reviewed by our administration.</p>
          </div>

          <div className="feature-card">
            <span>💰</span>
            <h3>Affordable Living</h3>
            <p>Discover accommodation according to your budget.</p>
          </div>

          <div className="feature-card">
            <span>📍</span>
            <h3>Easy Location Search</h3>
            <p>Find accommodation near your university.</p>
          </div>

          <div className="feature-card">
            <span>🤝</span>
            <h3>Student Community</h3>
            <p>Connect with other students and find roommates.</p>
          </div>

        </div>
      </section>

      {/* Services */}
      <section className="home-section" id="services">

        <div className="section-heading">
          <h2>More Than Just Accommodation</h2>
          <p>Explore additional services for student life.</p>
        </div>

        <div className="service-grid">

          <div className="service-card">
            <span>🏍️</span>
            <h3>Transport</h3>
            <p>Explore local transport options.</p>
          </div>

          <div className="service-card">
            <span>🍱</span>
            <h3>Food & Mess</h3>
            <p>Discover nearby food and meal services.</p>
          </div>

          <div className="service-card">
            <span>👕</span>
            <h3>Laundry</h3>
            <p>Find laundry service providers.</p>
          </div>

          <div className="service-card">
            <span>🛏️</span>
            <h3>Room Sharing</h3>
            <p>Find suitable roommates and available beds.</p>
          </div>

        </div>
      </section>

      {/* How It Works */}
      <section className="home-section how-section">

        <div className="section-heading">
          <h2>How RIHAVO Works</h2>
          <p>Find your accommodation in three simple steps.</p>
        </div>

        <div className="steps-grid">

          <div>
            <span>01</span>
            <h3>Search</h3>
            <p>Search hostels according to your location and budget.</p>
          </div>

          <div>
            <span>02</span>
            <h3>Explore</h3>
            <p>Compare pictures, prices, facilities and availability.</p>
          </div>

          <div>
            <span>03</span>
            <h3>Connect</h3>
            <p>Contact the hostel owner and proceed with booking.</p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <h2>RIHAVO.</h2>
        <p>Find Your Place. Live Your Way.</p>
        <p>© 2026 RIHAVO. All rights reserved.</p>
      </footer>

    </div>
  );
}

export default Home;