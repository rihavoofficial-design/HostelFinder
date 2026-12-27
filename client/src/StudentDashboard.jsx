import { useState, useEffect, useMemo, useCallback } from "react";
import "./StudentDashboard.css";
import HostelDetails from "./HostelDetails";
import NotificationBell from "./NotificationBell";
import BedSharing from "./components/BedSharing";
import GoogleHostelMap from "./components/GoogleHostelMap";
import TransportOptions from "./components/TransportOptions";
import FoodOptions from "./components/FoodOptions";
import StudentProfile from "./StudentProfile";
import RihavoAIAgent from "./components/RihavoAIAgent";
import ChatWidget from "./components/ChatWidget";

const API_URL = "https://rihavo-api.vercel.app";

const paymentStyles = `
.payment-action-card {
  margin-top: 14px;
  padding: 15px;
  border: 1px solid #dbeafe;
  border-radius: 10px;
  background: #f8fbff;
}
.payment-action-card p { margin: 5px 0; }
.payment-status-text { font-weight: 700; text-transform: capitalize; }
.payment-status-text.paid { color: #15803d; }
.payment-status-text.pending, .payment-status-text.initiated { color: #b45309; }
.payment-status-text.failed, .payment-status-text.cancelled { color: #b91c1c; }
.payment-status-text.refunded { color: #6d28d9; }
.pay-now-button, .payment-refresh-button {
  border: 0;
  border-radius: 8px;
  padding: 10px 16px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 9px;
}
.pay-now-button { background: #2563eb; color: #fff; }
.pay-now-button:hover { background: #1d4ed8; }
.pay-now-button:disabled { opacity: .6; cursor: not-allowed; }
.payment-refresh-button { background: #e2e8f0; color: #17345b; }
.my-payments-section { margin: 28px 0; }
.payment-history-card {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  margin: 12px 0;
}
.payment-history-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.payment-history-card p { margin: 7px 0; }
.payment-note { color: #64748b; font-size: 13px; }
@media (max-width: 600px) {
  .payment-history-card { padding: 13px; }
}
`;

const dashboardLayoutStyles = `
.student-dashboard-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  margin: 0 auto 26px;
  max-width: 1240px;
  overflow-x: auto;
  background: #ffffff;
  border: 1px solid #e5eaf1;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 35, 65, 0.06);
  scrollbar-width: thin;
}
.student-dashboard-nav button {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 46px;
  padding: 0 17px;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  color: #526176;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background .18s ease, color .18s ease, border-color .18s ease;
}
.student-dashboard-nav button:hover {
  background: #f0fdfa;
  color: #0f766e;
}
.student-dashboard-nav button.active {
  background: #0f766e;
  border-color: #0f766e;
  color: #ffffff;
  box-shadow: 0 5px 12px rgba(15, 118, 110, .18);
}
.student-dashboard-nav .student-nav-icon {
  font-size: 17px;
  line-height: 1;
}
.student-dashboard-nav .student-nav-count {
  display: inline-flex;
  min-width: 20px;
  height: 20px;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(255,255,255,.2);
  font-size: 11px;
}
.student-view-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 4px 0 22px;
  flex-wrap: wrap;
}
.student-view-heading h2 {
  margin: 4px 0 6px;
  color: #14243a;
  font-size: clamp(22px, 3vw, 29px);
}
.student-view-heading p {
  margin: 0;
  color: #64748b;
}
.student-view-eyebrow {
  color: #0f766e;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .12em;
}
.student-overview-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin: 22px 0 28px;
}
.student-overview-action {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  width: 100%;
  min-height: 104px;
  padding: 18px;
  text-align: left;
  border: 1px solid #e5eaf1;
  border-radius: 15px;
  background: #fff;
  color: #183047;
  cursor: pointer;
  box-shadow: 0 5px 18px rgba(15,35,65,.045);
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.student-overview-action:hover {
  transform: translateY(-2px);
  border-color: #99d5ce;
  box-shadow: 0 10px 24px rgba(15,35,65,.08);
}
.student-overview-action-icon {
  display: grid;
  place-items: center;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #e8f7f5;
  font-size: 20px;
}
.student-overview-action strong {
  display: block;
  margin: 1px 0 5px;
  font-size: 14px;
}
.student-overview-action small {
  display: block;
  color: #718096;
  font-size: 12px;
  line-height: 1.5;
}
.student-feature-view {
  min-height: 55vh;
}
@media (max-width: 760px) {
  .student-dashboard-nav {
    margin: 0 12px 20px;
    border-radius: 13px;
  }
  .student-dashboard-nav button {
    min-height: 42px;
    padding: 0 13px;
    font-size: 13px;
  }
  .student-overview-actions {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .student-view-heading {
    align-items: flex-start;
  }
}
`;

function getImageUrl(image) {
  if (!image) return "";
  if (image.startsWith("http")) return image;

  return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
}

/* =========================================
   OVERVIEW HOSTEL AND ROOM GALLERY DATA
========================================= */

const overviewInspiration = [
  {
    id: "modern-hostel",
    title: "Modern Hostel Living",
    subtitle: "Explore attractive student accommodation",
    category: "Hostel Exterior",
    image: "/hostel-gallery/modern-hostel.jpg",
  },
  {
    id: "luxury-bedroom",
    title: "Comfortable Bedrooms",
    subtitle: "A peaceful place to relax and recharge",
    category: "Private Rooms",
    image: "/hostel-gallery/luxury-bedroom.jpg",
  },
  {
    id: "shared-room",
    title: "Shared Student Rooms",
    subtitle: "Explore affordable shared accommodation",
    category: "Shared Rooms",
    image: "/hostel-gallery/shared-room.jpg",
  },
  {
    id: "study-area",
    title: "Study & Learning Space",
    subtitle: "A comfortable environment for studying",
    category: "Study Area",
    image: "/hostel-gallery/study-area.jpg",
  },
  {
    id: "hostel-lounge",
    title: "Student Common Lounge",
    subtitle: "Relax and connect with other students",
    category: "Common Area",
    image: "/hostel-gallery/hostel-lounge.jpg",
  },
];

