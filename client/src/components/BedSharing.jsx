import { useEffect, useState } from "react";

const API = "https://rihavo-api.vercel.app/api";

// =====================================
// STYLES
// =====================================

const styles = {
  page: {
    maxWidth: "1100px",
    margin: "30px auto",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
    color: "#1f2937",
  },

  heading: {
    fontSize: "28px",
    marginBottom: "8px",
  },

  subtitle: {
    color: "#64748b",
    marginBottom: "25px",
  },

  tabs: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "25px",
  },

  tab: {
    border: "1px solid #d1d5db",
    padding: "11px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    background: "#fff",
    fontWeight: "600",
  },

  activeTab: {
    background: "#0f766e",
    color: "#fff",
    border: "1px solid #0f766e",
  },

  card: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "18px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },

  label: {
    display: "block",
    fontWeight: "600",
    marginBottom: "7px",
    marginTop: "15px",
  },

  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    boxSizing: "border-box",
    fontSize: "14px",
  },

  button: {
    background: "#0f766e",
    color: "#fff",
    border: "none",
    borderRadius: "7px",
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: "600",
    marginTop: "18px",
  },

  refreshButton: {
    background: "#1d4ed8",
    color: "#fff",
    border: "none",
    borderRadius: "7px",
    padding: "10px 16px",
    cursor: "pointer",
    fontWeight: "600",
  },

  withdrawButton: {
    background: "#b91c1c",
    color: "#fff",
    border: "none",
    borderRadius: "7px",
    padding: "11px 17px",
    cursor: "pointer",
    fontWeight: "600",
    marginTop: "15px",
  },

  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px",
  },

  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px",
  },

  info: {
    background: "#eff6ff",
    color: "#1e40af",
    padding: "12px",
    borderRadius: "7px",
    marginTop: "14px",
  },

  status: {
    display: "inline-block",
    padding: "7px 12px",
    borderRadius: "20px",
    fontWeight: "600",
    fontSize: "13px",
    marginTop: "8px",
  },
};

// =====================================
// HELPER FUNCTIONS
// =====================================

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || "");
  }

  return String(value);
}

function getArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.bookings)) return data.bookings;
  if (Array.isArray(data?.data?.bookings)) return data.data.bookings;
  if (Array.isArray(data?.listings)) return data.listings;
  if (Array.isArray(data?.bedListings)) return data.bedListings;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function normalize(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

// =====================================
// GET EXACT BOOKED BEDS
// =====================================

function getBookedBeds(booking) {
  const hostel = booking?.hostel;

  if (!hostel || !Array.isArray(hostel.rooms)) {
    return [];
  }

  const bookingId = getId(booking._id);

  const bookedBedIds = new Set(
    (booking.beds || []).map((bed) => getId(bed))
  );

  const studentName = normalize(booking.studentName);
  const studentContact = normalize(booking.contactNumber);

  const matchedBeds = new Map();

  hostel.rooms.forEach((room) => {
    (room.beds || []).forEach((bed) => {
      const bedId = getId(bed._id);

      if (!bedId) return;

      const bedBookingId = getId(bed.booking);

      const exactBedMatch = bookedBedIds.has(bedId);

      const exactBookingMatch =
        bedBookingId === bookingId;

      const sameStudent =
        bed.status === "occupied" &&
        studentName !== "" &&
        studentContact !== "" &&
        normalize(bed.occupantName) === studentName &&
        normalize(bed.occupantContact) === studentContact;

      if (
        exactBedMatch ||
        exactBookingMatch ||
        sameStudent
      ) {
        matchedBeds.set(bedId, {
          _id: bedId,
          roomId: getId(room._id),

          roomName:
            room.roomNumber ||
            room.roomName ||
            "Room",

          bedName: bed.bedNumber
            ? `Bed ${bed.bedNumber}`
            : bed.bedName || "Bed",

          monthlyRent: Number(room.monthlyRent || 0),
        });
      }
    });
  });

  return Array.from(matchedBeds.values());
}

// =====================================
// PAKISTAN CURRENT DATE
// =====================================

function getPakistanToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// =====================================
// LISTING STATUS INFORMATION
// =====================================

function getListingStatus(status) {
  const statusMap = {
    owner_approval_pending: {
      label: "Waiting for Owner Approval",
      color: "#92400e",
      background: "#fef3c7",
    },

    available: {
      label: "Approved - Available to Students",
      color: "#166534",
      background: "#dcfce7",
    },

    rejected: {
      label: "Request Rejected by Owner",
      color: "#991b1b",
      background: "#fee2e2",
    },

    withdrawn: {
      label: "Listing Withdrawn",
      color: "#475569",
      background: "#e2e8f0",
    },

    transferred: {
      label: "Bed Transferred",
      color: "#1d4ed8",
      background: "#dbeafe",
    },

    request_pending: {
      label: "Transfer Request Pending",
      color: "#92400e",
      background: "#fef3c7",
    },
  };

  return statusMap[status] || {
    label: status || "Unknown",
    color: "#475569",
    background: "#e2e8f0",
  };
}

// =====================================
// FORMAT DATE
// =====================================

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleDateString();
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function BedSharing() {

  // =====================================
  // STATES
  // =====================================

  const [activeTab, setActiveTab] = useState("browse");

  const [bookings, setBookings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [availableListings, setAvailableListings] = useState([]);

  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingMyListings, setLoadingMyListings] = useState(false);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [withdrawing, setWithdrawing] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    bookingId: "",
    bedId: "",
    title: "",
    description: "",
    monthlyRent: "",
    availableFrom: "",
    preferredGender: "both",
    contactNumber: "",
  });

  const today = getPakistanToday();

  // =====================================
  // AUTHENTICATION REQUEST
  // =====================================

  async function request(url, options = {}) {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error(
        "Please login again. Authentication token missing."
      );
    }

    const response = await fetch(`${API}${url}`, {
      ...options,

      cache: "no-store",

      headers: {
        Authorization: `Bearer ${token}`,

        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),

        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || "Request failed."
      );
    }

    return data;
  }

  // =====================================
  // LOAD STUDENT BOOKINGS
  // =====================================

  async function loadBookings() {
    try {
      setLoadingBookings(true);

      const data = await request(
        "/bookings/my-bookings"
      );

      setBookings(getArray(data));

    } catch (err) {
      setError(
        `Bookings load nahi ho sakin: ${err.message}`
      );
    } finally {
      setLoadingBookings(false);
    }
  }

  // =====================================
  // LOAD AVAILABLE BED LISTINGS
  // =====================================

  async function loadAvailableListings() {
    try {
      setLoadingAvailable(true);

      const data = await request(
        "/bed-listings"
      );

      setAvailableListings(getArray(data));

    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAvailable(false);
    }
  }

  // =====================================
  // LOAD MY BED LISTINGS
  // =====================================

  async function loadMyListings() {
    try {
      setLoadingMyListings(true);

      const data = await request(
        "/bed-listings/my-listings"
      );

      setMyListings(getArray(data));

    } catch (err) {
      setError(
        `My Listings load nahi ho sakin: ${err.message}`
      );
    } finally {
      setLoadingMyListings(false);
    }
  }

  // =====================================
  // INITIAL DATA LOADING
  // =====================================

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setError(
        "Please login to use Student Bed Sharing."
      );
      return;
    }

    loadBookings();
    loadAvailableListings();
    loadMyListings();

    // Refresh data when user returns to this browser tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadMyListings();
        loadAvailableListings();
      }
    };

    window.addEventListener(
      "focus",
      handleVisibilityChange
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "focus",
        handleVisibilityChange
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =====================================
  // AUTOMATIC MY LISTINGS REFRESH
  // WHILE MY LISTINGS TAB IS OPEN
  // =====================================

  useEffect(() => {
    if (activeTab !== "my-listings") {
      return;
    }

    loadMyListings();

    const interval = setInterval(() => {
      loadMyListings();
    }, 10000);

    return () => clearInterval(interval);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // =====================================
  // ELIGIBLE BOOKINGS
  // =====================================

  const eligibleBookings = bookings.filter(
    (booking) =>
      booking.status === "approved" &&
      booking.bookingSource === "online" &&
      booking.hostel
  );

  const selectedBooking = eligibleBookings.find(
    (booking) =>
      getId(booking._id) === form.bookingId
  );

  const selectedBeds = selectedBooking
    ? getBookedBeds(selectedBooking)
    : [];

  // =====================================
  // UPDATE FORM
  // =====================================

  function updateForm(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]: value,

      ...(name === "bookingId"
        ? { bedId: "" }
        : {}),
    }));

    setError("");
    setSuccess("");
  }

  // =====================================
  // CREATE BED LISTING
  // =====================================

  async function handleCreateListing(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedBooking) {
      setError(
        "Please select a valid approved booking."
      );
      return;
    }

    if (!form.bedId) {
      setError(
        "Please select your exact booked bed."
      );
      return;
    }

    const selectedBed = selectedBeds.find(
      (bed) => bed._id === form.bedId
    );

    if (!selectedBed) {
      setError(
        "The selected bed could not be verified."
      );
      return;
    }

    if (
      !form.title.trim() ||
      !form.description.trim()
    ) {
      setError(
        "Please enter listing title and description."
      );
      return;
    }

    if (
      form.monthlyRent === "" ||
      !Number.isFinite(Number(form.monthlyRent)) ||
      Number(form.monthlyRent) < 0
    ) {
      setError(
        "Please enter a valid monthly rent."
      );
      return;
    }

    if (
      !form.availableFrom ||
      form.availableFrom < today
    ) {
      setError(
        "Availability date must be today or a future date."
      );
      return;
    }

    if (!form.contactNumber.trim()) {
      setError(
        "Please enter your contact number."
      );
      return;
    }

    const payload = {
      bookingId: getId(selectedBooking._id),

      bedId: selectedBed._id,

      title: form.title.trim(),

      description: form.description.trim(),

      monthlyRent: Number(form.monthlyRent),

      availableFrom: form.availableFrom,

      preferredGender: form.preferredGender,

      contactNumber: form.contactNumber.trim(),
    };

    try {
      setSubmitting(true);

      const data = await request(
        "/bed-listings",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setSuccess(
        data.message ||
        "Bed-sharing request submitted. Waiting for owner approval."
      );

      setForm({
        bookingId: "",
        bedId: "",
        title: "",
        description: "",
        monthlyRent: "",
        availableFrom: "",
        preferredGender: "both",
        contactNumber: "",
      });

      // Immediately refresh student data
      await Promise.all([
        loadMyListings(),
        loadAvailableListings(),
      ]);

      setActiveTab("my-listings");

    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // WITHDRAW BED LISTING
  // =====================================

  async function withdrawListing(id) {
    const confirmed = window.confirm(
      "Are you sure you want to withdraw this bed listing?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setWithdrawing(id);

    try {
      const data = await request(
        `/bed-listings/${id}/withdraw`,
        {
          method: "PUT",
        }
      );

      setSuccess(
        data.message ||
        "Bed listing withdrawn successfully."
      );

      await Promise.all([
        loadMyListings(),
        loadAvailableListings(),
      ]);

    } catch (err) {
      setError(err.message);
    } finally {
      setWithdrawing("");
    }
  }

  // =====================================
  // SEARCH AVAILABLE LISTINGS
  // =====================================

  const filteredListings = availableListings.filter(
    (listing) => {
      const hostelName =
        listing.hostel?.hostelName ||
        listing.hostel?.name ||
        "";

      const text = [
        listing.title,
        listing.description,
        hostelName,
        listing.hostel?.location,
        listing.hostel?.city,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(
        search.toLowerCase()
      );
    }
  );

  // =====================================
  // RENDER
  // =====================================

  return (
    <div style={styles.page}>

      <h1 style={styles.heading}>
        Student Bed Sharing
      </h1>

      <p style={styles.subtitle}>
        Find an available bed or offer your booked bed
        to another student.
      </p>

      {/* ERROR MESSAGE */}

      {error && (
        <div style={styles.error}>
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div style={styles.success}>
          {success}
        </div>
      )}

      {/* =====================================
          TABS
      ===================================== */}

      <div style={styles.tabs}>

        <button
          style={{
            ...styles.tab,
            ...(activeTab === "browse"
              ? styles.activeTab
              : {}),
          }}
          onClick={() => {
            setActiveTab("browse");
            setError("");
            setSuccess("");
            loadAvailableListings();
          }}
        >
          Browse Beds
        </button>

        <button
          style={{
            ...styles.tab,
            ...(activeTab === "create"
              ? styles.activeTab
              : {}),
          }}
          onClick={() => {
            setActiveTab("create");
            setError("");
            setSuccess("");
            loadBookings();
          }}
        >
          Offer My Bed
        </button>

        <button
          style={{
            ...styles.tab,
            ...(activeTab === "my-listings"
              ? styles.activeTab
              : {}),
          }}
          onClick={() => {
            setActiveTab("my-listings");
            setError("");
            setSuccess("");
            loadMyListings();
          }}
        >
          My Listings
        </button>

      </div>

      {/* =====================================
          BROWSE BEDS
      ===================================== */}

      {activeTab === "browse" && (
        <section>

          <div style={styles.card}>

            <h2>Find Available Beds</h2>

            <input
              style={styles.input}
              type="text"
              placeholder="Search by hostel name or description..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <button
              style={styles.button}
              onClick={loadAvailableListings}
              disabled={loadingAvailable}
            >
              {loadingAvailable
                ? "Refreshing..."
                : "Refresh Available Beds"}
            </button>

          </div>

          {loadingAvailable &&
          availableListings.length === 0 ? (
            <div style={styles.card}>
              Loading available beds...
            </div>
          ) : filteredListings.length === 0 ? (
            <div style={styles.card}>
              No available bed listings found.
            </div>
          ) : (
            filteredListings.map((listing) => (
              <div
                style={styles.card}
                key={listing._id}
              >

                <h3>{listing.title}</h3>

                <p>
                  <strong>Hostel:</strong>{" "}
                  {listing.hostel?.hostelName || "Hostel"}
                </p>

                <p>
                  <strong>Location:</strong>{" "}
                  {listing.hostel?.location || "Not specified"}
                </p>

                <p>
                  <strong>Description:</strong>{" "}
                  {listing.description}
                </p>

                <p>
                  <strong>Monthly Rent:</strong> PKR{" "}
                  {Number(
                    listing.monthlyRent || 0
                  ).toLocaleString()}
                </p>

                <p>
                  <strong>Available From:</strong>{" "}
                  {formatDate(listing.availableFrom)}
                </p>

                <p>
                  <strong>Preferred Gender:</strong>{" "}
                  {listing.preferredGender || "Not specified"}
                </p>

                <p>
                  <strong>Contact:</strong>{" "}
                  {listing.contactNumber || "Not provided"}
                </p>

                <div style={styles.info}>
                  This listing has been approved by the hostel owner.
                  Contact the student for further details.
                </div>

              </div>
            ))
          )}

        </section>
      )}

      {/* =====================================
          OFFER MY BED
      ===================================== */}

      {activeTab === "create" && (
        <section style={styles.card}>

          <h2>Offer Your Booked Bed</h2>

          <p style={{ color: "#64748b" }}>
            Select your approved booking and the exact bed
            assigned to you.
          </p>

          {loadingBookings ? (
            <p>Loading your bookings...</p>
          ) : eligibleBookings.length === 0 ? (
            <div style={styles.info}>
              No eligible approved online booking was found.
            </div>
          ) : (

            <form onSubmit={handleCreateListing}>

              {/* BOOKING */}

              <label style={styles.label}>
                Select Your Booking
              </label>

              <select
                style={styles.input}
                name="bookingId"
                value={form.bookingId}
                onChange={updateForm}
                required
              >

                <option value="">
                  Select booking
                </option>

                {eligibleBookings.map((booking) => (
                  <option
                    key={booking._id}
                    value={getId(booking._id)}
                  >
                    {booking.hostel?.hostelName || "Hostel"}
                    {" "}— Approved
                  </option>
                ))}

              </select>

              {/* BED */}

              <label style={styles.label}>
                Select Exact Bed
              </label>

              <select
                style={styles.input}
                name="bedId"
                value={form.bedId}
                onChange={updateForm}
                disabled={
                  !form.bookingId ||
                  selectedBeds.length === 0
                }
                required
              >

                <option value="">
                  {!form.bookingId
                    ? "First select your booking"
                    : selectedBeds.length > 0
                      ? "Select your assigned bed"
                      : "No assigned bed found"}
                </option>

                {selectedBeds.map((bed) => (
                  <option
                    key={bed._id}
                    value={bed._id}
                  >
                    {bed.roomName} — {bed.bedName}
                  </option>
                ))}

              </select>

              {form.bookingId &&
                selectedBeds.length === 0 && (
                  <div style={styles.info}>
                    Booking mil gayi hai, lekin uske actual
                    occupied bed ka record match nahi hua.
                    Is booking ki bed assignment backend mein
                    verify karni hogi.
                  </div>
                )}

              {/* TITLE */}

              <label style={styles.label}>
                Listing Title
              </label>

              <input
                style={styles.input}
                name="title"
                value={form.title}
                onChange={updateForm}
                placeholder="Example: Bed available near Iqra University"
                maxLength={120}
                required
              />

              {/* DESCRIPTION */}

              <label style={styles.label}>
                Description
              </label>

              <textarea
                style={{
                  ...styles.input,
                  minHeight: "110px",
                }}
                name="description"
                value={form.description}
                onChange={updateForm}
                placeholder="Provide details about the bed and room..."
                maxLength={1500}
                required
              />

              {/* RENT */}

              <label style={styles.label}>
                Monthly Rent (PKR)
              </label>

              <input
                style={styles.input}
                type="number"
                name="monthlyRent"
                value={form.monthlyRent}
                onChange={updateForm}
                min="0"
                required
              />

              {/* DATE */}

              <label style={styles.label}>
                Available From
              </label>

              <input
                style={styles.input}
                type="date"
                name="availableFrom"
                value={form.availableFrom}
                onChange={updateForm}
                min={today}
                required
              />

              {/* GENDER */}

              <label style={styles.label}>
                Preferred Gender
              </label>

              <select
                style={styles.input}
                name="preferredGender"
                value={form.preferredGender}
                onChange={updateForm}
              >

                <option value="both">
                  Both
                </option>

                <option value="male">
                  Male
                </option>

                <option value="female">
                  Female
                </option>

              </select>

              {/* CONTACT */}

              <label style={styles.label}>
                Contact Number
              </label>

              <input
                style={styles.input}
                type="tel"
                name="contactNumber"
                value={form.contactNumber}
                onChange={updateForm}
                placeholder="03XXXXXXXXX"
                required
              />

              {/* SUBMIT */}

              <button
                style={{
                  ...styles.button,
                  opacity:
                    submitting || selectedBeds.length === 0
                      ? 0.6
                      : 1,
                }}
                type="submit"
                disabled={
                  submitting ||
                  selectedBeds.length === 0
                }
              >
                {submitting
                  ? "Submitting Request..."
                  : "Submit for Owner Approval"}
              </button>

              <div style={styles.info}>
                Your listing will remain private until
                the hostel owner approves your request.
              </div>

            </form>

          )}

        </section>
      )}

      {/* =====================================
          MY LISTINGS
      ===================================== */}

      {activeTab === "my-listings" && (
        <section>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "20px",
            }}
          >

            <h2>My Bed Listings</h2>

            <button
              style={styles.refreshButton}
              onClick={() => {
                loadMyListings();
                loadAvailableListings();
              }}
              disabled={loadingMyListings}
            >
              {loadingMyListings
                ? "Refreshing..."
                : "Refresh My Listings"}
            </button>

          </div>

          {loadingMyListings &&
          myListings.length === 0 ? (
            <div style={styles.card}>
              Loading your bed listings...
            </div>
          ) : myListings.length === 0 ? (
            <div style={styles.card}>
              You have not created any bed listings yet.
            </div>
          ) : (

            myListings.map((listing) => {

              const statusInfo = getListingStatus(
                listing.status
              );

              const canWithdraw =
                listing.isActive === true &&
                [
                  "available",
                  "owner_approval_pending",
                ].includes(listing.status);

              return (
                <div
                  style={styles.card}
                  key={listing._id}
                >

                  <h3>{listing.title}</h3>

                  <p>
                    <strong>Request ID:</strong>{" "}
                    {listing._id}
                  </p>

                  <p>
                    <strong>Hostel:</strong>{" "}
                    {listing.hostel?.hostelName || "Hostel"}
                  </p>

                  <p>
                    <strong>Description:</strong>{" "}
                    {listing.description}
                  </p>

                  <p>
                    <strong>Monthly Rent:</strong> PKR{" "}
                    {Number(
                      listing.monthlyRent || 0
                    ).toLocaleString()}
                  </p>

                  <p>
                    <strong>Available From:</strong>{" "}
                    {formatDate(listing.availableFrom)}
                  </p>

                  <p>
                    <strong>Submitted On:</strong>{" "}
                    {formatDate(listing.createdAt)}
                  </p>

                  {/* STATUS */}

                  <div
                    style={{
                      ...styles.status,
                      color: statusInfo.color,
                      background: statusInfo.background,
                    }}
                  >
                    {statusInfo.label}
                  </div>

                  {/* PENDING INFORMATION */}

                  {listing.status === "owner_approval_pending" && (
                    <div style={styles.info}>
                      Your request has been submitted successfully.
                      Please wait until the hostel owner approves
                      or rejects it.
                    </div>
                  )}

                  {/* APPROVED INFORMATION */}

                  {listing.status === "available" && (
                    <div style={styles.success}>
                      Congratulations! Your hostel owner has
                      approved this listing. It is now available
                      for other students to view.
                    </div>
                  )}

                  {/* REJECTED INFORMATION */}

                  {listing.status === "rejected" && (
                    <div style={styles.error}>
                      Your hostel owner has rejected this listing.
                    </div>
                  )}

                  {/* WITHDRAW BUTTON */}

                  {canWithdraw && (
                    <button
                      style={{
                        ...styles.withdrawButton,
                        opacity:
                          withdrawing === listing._id
                            ? 0.6
                            : 1,
                      }}
                      disabled={
                        withdrawing === listing._id
                      }
                      onClick={() =>
                        withdrawListing(listing._id)
                      }
                    >
                      {withdrawing === listing._id
                        ? "Withdrawing..."
                        : "Withdraw Listing"}
                    </button>
                  )}

                </div>
              );
            })

          )}

        </section>
      )}

    </div>
  );
}