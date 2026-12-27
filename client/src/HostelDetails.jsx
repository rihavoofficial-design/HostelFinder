import React, { useState } from "react";
import "./HostelDetails.css";

const API_URL = "https://rihavo-api.vercel.app";

function getImageUrl(image) {
  if (!image) return "";
  if (image.startsWith("http")) return image;

  return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
}



function HostelDetails({
  hostel,
  onBack,
  onMessageOwner
}) {
  const [studentName, setStudentName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [checkInDate, setCheckInDate] = useState("");

  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [selectedBedIds, setSelectedBedIds] = useState([]);

  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!hostel) {
    return (
      <div className="hostel-not-found">
        <h2>Hostel details not found</h2>
        <button onClick={onBack}>Back to Hostels</button>
      </div>
    );
  }

  const images = hostel.images || [];
  const rooms = hostel.rooms || [];

  const availableBeds = Number(hostel.availableBeds || 0);
  const securityDeposit = Number(hostel.securityDeposit || 0);

  const selectedRoom = rooms.find(
    (room) => room._id === selectedRoomId
  );

  const selectedBeds = selectedRoom
    ? selectedRoom.beds.filter(
        (bed) =>
          selectedBedIds.includes(bed._id) &&
          bed.status === "available"
      )
    : [];

  // room.monthlyRent represents rent per bed.
  const rentPerBed = Number(selectedRoom?.monthlyRent || 0);

  const totalRent = rentPerBed * selectedBeds.length;
  const totalDeposit = securityDeposit * selectedBeds.length;

  const today = new Date();

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const formatPrice = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

  const availableRooms = rooms.filter((room) =>
    room.beds?.some((bed) => bed.status === "available")
  );

  const handleRoomChange = (roomId) => {
    setSelectedRoomId(roomId);
    setSelectedBedIds([]);
    setMessage("");
    setError("");
  };

  const handleBedSelection = (bedId) => {
    setSelectedBedIds((previous) =>
      previous.includes(bedId)
        ? previous.filter((id) => id !== bedId)
        : [...previous, bedId]
    );

    setMessage("");
    setError("");
  };

  const handleBooking = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please login with your Student account before booking.");
      return;
    }

    try {
      const savedUser = JSON.parse(
        localStorage.getItem("user") || "null"
      );

      if (
        savedUser &&
        savedUser.role &&
        savedUser.role !== "student"
      ) {
        setError(
          "Only Student accounts can submit hostel booking requests."
        );
        return;
      }
    } catch {
      setError("Your login session is invalid. Please login again.");
      return;
    }

    if (
      !studentName.trim() ||
      !contactNumber.trim() ||
      !checkInDate
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (!selectedRoom) {
      setError("Please select a room.");
      return;
    }

    if (selectedBeds.length < 1) {
      setError("Please select at least one available bed.");
      return;
    }

    if (new Date(checkInDate) < new Date(`${minDate}T00:00:00`)) {
      setError("Please select a valid check-in date.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          hostelId: hostel._id,
          roomId: selectedRoom._id,
          bedIds: selectedBeds.map((bed) => bed._id),
          studentName: studentName.trim(),
          contactNumber: contactNumber.trim(),
          checkInDate,
          requestedBeds: selectedBeds.length
        })
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please login again."
          );
        }

        throw new Error(
          data.message || "Booking request failed."
        );
      }

      setMessage(
        "Your booking request has been submitted successfully! The hostel owner will review your request."
      );

      setStudentName("");
      setContactNumber("");
      setCheckInDate("");
      setSelectedRoomId("");
      setSelectedBedIds([]);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hostel-details-page">

      <header className="details-header">
        <div className="details-brand">
          <h2>RIHAVO<span>.</span></h2>
          <small>Find Your Place. Live Your Way.</small>
        </div>

        <button className="details-back-button" onClick={onBack}>
          ← Back to Hostels
        </button>
      </header>

      <main className="hostel-details-container">

        <section className="details-title-card">
          <div>
            <span className="details-eyebrow">HOSTEL INFORMATION</span>

            <h1>{hostel.hostelName}</h1>

            <p className="details-location">
              📍 {hostel.location}, {hostel.city}
            </p>
          </div>

          <span
            className={`details-availability ${
              availableBeds > 0 ? "available" : "full"
            }`}
          >
            {availableBeds > 0
              ? `${availableBeds} Beds Available`
              : "Currently Full"}
          </span>
        </section>

        <section className="details-gallery-card">
          <div className="details-main-image">
            {images.length > 0 ? (
              <img
                src={getImageUrl(images[activeImage])}
                alt={hostel.hostelName}
              />
            ) : (
              <div className="details-image-placeholder">
                <span>🏠</span>
                <h3>No Photos Available</h3>
                <p>The hostel owner has not uploaded any photos.</p>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="details-thumbnails">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={activeImage === index ? "active" : ""}
                  onClick={() => setActiveImage(index)}
                >
                  <img
                    src={getImageUrl(image)}
                    alt={`Hostel ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="details-layout">

          <div className="details-information">

            <section className="details-panel">
              <div className="details-panel-heading">
                <span className="details-panel-icon">🏠</span>
                <div>
                  <h2>About This Hostel</h2>
                  <p>Learn more about this accommodation</p>
                </div>
              </div>

              <p className="details-description">
                {hostel.description ||
                  "No description provided by the hostel owner."}
              </p>
            </section>

            <section className="details-panel">
              <div className="details-panel-heading">
                <span className="details-panel-icon">🛏️</span>
                <div>
                  <h2>Accommodation Information</h2>
                  <p>Room details, pricing and availability</p>
                </div>
              </div>

              <div className="details-info-grid">

                <div className="details-info-item">
                  <small>City</small>
                  <strong>{hostel.city || "Not specified"}</strong>
                </div>

                <div className="details-info-item">
                  <small>Location</small>
                  <strong>{hostel.location || "Not specified"}</strong>
                </div>

                <div className="details-info-item">
                  <small>Room Type</small>
                  <strong>{hostel.roomType || "Not specified"}</strong>
                </div>

                <div className="details-info-item">
                  <small>Category</small>
                  <strong>{hostel.gender || "Not specified"}</strong>
                </div>

                <div className="details-info-item">
                  <small>Total Beds</small>
                  <strong>{hostel.totalBeds || 0}</strong>
                </div>

                <div className="details-info-item">
                  <small>Available Beds</small>
                  <strong className="available-text">
                    {availableBeds}
                  </strong>
                </div>

                <div className="details-info-item">
                  <small>Rooms</small>
                  <strong>{rooms.length}</strong>
                </div>

                <div className="details-info-item">
                  <small>Security Deposit / Bed</small>
                  <strong>{formatPrice(securityDeposit)}</strong>
                </div>

              </div>
            </section>

            <section className="details-panel">
              <div className="details-panel-heading">
                <span className="details-panel-icon">✨</span>
                <div>
                  <h2>Facilities & Amenities</h2>
                  <p>Available facilities at this hostel</p>
                </div>
              </div>

              {hostel.facilities?.length > 0 ? (
                <div className="details-facilities">
                  {hostel.facilities.map((facility, index) => (
                    <span key={`${facility}-${index}`}>
                      <span className="facility-check">✓</span>
                      {facility}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="details-muted">
                  No facilities listed by the hostel owner.
                </p>
              )}
            </section>

            <section className="details-panel">
              <div className="details-panel-heading">
                <span className="details-panel-icon">📞</span>
                <div>
                  <h2>Contact Information</h2>
                  <p>Contact the hostel for further details</p>
                </div>
              </div>

              <div className="details-contact">
                <span>Hostel Contact Number</span>
                <strong>{hostel.contactNumber || "Not provided"}</strong>
              </div>

              {onMessageOwner && (
  <button
    type="button"
    className="details-message-owner-button"
    onClick={() => onMessageOwner(hostel._id)}
  >
    ✉ Message Hostel Owner
  </button>
)}

            </section>

          </div>

          <aside className="booking-section">

            <div className="booking-card">

              <div className="booking-card-header">
                <span className="booking-eyebrow">BOOK YOUR STAY</span>
                <h2>Select Your Bed</h2>
                <p>
                  Choose your room and select the individual beds you need.
                  You only pay for the beds you select.
                </p>
              </div>

              <div className="booking-price-box">
                <div>
                  <strong>Per Bed Pricing</strong>
                  <span>Monthly rent depends on the selected room.</span>
                </div>

                <span className="booking-bed-badge">
                  {availableBeds} beds left
                </span>
              </div>

              <form onSubmit={handleBooking} className="booking-form">

                <div className="booking-form-title">
                  <h3>Student Information</h3>
                  <span>* Required fields</span>
                </div>

                <div className="booking-field">
                  <label htmlFor="studentName">Full Name *</label>
                  <input
                    id="studentName"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="booking-field">
                  <label htmlFor="contactNumber">Contact Number *</label>
                  <input
                    id="contactNumber"
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g. 03XXXXXXXXX"
                    autoComplete="tel"
                    required
                  />
                </div>

                <div className="booking-field">
                  <label htmlFor="checkInDate">Check-in Date *</label>
                  <input
                    id="checkInDate"
                    type="date"
                    value={checkInDate}
                    min={minDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    required
                  />
                </div>

                <div className="booking-field">
                  <label htmlFor="roomSelection">Select Room *</label>
                  <select
                    id="roomSelection"
                    value={selectedRoomId}
                    onChange={(e) => handleRoomChange(e.target.value)}
                    required
                  >
                    <option value="">Choose a room</option>

                    {availableRooms.map((room) => (
                      <option key={room._id} value={room._id}>
                        Room {room.roomNumber} — {room.roomType}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedRoom && (
                  <div className="booking-field">
                    <label>Select Your Beds *</label>

                    <div className="booking-bed-selection">
                      {selectedRoom.beds.map((bed, index) => {
                        const isAvailable = bed.status === "available";
                        const isSelected = selectedBedIds.includes(bed._id);

                        return (
                          <label
                            key={bed._id}
                            className={`booking-bed-option ${
                              !isAvailable ? "unavailable" : ""
                            } ${isSelected ? "selected" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={!isAvailable}
                              onChange={() => handleBedSelection(bed._id)}
                            />

                            <span>
                              <strong>
                                Bed {bed.bedNumber || index + 1}
                              </strong>

                              <small>
                                {isAvailable ? "Available" : bed.status}
                              </small>
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <small>
                      Select one or more available beds.
                    </small>
                  </div>
                )}

                <div className="booking-summary">
                  <h3>Booking Summary</h3>

                  <div className="booking-summary-row">
                    <span>Selected Beds</span>
                    <strong>{selectedBeds.length}</strong>
                  </div>

                  <div className="booking-summary-row">
                    <span>Rent Per Bed / Month</span>
                    <strong>{formatPrice(rentPerBed)}</strong>
                  </div>

                  <div className="booking-summary-row">
                    <span>Monthly Rent</span>
                    <strong>{formatPrice(totalRent)}</strong>
                  </div>

                  <div className="booking-summary-row">
                    <span>Security Deposit</span>
                    <strong>{formatPrice(totalDeposit)}</strong>
                  </div>

                  <div className="booking-summary-total">
                    <span>Total Monthly Rent</span>
                    <strong>{formatPrice(totalRent)}</strong>
                  </div>

                  <small>
                    Security deposit is displayed separately. Confirm final
                    payment terms with the hostel owner.
                  </small>
                </div>

                <button
                  type="submit"
                  className="booking-submit-button"
                  disabled={loading || !selectedRoom || selectedBeds.length < 1}
                >
                  {loading
                    ? "Submitting Request..."
                    : "Submit Booking Request →"}
                </button>

              </form>

              {message && (
                <div className="booking-success" role="status">
                  <strong>✓ Request Submitted</strong>
                  <p>{message}</p>
                </div>
              )}

              {error && (
                <div className="booking-error" role="alert">
                  <strong>⚠ Booking Error</strong>
                  <p>{error}</p>
                </div>
              )}

              <div className="booking-note">
                <span>🔒</span>
                <p>
                  Your request will be sent to the hostel owner for approval.
                  Submitting a request does not guarantee a confirmed booking.
                </p>
              </div>

            </div>
          </aside>

        </div>
      </main>
    </div>
  );
}

export default HostelDetails;