function StudentDashboard({ onLogout, initialSearch = "" }) {
  const [user, setUser] = useState(null);
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hostelError, setHostelError] = useState("");
  const [selectedHostel, setSelectedHostel] = useState(null);

  const [myBookings, setMyBookings] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingError, setBookingError] = useState("");
  const [cancellingBookingId, setCancellingBookingId] = useState(null);

  // Online Payment States
  const [myPayments, setMyPayments] = useState([]);
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [creatingPaymentId, setCreatingPaymentId] = useState(null);

  const [search, setSearch] = useState(initialSearch);
  const [city, setCity] = useState("");
  const [gender, setGender] = useState("");
  const [roomType, setRoomType] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [sortBy, setSortBy] = useState("");

  const [activeTab, setActiveTab] = useState("hostels");
  const [dashboardSection, setDashboardSection] = useState("overview");
  const [showBedSharing, setShowBedSharing] = useState(false);
  const [chatHostelId, setChatHostelId] = useState("");

  // Service Request States
  const [myServiceRequests, setMyServiceRequests] = useState([]);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceError, setServiceError] = useState("");
  const [serviceMessage, setServiceMessage] = useState("");

// Update user information after profile is saved
const handleProfileUpdated = useCallback((updatedUser) => {
  setUser(updatedUser);
  localStorage.setItem("user", JSON.stringify(updatedUser));
}, []);

  const [serviceForm, setServiceForm] = useState({
    serviceCategory: "cleaning",
    title: "",
    description: "",
    serviceArea: "",
    serviceAddress: "",
    contactNumber: "",
    preferredDate: ""
  });

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rihavoFavorites") || "[]");
    } catch {
      return [];
    }
  });

  // Rating and Review States
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [reviewSubmittingId, setReviewSubmittingId] = useState(null);
  const [reviewError, setReviewError] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");

  // Load saved user
  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  // Fetch Hostels
  const fetchHostels = async () => {
    try {
      setLoading(true);
      setHostelError("");

      const response = await fetch(`${API_URL}/api/hostels`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load hostels.");
      }

      setHostels(data.hostels || []);
    } catch (error) {
      setHostelError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Student Bookings
  const fetchMyBookings = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setBookingError("Please login to view your bookings.");
      setBookingLoading(false);
      return;
    }

    try {
      setBookingLoading(true);
      setBookingError("");

      const response = await fetch(
        `${API_URL}/api/bookings/my-bookings`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setMyBookings(data.bookings || []);
    } catch (error) {
      setBookingError(error.message);
    } finally {
      setBookingLoading(false);
    }
  }, []);

  // Fetch Student Payment History
  const fetchMyPayments = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setPaymentError("Please login to view your payments.");
      setPaymentLoading(false);
      return;
    }

    try {
      setPaymentLoading(true);
      setPaymentError("");

      const response = await fetch(
        `${API_URL}/api/payments/my-payments`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load payment history.");
      }

      setMyPayments(data.payments || []);
    } catch (error) {
      setPaymentError(error.message);
    } finally {
      setPaymentLoading(false);
    }
  }, []);

  // Fetch Student Service Requests
  const fetchMyServiceRequests = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setServiceError("Please login to view your service requests.");
      return;
    }

    try {
      setServiceLoading(true);
      setServiceError("");

      const response = await fetch(
        `${API_URL}/api/services/my-requests`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load service requests."
        );
      }

      setMyServiceRequests(data.requests || []);
    } catch (error) {
      setServiceError(error.message);
    } finally {
      setServiceLoading(false);
    }
  }, []);

  // Initial Dashboard Loading
  useEffect(() => {
    fetchHostels();
    fetchMyBookings();
    fetchMyServiceRequests();
    fetchMyPayments();
  }, [
    fetchMyBookings,
    fetchMyServiceRequests,
    fetchMyPayments
  ]);

  // Save Favourites
  useEffect(() => {
    localStorage.setItem("rihavoFavorites", JSON.stringify(favorites));
  }, [favorites]);

  

  // Cancel Hostel Booking
  const handleCancelBooking = async (booking) => {
    const canCancel = ["pending", "approved"].includes(booking.status);

    if (!canCancel) return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel your booking for "${
        booking.hostel?.hostelName || "this hostel"
      }"?`
    );

    if (!confirmed) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setBookingError("Your session has expired. Please login again.");
      return;
    }

    try {
      setCancellingBookingId(booking._id);
      setBookingError("");

      const response = await fetch(
        `${API_URL}/api/bookings/${booking._id}/cancel`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel booking.");
      }

      await fetchMyBookings();

      window.alert(data.message || "Booking cancelled successfully.");
    } catch (error) {
      setBookingError(error.message);
    } finally {
      setCancellingBookingId(null);
    }
  };

  // Start or resume a Safepay checkout session
  const handlePayNow = async ({
    bookingId,
    serviceRequestId,
    sourceId,
    existingPayment
  }) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setPaymentError("Your session has expired. Please login again.");
      return;
    }

    if (existingPayment?.status === "pending" && existingPayment?.checkoutUrl) {
      window.location.assign(existingPayment.checkoutUrl);
      return;
    }

    try {
      setCreatingPaymentId(sourceId);
      setPaymentError("");
      setPaymentMessage("");

      const response = await fetch(`${API_URL}/api/payments/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...(bookingId ? { bookingId } : {}),
          ...(serviceRequestId ? { serviceRequestId } : {})
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to start payment.");
      }

      const checkoutUrl = data.payment?.checkoutUrl;

      if (!checkoutUrl) {
        throw new Error("Safepay checkout URL was not returned by the server.");
      }

      window.location.assign(checkoutUrl);
    } catch (error) {
      setPaymentError(error.message);
      await fetchMyPayments();
    } finally {
      setCreatingPaymentId(null);
    }
  };

  const findPaymentForBooking = (bookingId) =>
    myPayments.find((payment) => {
      const relatedId = payment.booking?._id || payment.booking;
      return String(relatedId || "") === String(bookingId);
    });

  const findPaymentForService = (requestId) =>
    myPayments.find((payment) => {
      const relatedId =
        payment.serviceRequest?._id || payment.serviceRequest;

      return String(relatedId || "") === String(requestId);
    });

  const formatPaymentStatus = (status) => {
    if (!status) return "Not paid";
    return status.replaceAll("_", " ");
  };

  // Service Form Change
  const handleServiceFormChange = (e) => {
    const { name, value } = e.target;

    setServiceForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Create Service Request
  const handleCreateServiceRequest = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setServiceError("Your session has expired. Please login again.");
      return;
    }

    try {
      setServiceError("");
      setServiceMessage("");

      const response = await fetch(`${API_URL}/api/services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(serviceForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit service request."
        );
      }

      setServiceMessage(
        data.message || "Service request submitted successfully."
      );

      setServiceForm({
        serviceCategory: "cleaning",
        title: "",
        description: "",
        serviceArea: "",
        serviceAddress: "",
        contactNumber: "",
        preferredDate: ""
      });

      await fetchMyServiceRequests();
    } catch (error) {
      setServiceError(error.message);
    }
  };

  // Cancel Service Request
  const handleCancelServiceRequest = async (requestId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this service request?"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setServiceError("Please login again.");
      return;
    }

    try {
      setServiceError("");
      setServiceMessage("");

      const response = await fetch(
        `${API_URL}/api/services/${requestId}/cancel`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel request.");
      }

      setServiceMessage(
        data.message || "Service request cancelled successfully."
      );

      await fetchMyServiceRequests();
    } catch (error) {
      setServiceError(error.message);
    }
  };

  // Review Form Change
  const handleReviewChange = (requestId, field, value) => {
    setReviewDrafts((previous) => ({
      ...previous,
      [requestId]: {
        rating: previous[requestId]?.rating || "5",
        comment: previous[requestId]?.comment || "",
        [field]: value
      }
    }));
  };

  // Submit Service Review
  const handleSubmitReview = async (requestId) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setReviewError("Your session has expired. Please login again.");
      return;
    }

    const draft = reviewDrafts[requestId] || {
      rating: "5",
      comment: ""
    };

    try {
      setReviewSubmittingId(requestId);
      setReviewError("");
      setReviewMessage("");

      const response = await fetch(`${API_URL}/api/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceRequestId: requestId,
          rating: Number(draft.rating),
          comment: draft.comment
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setReviewMessage("Thank you! Your review has been submitted.");

      await fetchMyServiceRequests();
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setReviewSubmittingId(null);
    }
  };

  // Filter Hostels
  const filteredHostels = useMemo(() => {
    let result = hostels.filter((hostel) => {
      const searchText = search.trim().toLowerCase();

      const searchableText = [
        hostel.hostelName,
        hostel.city,
        hostel.location,
        hostel.description
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      const matchesCity =
        !city || hostel.city?.toLowerCase() === city.toLowerCase();

      const matchesGender =
        !gender || hostel.gender?.toLowerCase() === gender.toLowerCase();

      const matchesRoom =
        !roomType ||
        hostel.roomType?.toLowerCase() === roomType.toLowerCase();

      const rent = Number(hostel.monthlyRent || 0);

      const matchesMinRent =
        minRent === "" || rent >= Number(minRent);

      const matchesMaxRent =
        maxRent === "" || rent <= Number(maxRent);

      return (
        matchesSearch &&
        matchesCity &&
        matchesGender &&
        matchesRoom &&
        matchesMinRent &&
        matchesMaxRent
      );
    });

    if (sortBy === "low") {
      result.sort((a, b) => a.monthlyRent - b.monthlyRent);
    } else if (sortBy === "high") {
      result.sort((a, b) => b.monthlyRent - a.monthlyRent);
    } else if (sortBy === "newest") {
      result.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    return result;
  }, [
    hostels,
    search,
    city,
    gender,
    roomType,
    minRent,
    maxRent,
    sortBy
  ]);

  // Favourite Hostels
  const favoriteHostels = useMemo(
    () => hostels.filter((hostel) => favorites.includes(hostel._id)),
    [hostels, favorites]
  );

  const toggleFavorite = (hostelId) => {
    setFavorites((previous) =>
      previous.includes(hostelId)
        ? previous.filter((id) => id !== hostelId)
        : [...previous, hostelId]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setCity("");
    setGender("");
    setRoomType("");
    setMinRent("");
    setMaxRent("");
    setSortBy("");
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "approved":
        return "status-approved";
      case "rejected":
        return "status-rejected";
      case "cancelled":
        return "status-cancelled";
      default:
        return "status-pending";
    }
  };

  const displayedHostels =
    activeTab === "favorites" ? favoriteHostels : filteredHostels;

  if (selectedHostel) {
  return (
    <HostelDetails
      hostel={selectedHostel}
      onBack={() => setSelectedHostel(null)}
      onMessageOwner={(hostelId) => {
        setSelectedHostel(null);
        setChatHostelId(hostelId);
      }}
    />
  );
}

  return (
    <div className="dashboard-page">
      <style>{paymentStyles}{dashboardLayoutStyles}</style>

      {/* HEADER */}
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <h2>
            RIHAVO<span>.</span>
          </h2>
          <small>Find Your Place. Live Your Way.</small>
        </div>

        <div className="dashboard-header-right">
          <span className="dashboard-user-name">
            {user?.fullName || "Student"}
          </span>

          <NotificationBell />

          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      {/* WELCOME */}
      <section className="dashboard-welcome">
        <div>
          <span className="welcome-tag">STUDENT DASHBOARD</span>
          <h1>Welcome, {user?.fullName || "Student"}!</h1>
          <p>Discover a place where you feel at home.</p>
        </div>
      </section>

      {/* STUDENT DASHBOARD NAVIGATION */}
      <nav
        className="student-dashboard-nav"
        aria-label="Student dashboard sections"
      >
        {[
          ["profile", "My Profile", "👤"],
          ["overview", "Overview", "▦"],
          ["hostels", "Find Hostels", "⌂"],
          ["bookings", "My Bookings", "▤"],
          ["payments", "Payments", "₹"],
          ["services", "Services", "⚙"],
          ["transport", "Transport", "🚕"],
          ["bed-sharing", "Bed Sharing", "🛏"],
          ["food", "Food & Dining", "🍔"],
        ].map(([section, label, icon]) => {
          const isActive =
            section === "bed-sharing"
              ? showBedSharing
              : !showBedSharing && dashboardSection === section;

          return (
            <button
              type="button"
              key={section}
              className={isActive ? "active" : ""}
              onClick={() => {
                setShowBedSharing(section === "bed-sharing");
                setDashboardSection(section);

                if (section === "hostels") fetchHostels();
                if (section === "bookings") fetchMyBookings();
                if (section === "payments") fetchMyPayments();
                if (section === "services") fetchMyServiceRequests();
              }}
            >
              <span className="student-nav-icon">{icon}</span>
              {label}
            </button>
          );
        })}
      </nav>

      {showBedSharing ? (
        <main className="dashboard-content student-feature-view">
          <div className="student-view-heading">
            <div>
              <span className="student-view-eyebrow">RIHAVO COMMUNITY</span>
              <h2>Student Bed Sharing</h2>
              <p>
                Browse available beds or manage your own bed-sharing listings.
              </p>
            </div>
          </div>

          <BedSharing />
        </main>
      ) : (
      
        <main className="dashboard-content">


{dashboardSection === "profile" && (
  <StudentProfile
    user={user}
    onProfileUpdated={handleProfileUpdated}
  />
)}
          {/* =================================
    DASHBOARD OVERVIEW
================================= */}
{dashboardSection === "overview" && (
  <>
    <div className="student-view-heading">
      <div>
        <span className="student-view-eyebrow">
          YOUR RIHAVO SPACE
        </span>
        <h2>Dashboard Overview</h2>
        <p>
          Your hostel search, bookings and account activity in one
          organized place.
        </p>
      </div>
    </div>

    {/* PREMIUM STUDENT LIVING HERO */}
    <section className="overview-living-hero">
      <div className="overview-living-content">
        <span>WELCOME TO RIHAVO LIVING</span>

        <h2>
          Find a Place That
          <br />
          Feels Like Home.
        </h2>

        <p>
          Explore student hostels, comfortable rooms and
          accommodation options around your university.
        </p>

        <button
          type="button"
          onClick={() => {
            setDashboardSection("hostels");
            setShowBedSharing(false);
            fetchHostels();
          }}
        >
          Explore Hostels →
        </button>
      </div>

      <div className="overview-living-image">
        <img
          src="/hostel-gallery/modern-hostel.jpg"
          alt="AI-generated concept image of a modern student hostel"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />

        <div className="overview-image-label">
          <strong>Student Living Inspiration</strong>
          <span>Explore your future home</span>
        </div>
      </div>
    </section>

    {/* DASHBOARD CARDS */}
    <section className="dashboard-cards">
      <div className="dashboard-card">
        <span className="dashboard-card-icon">🏠</span>
        <div>
          <p>Available Hostels</p>
          <h3>{hostels.length}</h3>
        </div>
      </div>

      <div className="dashboard-card">
        <span className="dashboard-card-icon">📋</span>
        <div>
          <p>My Bookings</p>
          <h3>{myBookings.length}</h3>
        </div>
      </div>

      <div className="dashboard-card">
        <span className="dashboard-card-icon">❤️</span>
        <div>
          <p>My Favourites</p>
          <h3>{favorites.length}</h3>
        </div>
      </div>
    </section>

    {/* QUICK ACTIONS */}
    <section
      className="student-overview-actions"
      aria-label="Quick actions"
    >
      <button
        type="button"
        className="student-overview-action"
        onClick={() => {
          setDashboardSection("hostels");
          setShowBedSharing(false);
          fetchHostels();
        }}
      >
        <span className="student-overview-action-icon">🏠</span>
        <span>
          <strong>Explore Hostels</strong>
          <small>
            Search by city, rent, room type and accommodation
            preference.
          </small>
        </span>
      </button>

      <button
        type="button"
        className="student-overview-action"
        onClick={() => {
          setDashboardSection("bookings");
          setShowBedSharing(false);
          fetchMyBookings();
        }}
      >
        <span className="student-overview-action-icon">📋</span>
        <span>
          <strong>Track My Bookings</strong>
          <small>
            Review booking status, payment readiness and check-in
            details.
          </small>
        </span>
      </button>

      <button
        type="button"
        className="student-overview-action"
        onClick={() => {
          setDashboardSection("bed-sharing");
          setShowBedSharing(true);
        }}
      >
        <span className="student-overview-action-icon">🛏️</span>
        <span>
          <strong>Bed Sharing</strong>
          <small>
            Manage your bed offer or find an owner-approved listing.
          </small>
        </span>
      </button>
    </section>
  </>
)}

          {/* FOOD SECTION */}
          {dashboardSection === "food" && (
            <section className="student-feature-view">
              <FoodOptions />
            </section>
          )}

          {/* MY BOOKINGS */}
          {dashboardSection === "bookings" && (
            <section className="my-bookings-section">
              <div className="dashboard-section-heading">
                <div>
                  <span className="section-eyebrow">YOUR ACTIVITY</span>
                  <h2>My Booking Requests</h2>
                </div>

                {!bookingLoading && (
                  <button
                    className="refresh-bookings-btn"
                    onClick={fetchMyBookings}
                  >
                    ↻ Refresh
                  </button>
                )}
              </div>

              {bookingLoading ? (
                <p className="dashboard-message">Loading your bookings...</p>
              ) : bookingError ? (
                <div className="dashboard-error">
                  <p>{bookingError}</p>
                  <button onClick={fetchMyBookings}>Try Again</button>
                </div>
              ) : myBookings.length === 0 ? (
                <div className="dashboard-empty">
                  <span>📋</span>
                  <h3>No booking requests yet</h3>
                  <p>Your hostel booking requests will appear here.</p>
                </div>
              ) : (
                <div className="my-bookings-list">
                  {myBookings.map((booking) => {
                    const canCancel = ["pending", "approved"].includes(
                      booking.status
                    );

                    return (
                      <article className="my-booking-card" key={booking._id}>
                        <div className="booking-card-top">
                          <h3>
                            {booking.hostel?.hostelName ||
                              "Hostel no longer available"}
                          </h3>

                          <span className={getStatusClass(booking.status)}>
                            {booking.status}
                          </span>
                        </div>

                        <p>
                          <strong>Location:</strong>{" "}
                          {booking.hostel?.location || "Not available"}
                        </p>

                        <p>
                          <strong>City:</strong>{" "}
                          {booking.hostel?.city || "Not available"}
                        </p>

                        <p>
                          <strong>Check-in:</strong>{" "}
                          {booking.checkInDate
                            ? new Date(
                                booking.checkInDate
                              ).toLocaleDateString()
                            : "Not available"}
                        </p>

                        <p>
                          <strong>Requested Beds:</strong>{" "}
                          {booking.requestedBeds}
                        </p>

                        <p>
                          <strong>Estimated Monthly Rent:</strong>{" "}
                          PKR{" "}
                          {Number(booking.totalAmount || 0).toLocaleString()}
                        </p>

                        {(() => {
                          const bookingPayment = findPaymentForBooking(
                            booking._id
                          );

                          return (
                            <div className="payment-action-card">
                              <p>
                                <strong>Payment Status:</strong>{" "}
                                <span
                                  className={`payment-status-text ${
                                    bookingPayment?.status || "unpaid"
                                  }`}
                                >
                                  {bookingPayment?.status
                                    ? formatPaymentStatus(
                                        bookingPayment.status
                                      )
                                    : "Not paid"}
                                </span>
                              </p>

                              {bookingPayment?.status === "paid" ? (
                                <p>✓ Hostel booking payment completed.</p>
                              ) : booking.status === "approved" ? (
                                <button
                                  type="button"
                                  className="pay-now-button"
                                  onClick={() =>
                                    handlePayNow({
                                      bookingId: booking._id,
                                      sourceId: booking._id,
                                      existingPayment: bookingPayment
                                    })
                                  }
                                  disabled={
                                    creatingPaymentId === booking._id
                                  }
                                >
                                  {creatingPaymentId === booking._id
                                    ? "Opening checkout..."
                                    : bookingPayment?.status === "pending"
                                      ? "Continue Payment"
                                      : `Pay Now · PKR ${Number(
                                          booking.totalAmount || 0
                                        ).toLocaleString()}`}
                                </button>
                              ) : (
                                <p className="payment-note">
                                  Online payment will be available after the
                                  hostel owner approves this booking.
                                </p>
                              )}
                            </div>
                          );
                        })()}

                        {canCancel && (
                          <div className="booking-card-actions">
                            <button
                              className="cancel-booking-btn"
                              onClick={() => handleCancelBooking(booking)}
                              disabled={
                                cancellingBookingId === booking._id
                              }
                            >
                              {cancellingBookingId === booking._id
                                ? "Cancelling..."
                                : "Cancel Booking"}
                            </button>
                          </div>
                        )}

                        {booking.status === "cancelled" && (
                          <p className="booking-cancelled-note">
                            This booking has been cancelled.
                          </p>
                        )}

                        {booking.status === "rejected" && (
                          <p className="booking-rejected-note">
                            This booking request was rejected by the hostel
                            owner.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TRANSPORT SECTION */}
          {dashboardSection === "transport" && (
            <section className="student-feature-view">
              <div className="student-view-heading">
                <div>
                  <span className="student-view-eyebrow">
                    TRAVEL AROUND YOUR CITY
                  </span>

                  <h2>Transport</h2>

                  <p>
                    Explore local public transport and book rides through
                    external transport providers.
                  </p>
                </div>
              </div>

              <TransportOptions />
            </section>
          )}

          {/* PAYMENT HISTORY */}
          {dashboardSection === "payments" && (
            <section className="my-payments-section">
              <div className="dashboard-section-heading">
                <div>
                  <span className="section-eyebrow">RIHAVO PAYMENTS</span>
                  <h2>My Payment History</h2>
                  <p>View your hostel and service payment transactions.</p>
                </div>

                <button
                  className="payment-refresh-button"
                  onClick={fetchMyPayments}
                  disabled={paymentLoading}
                >
                  {paymentLoading ? "Loading..." : "↻ Refresh Payments"}
                </button>
              </div>

              {paymentError && (
                <div className="dashboard-error">
                  <p>{paymentError}</p>
                </div>
              )}

              {paymentMessage && (
                <div className="service-success-message">
                  {paymentMessage}
                </div>
              )}

              {paymentLoading ? (
                <p className="dashboard-message">
                  Loading payment history...
                </p>
              ) : myPayments.length === 0 ? (
                <div className="dashboard-empty">
                  <span>💳</span>
                  <h3>No payments yet</h3>
                  <p>
                    Your completed and pending payments will appear here.
                  </p>
                </div>
              ) : (
                myPayments.map((payment) => (
                  <article
                    className="payment-history-card"
                    key={payment._id}
                  >
                    <div className="payment-history-top">
                      <h3>
                        {payment.booking
                          ? payment.booking?.hostel?.hostelName ||
                            "Hostel Booking"
                          : payment.serviceRequest?.title ||
                            "Service Payment"}
                      </h3>

                      <span
                        className={`payment-status-text ${payment.status}`}
                      >
                        {formatPaymentStatus(payment.status)}
                      </span>
                    </div>

                    <p>
                      <strong>Order ID:</strong> {payment.orderId}
                    </p>

                    <p>
                      <strong>Amount:</strong> PKR{" "}
                      {Number(payment.amount || 0).toLocaleString()}
                    </p>

                    <p>
                      <strong>Payment Date:</strong>{" "}
                      {new Date(payment.createdAt).toLocaleString()}
                    </p>

                    {payment.paidAt && (
                      <p>
                        <strong>Paid At:</strong>{" "}
                        {new Date(payment.paidAt).toLocaleString()}
                      </p>
                    )}

                    {payment.failureReason && (
                      <p className="payment-note">
                        <strong>Reason:</strong> {payment.failureReason}
                      </p>
                    )}
                  </article>
                ))
              )}
            </section>
          )}

          {/* STUDENT SERVICE REQUESTS */}
          {dashboardSection === "services" && (
            <section className="student-services-section">
              <div className="dashboard-section-heading">
                <div>
                  <span className="section-eyebrow">RIHAVO SERVICES</span>
                  <h2>Student Services</h2>
                  <p>Find service providers for your everyday needs.</p>
                </div>

                <button
                  className="refresh-bookings-btn"
                  onClick={fetchMyServiceRequests}
                  disabled={serviceLoading}
                >
                  {serviceLoading ? "Loading..." : "↻ Refresh"}
                </button>
              </div>

              {serviceError && (
                <div className="dashboard-error">
                  <p>{serviceError}</p>
                </div>
              )}

              {serviceMessage && (
                <div className="service-success-message">
                  {serviceMessage}
                </div>
              )}

              {reviewError && (
                <div className="dashboard-error">
                  {reviewError}
                </div>
              )}

              {reviewMessage && (
                <div className="service-success-message">
                  {reviewMessage}
                </div>
              )}

              <div className="student-service-form-card">
                <h3>Request a Service</h3>

                <form onSubmit={handleCreateServiceRequest}>
                  <label>Service Category</label>

                  <select
                    name="serviceCategory"
                    value={serviceForm.serviceCategory}
                    onChange={handleServiceFormChange}
                    required
                  >
                    <option value="cleaning">Cleaning</option>
                    <option value="electrician">Electrician</option>
                    <option value="plumber">Plumber</option>
                    <option value="laundry">Laundry</option>
                    <option value="water_supplier">Water Supplier</option>
                    <option value="internet_technician">
                      Internet Technician
                    </option>
                    <option value="carpenter">Carpenter</option>
                    <option value="security">Security</option>
                    <option value="other">Other</option>
                  </select>

                  <label>Request Title</label>

                  <input
                    name="title"
                    value={serviceForm.title}
                    onChange={handleServiceFormChange}
                    placeholder="Example: Room cleaning required"
                    maxLength={100}
                    required
                  />

                  <label>Description</label>

                  <textarea
                    name="description"
                    value={serviceForm.description}
                    onChange={handleServiceFormChange}
                    placeholder="Explain what service you need..."
                    maxLength={2000}
                    required
                  />

                  <label>Service Area</label>

                  <input
                    name="serviceArea"
                    value={serviceForm.serviceArea}
                    onChange={handleServiceFormChange}
                    placeholder="Example: Your area or locality"
                    required
                  />

                  <label>Complete Address</label>

                  <textarea
                    name="serviceAddress"
                    value={serviceForm.serviceAddress}
                    onChange={handleServiceFormChange}
                    placeholder="Enter your complete address"
                    required
                  />

                  <label>Contact Number</label>

                  <input
                    type="tel"
                    name="contactNumber"
                    value={serviceForm.contactNumber}
                    onChange={handleServiceFormChange}
                    placeholder="Your contact number"
                    required
                  />

                  <label>Preferred Service Date</label>

                  <input
                    type="date"
                    name="preferredDate"
                    value={serviceForm.preferredDate}
                    onChange={handleServiceFormChange}
                    min={getPakistanToday()}
                    required
                  />

                  <button type="submit">
                    Submit Service Request
                  </button>
                </form>
              </div>

              <div className="student-service-requests">
                <h3>My Service Requests</h3>

                {serviceLoading ? (
                  <p>Loading your service requests...</p>
                ) : myServiceRequests.length === 0 ? (
                  <div className="dashboard-empty">
                    <span>🛠️</span>
                    <h3>No service requests yet</h3>
                    <p>
                      Your submitted service requests will appear here.
                    </p>
                  </div>
                ) : (
                  myServiceRequests.map((request) => {
                    const servicePayment = findPaymentForService(
                      request._id
                    );

                    return (
                      <article
                        className="student-service-request-card"
                        key={request._id}
                      >
                        <h3>{request.title}</h3>

                        <span
                          className={`student-service-status ${request.status}`}
                        >
                          {request.status.replaceAll("_", " ")}
                        </span>

                        <p>
                          <strong>Category:</strong>{" "}
                          {request.serviceCategory.replaceAll("_", " ")}
                        </p>

                        <p>
                          <strong>Description:</strong>{" "}
                          {request.description}
                        </p>

                        <p>
                          <strong>Area:</strong> {request.serviceArea}
                        </p>

                        <p>
                          <strong>Preferred Date:</strong>{" "}
                          {new Date(
                            request.preferredDate
                          ).toLocaleDateString()}
                        </p>

                        <p>
                          <strong>Provider:</strong>{" "}
                          {request.provider?.fullName || "Not assigned"}
                        </p>

                        <p>
                          <strong>Agreed Charges:</strong>{" "}
                          {request.agreedCharges === null ||
                          request.agreedCharges === undefined
                            ? "Not agreed"
                            : `PKR ${Number(
                                request.agreedCharges
                              ).toLocaleString()}`}
                        </p>

                        <div className="payment-action-card">
                          <p>
                            <strong>Payment Status:</strong>{" "}
                            <span
                              className={`payment-status-text ${
                                servicePayment?.status || "unpaid"
                              }`}
                            >
                              {servicePayment?.status
                                ? formatPaymentStatus(
                                    servicePayment.status
                                  )
                                : "Not paid"}
                            </span>
                          </p>

                          {servicePayment?.status === "paid" ? (
                            <p>✓ Service payment completed.</p>
                          ) : request.status === "accepted" &&
                            Number(request.agreedCharges) > 0 ? (
                            <button
                              type="button"
                              className="pay-now-button"
                              onClick={() =>
                                handlePayNow({
                                  serviceRequestId: request._id,
                                  sourceId: request._id,
                                  existingPayment: servicePayment
                                })
                              }
                              disabled={
                                creatingPaymentId === request._id
                              }
                            >
                              {creatingPaymentId === request._id
                                ? "Opening checkout..."
                                : servicePayment?.status === "pending"
                                  ? "Continue Payment"
                                  : `Pay Now · PKR ${Number(
                                      request.agreedCharges
                                    ).toLocaleString()}`}
                            </button>
                          ) : request.status === "accepted" ? (
                            <p className="payment-note">
                              Ask the provider to confirm the service charges
                              before payment.
                            </p>
                          ) : (
                            <p className="payment-note">
                              Payment becomes available after the provider
                              accepts the request and confirms charges.
                              Please pay before the service starts.
                            </p>
                          )}
                        </div>

                        {request.providerResponse && (
                          <p>
                            <strong>Provider Response:</strong>{" "}
                            {request.providerResponse}
                          </p>
                        )}

                        {/* SERVICE RATING AND REVIEW */}
                        {request.status === "completed" && (
                          <div className="service-review-box">
                            {request.review ? (
                              <div className="submitted-review">
                                <h4>Your Review</h4>

                                <div className="review-stars">
                                  {"★".repeat(request.review.rating)}
                                  {"☆".repeat(5 - request.review.rating)}
                                </div>

                                <p>
                                  <strong>Rating:</strong>{" "}
                                  {request.review.rating}/5
                                </p>

                                {request.review.comment && (
                                  <p>
                                    <strong>Your Feedback:</strong>{" "}
                                    {request.review.comment}
                                  </p>
                                )}

                                <span className="review-submitted-label">
                                  ✓ Review Submitted
                                </span>
                              </div>
                            ) : (
                              <div className="review-form">
                                <h4>Rate Your Service Provider ⭐</h4>

                                <p>
                                  How was your experience with this service?
                                </p>

                                <label>Choose Rating</label>

                                <select
                                  value={
                                    reviewDrafts[request._id]?.rating || "5"
                                  }
                                  onChange={(e) =>
                                    handleReviewChange(
                                      request._id,
                                      "rating",
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="5">
                                    5 - Excellent ⭐⭐⭐⭐⭐
                                  </option>
                                  <option value="4">
                                    4 - Very Good ⭐⭐⭐⭐
                                  </option>
                                  <option value="3">3 - Good ⭐⭐⭐</option>
                                  <option value="2">2 - Fair ⭐⭐</option>
                                  <option value="1">1 - Poor ⭐</option>
                                </select>

                                <label>Write Your Review</label>

                                <textarea
                                  placeholder="Share your experience with this provider..."
                                  maxLength={1000}
                                  value={
                                    reviewDrafts[request._id]?.comment || ""
                                  }
                                  onChange={(e) =>
                                    handleReviewChange(
                                      request._id,
                                      "comment",
                                      e.target.value
                                    )
                                  }
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSubmitReview(request._id)
                                  }
                                  disabled={
                                    reviewSubmittingId === request._id
                                  }
                                >
                                  {reviewSubmittingId === request._id
                                    ? "Submitting..."
                                    : "Submit Review"}
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {request.status === "pending" && (
                          <button
                            className="cancel-booking-btn"
                            onClick={() =>
                              handleCancelServiceRequest(request._id)
                            }
                          >
                            Cancel Request
                          </button>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* HOSTEL DISCOVERY */}
          {dashboardSection === "hostels" && (
            <section className="hostel-discovery-section">
              <div className="dashboard-section-heading">
                <div>
                  <span className="section-eyebrow">
                    FIND YOUR NEXT HOME
                  </span>
                  <h2>Explore Student Accommodation</h2>
                  <p>
                    Search and compare available hostels across Pakistan.
                  </p>
                </div>
              </div>

              <div className="hostel-search-panel">
                <div className="search-input-wrap">
                  <label>Search</label>
                  <input
                    type="text"
                    placeholder="Hostel name, city or location..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div>
                  <label>City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    <option value="">All Cities</option>
                    <option value="Karachi">Karachi</option>
                    <option value="Lahore">Lahore</option>
                    <option value="Islamabad">Islamabad</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Multan">Multan</option>
                    <option value="Peshawar">Peshawar</option>
                  </select>
                </div>

                <div>
                  <label>Accommodation</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">All Categories</option>
                    <option value="male">Boys</option>
                    <option value="female">Girls</option>
                    <option value="both">Both</option>
                  </select>
                </div>

                <div>
                  <label>Room Type</label>
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                  >
                    <option value="">All Room Types</option>
                    <option value="single">Single</option>
                    <option value="double">Double</option>
                    <option value="triple">Triple</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>

                <div>
                  <label>Minimum Rent (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Minimum"
                    value={minRent}
                    onChange={(e) => setMinRent(e.target.value)}
                  />
                </div>

                <div>
                  <label>Maximum Rent (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Maximum"
                    value={maxRent}
                    onChange={(e) => setMaxRent(e.target.value)}
                  />
                </div>

                <div>
                  <label>Sort Results</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="">Recommended</option>
                    <option value="low">Lowest Price</option>
                    <option value="high">Highest Price</option>
                    <option value="newest">Newest Listings</option>
                  </select>
                </div>

                <button
                  className="reset-filter-btn"
                  onClick={resetFilters}
                >
                  Reset Filters
                </button>
              </div>

              {/* GOOGLE MAP - HOSTEL LOCATIONS */}
              <GoogleHostelMap
                hostels={displayedHostels}
                onViewHostel={setSelectedHostel}
              />

              <div className="hostel-tabs">
                <button
                  className={activeTab === "hostels" ? "active" : ""}
                  onClick={() => setActiveTab("hostels")}
                >
                  All Hostels ({filteredHostels.length})
                </button>

                <button
                  className={activeTab === "favorites" ? "active" : ""}
                  onClick={() => setActiveTab("favorites")}
                >
                  ♥ Favourites ({favoriteHostels.length})
                </button>
              </div>

              <div className="hostel-results-heading">
                <h2>
                  {activeTab === "favorites"
                    ? "Your Favourite Hostels"
                    : "Available Hostels"}
                </h2>
                <span>{displayedHostels.length} results</span>
              </div>

              {loading ? (
                <div className="dashboard-empty">
                  <p>Loading available hostels...</p>
                </div>
              ) : hostelError ? (
                <div className="dashboard-empty">
                  <h3>Unable to load hostels</h3>
                  <p>{hostelError}</p>
                  <button onClick={fetchHostels}>Try Again</button>
                </div>
              ) : displayedHostels.length === 0 ? (
                <div className="dashboard-empty">
                  <span>
                    {activeTab === "favorites" ? "❤️" : "🔍"}
                  </span>

                  <h3>
                    {activeTab === "favorites"
                      ? "No favourite hostels yet"
                      : "No hostels found"}
                  </h3>

                  <p>
                    {activeTab === "favorites"
                      ? "Save hostels using the heart button to see them here."
                      : "Try changing your search or filters."}
                  </p>

                  {activeTab === "hostels" && (
                    <button onClick={resetFilters}>
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="dashboard-hostels">
                  {displayedHostels.map((hostel) => (
                    <article
                      className="dashboard-hostel-card"
                      key={hostel._id}
                    >
                      <div className="hostel-card-image">
                        {hostel.images?.length > 0 ? (
                          <img
                            src={getImageUrl(hostel.images[0])}
                            alt={hostel.hostelName}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="hostel-image-placeholder">
                            🏠
                          </div>
                        )}

                        <button
                          className={`favorite-button ${
                            favorites.includes(hostel._id)
                              ? "is-favorite"
                              : ""
                          }`}
                          onClick={() => toggleFavorite(hostel._id)}
                          aria-label="Toggle favourite"
                          title="Add to favourites"
                        >
                          {favorites.includes(hostel._id) ? "♥" : "♡"}
                        </button>

                        <span className="hostel-image-count">
                          {hostel.images?.length || 0} photos
                        </span>
                      </div>

                      <div className="hostel-card-body">
                        <div className="hostel-card-location">
                          📍 {hostel.location}, {hostel.city}
                        </div>

                        <h3>{hostel.hostelName}</h3>

                        <p className="hostel-card-description">
                          {hostel.description || "Student accommodation"}
                        </p>

                        <div className="hostel-card-tags">
                          <span>{hostel.gender}</span>
                          <span>{hostel.roomType} room</span>
                        </div>

                        <div className="hostel-card-bottom">
                          <div>
                            <small>Monthly rent</small>

                            <strong>
                              PKR{" "}
                              {Number(
                                hostel.monthlyRent || 0
                              ).toLocaleString()}
                            </strong>

                            <small>
                              {hostel.availableBeds} beds available
                            </small>
                          </div>

                          <button
                            onClick={() => setSelectedHostel(hostel)}
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <h2>RIHAVO.</h2>
        <p>Find Your Place. Live Your Way.</p>
        <small>© 2026 RIHAVO. All rights reserved.</small>
      </footer>

      {/* AI ASSISTANT FLOATING WIDGET */}
      <RihavoAIAgent />

<ChatWidget
  initialHostelId={chatHostelId}
  onInitialHostelHandled={() => setChatHostelId("")}
/>

    </div>
  );
}

function getPakistanToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export default StudentDashboard;