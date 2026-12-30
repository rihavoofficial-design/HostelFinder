import { useState, useEffect, useCallback } from "react";
import "./ServiceProviderDashboard.css";
import NotificationBell from "./NotificationBell";

const API = "https://rihavo-api.vercel.app/api";

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatCategory(category) {
  if (!category) return "Not provided";

  return String(category)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMoney(amount) {
  return `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;
}

function formatPaymentStatus(status) {
  return String(status || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ServiceProviderDashboard({ onLogout }) {
  const [user, setUser] = useState(null);

  const [availableRequests, setAvailableRequests] = useState([]);
  const [myRequests, setMyRequests] = useState([]);

  const [reviewData, setReviewData] = useState({
    totalReviews: 0,
    averageRating: 0,
    reviews: []
  });

  const [earningsData, setEarningsData] = useState({
    summary: {
      totalEarnings: 0,
      pendingAmount: 0,
      refundedAmount: 0,
      paidPayments: 0,
      pendingPayments: 0,
      failedPayments: 0,
      currency: "PKR"
    },
    payments: [],
    pagination: {
      page: 1,
      limit: 20,
      totalPayments: 0,
      totalPages: 0
    }
  });

  const [loading, setLoading] = useState(true);
  const [earningsLoading, setEarningsLoading] = useState(false);

  const [availableError, setAvailableError] = useState("");
  const [myRequestsError, setMyRequestsError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [earningsError, setEarningsError] = useState("");

  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const [charges, setCharges] = useState({});

  // SIDEBAR NAVIGATION
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "profile", label: "My Profile", icon: "♙" },
    { id: "earnings", label: "Earnings & Payments", icon: "◆" },
    { id: "history", label: "Payment History", icon: "▤" },
    { id: "reviews", label: "My Ratings & Reviews", icon: "★" },
    { id: "available", label: "Available Requests", icon: "⌕" },
    { id: "requests", label: "My Service Requests", icon: "▣" }
  ];

  const handleNavigation = (section) => {
    setActiveSection(section);
    setSidebarOpen(false);
    setMessage("");
  };

  // Load logged-in provider profile
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");

      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch {
      setUser(null);
    }
  }, []);

  // API Helper
  const fetchJSON = async (url, token, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  // Load provider earnings
  const loadEarnings = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setEarningsError("Please login again to view earnings.");
      return;
    }

    try {
      setEarningsLoading(true);
      setEarningsError("");

      const data = await fetchJSON(
        `${API}/payments/provider/earnings`,
        token
      );

      setEarningsData({
        summary: {
          totalEarnings: data.summary?.totalEarnings || 0,
          pendingAmount: data.summary?.pendingAmount || 0,
          refundedAmount: data.summary?.refundedAmount || 0,
          paidPayments: data.summary?.paidPayments || 0,
          pendingPayments: data.summary?.pendingPayments || 0,
          failedPayments: data.summary?.failedPayments || 0,
          currency: data.summary?.currency || "PKR"
        },
        payments: data.payments || [],
        pagination: {
          page: data.pagination?.page || 1,
          limit: data.pagination?.limit || 20,
          totalPayments: data.pagination?.totalPayments || 0,
          totalPages: data.pagination?.totalPages || 0
        }
      });
    } catch (error) {
      setEarningsError(error.message);
    } finally {
      setEarningsLoading(false);
    }
  }, []);

  // Load All Dashboard Data
  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setAvailableError("Please login again to continue.");
      setLoading(false);
      return;
    }

    setLoading(true);

    setAvailableError("");
    setMyRequestsError("");
    setReviewError("");

    const results = await Promise.allSettled([
      fetchJSON(`${API}/services/available`, token),
      fetchJSON(`${API}/services/provider/my-requests`, token),
      fetchJSON(`${API}/reviews/provider`, token)
    ]);

    if (results[0].status === "fulfilled") {
      setAvailableRequests(results[0].value.requests || []);
    } else {
      setAvailableError(results[0].reason.message);
    }

    if (results[1].status === "fulfilled") {
      setMyRequests(results[1].value.requests || []);
    } else {
      setMyRequestsError(results[1].reason.message);
    }

    if (results[2].status === "fulfilled") {
      setReviewData({
        totalReviews: results[2].value.totalReviews || 0,
        averageRating: results[2].value.averageRating || 0,
        reviews: results[2].value.reviews || []
      });
    } else {
      setReviewError(results[2].reason.message);
    }

    setLoading(false);

    await loadEarnings();
  }, [loadEarnings]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Change charges input
  const handleChargesChange = (requestId, value) => {
    setCharges((previous) => ({
      ...previous,
      [requestId]: value
    }));
  };

  // Accept or Reject Service Request
  const respondToRequest = async (request, action) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setAvailableError("Please login again.");
      return;
    }

    const agreedCharges = charges[request._id];

    if (
      action === "accept" &&
      (
        agreedCharges === undefined ||
        agreedCharges === "" ||
        !Number.isFinite(Number(agreedCharges)) ||
        Number(agreedCharges) < 0
      )
    ) {
      setAvailableError("Please enter valid service charges.");
      return;
    }

    try {
      setActionLoading(request._id);
      setAvailableError("");
      setMessage("");

      const data = await fetchJSON(
        `${API}/services/${request._id}/respond`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({
            action,
            ...(action === "accept"
              ? { agreedCharges: Number(agreedCharges) }
              : {}),
            providerResponse:
              action === "accept"
                ? "I have accepted this service request."
                : "I am unable to accept this request."
          })
        }
      );

      setMessage(data.message || "Request updated successfully.");

      await loadDashboard();
    } catch (error) {
      setAvailableError(error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // Start or Complete Service
  const updateProgress = async (request) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setMyRequestsError("Please login again.");
      return;
    }

    let nextStatus;

    if (request.status === "accepted") {
      nextStatus = "in_progress";
    } else if (request.status === "in_progress") {
      nextStatus = "completed";
    } else {
      setMyRequestsError("Invalid service status.");
      return;
    }

    try {
      setActionLoading(request._id);
      setMyRequestsError("");
      setMessage("");

      const data = await fetchJSON(
        `${API}/services/${request._id}/progress`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({
            status: nextStatus
          })
        }
      );

      setMessage(
        data.message || "Service status updated successfully."
      );

      await loadDashboard();
    } catch (error) {
      setMyRequestsError(error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const paymentSummary = earningsData.summary;

  return (
    <div className="provider-dashboard">

      {/* HEADER */}
      <header className="provider-header">

        <div className="provider-header-brand">

          <button
            className="provider-mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            ☰
          </button>

          <div>
            <div className="provider-logo">
              RIHAVO<span>.</span>
            </div>

            <small>Service Provider Dashboard</small>
          </div>

        </div>

        <div className="provider-header-right">

          <strong>
            {user?.fullName || "Service Provider"}
          </strong>

          <NotificationBell />

          <button onClick={onLogout}>
            Logout
          </button>

        </div>

      </header>

      {/* MAIN LAYOUT */}
      <div className="provider-layout">

        {/* MOBILE SIDEBAR OVERLAY */}
        {sidebarOpen && (
          <div
            className="provider-sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR */}
        <aside
          className={`provider-sidebar ${
            sidebarOpen ? "provider-sidebar-open" : ""
          }`}
        >

          <div className="provider-sidebar-profile">

            <div className="provider-avatar">
              {user?.fullName
                ? user.fullName.charAt(0).toUpperCase()
                : "P"}
            </div>

            <div>
              <strong>
                {user?.fullName || "Service Provider"}
              </strong>

              <small>Service Provider</small>
            </div>

          </div>

          <div className="provider-sidebar-label">
            MAIN MENU
          </div>

          <nav className="provider-sidebar-nav">

            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`provider-sidebar-link ${
                  activeSection === item.id ? "active" : ""
                }`}
                onClick={() => handleNavigation(item.id)}
              >

                <span className="provider-sidebar-icon">
                  {item.icon}
                </span>

                <span>{item.label}</span>

                {item.id === "available" &&
                  availableRequests.length > 0 && (
                    <span className="provider-sidebar-badge">
                      {availableRequests.length}
                    </span>
                  )}

              </button>
            ))}

          </nav>

          <div className="provider-sidebar-bottom">

            <button
              className="provider-sidebar-link provider-sidebar-logout"
              onClick={onLogout}
            >
              <span className="provider-sidebar-icon">↪</span>
              <span>Logout</span>
            </button>

            <div className="provider-sidebar-brand">
              RIHAVO.
              <small>Find Your Place. Live Your Way.</small>
            </div>

          </div>

        </aside>

        {/* MAIN CONTENT */}
        <main className="provider-content">

          {/* PAGE TITLE */}
          <div className="provider-page-heading">

            <div>
              <span className="provider-eyebrow">
                SERVICE PROVIDER PANEL
              </span>

              <h1>
                {menuItems.find(
                  (item) => item.id === activeSection
                )?.label || "Dashboard"}
              </h1>

              <p>
                Welcome back, {user?.fullName || "Provider"}.
                Manage your services and account here.
              </p>
            </div>

            <button
              className="provider-btn refresh"
              onClick={loadDashboard}
              disabled={loading}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>

          </div>

          {message && (
            <div className="provider-success">
              {message}
            </div>
          )}

          {/* DASHBOARD */}
          {activeSection === "dashboard" && (
            <>

              <section className="provider-welcome">

                <span className="provider-eyebrow">
                  YOUR BUSINESS OVERVIEW
                </span>

                <h2>
                  Welcome, {user?.fullName || "Provider"}!
                </h2>

                <p>
                  Manage your services, requests, earnings and
                  customer reviews from one place.
                </p>

              </section>

              <section className="provider-summary">

                <div className="provider-summary-card">
                  <p>Available Requests</p>
                  <h2>{availableRequests.length}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>My Service Requests</p>
                  <h2>{myRequests.length}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Average Rating</p>
                  <h2>
                    ⭐ {Number(reviewData.averageRating).toFixed(1)}
                  </h2>
                </div>

                <div className="provider-summary-card">
                  <p>Total Reviews</p>
                  <h2>{reviewData.totalReviews}</h2>
                </div>

              </section>

              <section className="provider-summary provider-earnings-summary">

                <div className="provider-summary-card">
                  <p>Total Earnings</p>
                  <h2>
                    {formatMoney(paymentSummary.totalEarnings)}
                  </h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Amount</p>
                  <h2>
                    {formatMoney(paymentSummary.pendingAmount)}
                  </h2>
                </div>

                <div className="provider-summary-card">
                  <p>Paid Payments</p>
                  <h2>{paymentSummary.paidPayments}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Payments</p>
                  <h2>{paymentSummary.pendingPayments}</h2>
                </div>

              </section>

              <section className="provider-section">

                <div className="provider-section-heading">
                  <div>
                    <span className="provider-eyebrow">
                      QUICK OVERVIEW
                    </span>

                    <h2>Account Activity</h2>
                  </div>
                </div>

                <div className="provider-quick-links">

                  <button onClick={() => handleNavigation("available")}>
                    <span>⌕</span>
                    <strong>View Available Requests</strong>
                    <small>Explore new service opportunities</small>
                  </button>

                  <button onClick={() => handleNavigation("requests")}>
                    <span>▣</span>
                    <strong>Manage My Requests</strong>
                    <small>Track your accepted services</small>
                  </button>

                  <button onClick={() => handleNavigation("reviews")}>
                    <span>★</span>
                    <strong>Customer Reviews</strong>
                    <small>Check your customer feedback</small>
                  </button>

                </div>

              </section>

            </>
          )}

          {/* MY PROFILE */}
          {activeSection === "profile" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    YOUR ACCOUNT
                  </span>

                  <h2>My Profile</h2>

                  <p>Your registered service provider information.</p>
                </div>
              </div>

              <div className="provider-profile-grid">

                <div className="provider-profile-item">
                  <p>Name</p>
                  <strong>
                    {user?.fullName || "Not provided"}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Email</p>
                  <strong>
                    {user?.email || "Not provided"}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Phone</p>
                  <strong>
                    {user?.phone || "Not provided"}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Category</p>
                  <strong>
                    {formatCategory(user?.serviceCategory)}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Description</p>
                  <strong>
                    {user?.serviceDescription || "Not provided"}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Service Area</p>
                  <strong>
                    {user?.serviceArea || "Not provided"}
                  </strong>
                </div>

                <div className="provider-profile-item">
                  <p>Profile Charges</p>
                  <strong>
                    {user?.serviceCharges !== undefined
                      ? formatMoney(user.serviceCharges)
                      : "Not provided"}
                  </strong>
                </div>

              </div>

            </section>
          )}

          {/* EARNINGS & PAYMENTS */}
          {activeSection === "earnings" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    FINANCIAL OVERVIEW
                  </span>

                  <h2>Earnings & Payments</h2>

                  <p>
                    Track your service payments and earnings summary.
                  </p>
                </div>

                <button
                  className="provider-btn refresh"
                  onClick={loadEarnings}
                  disabled={earningsLoading}
                >
                  {earningsLoading ? "Loading..." : "↻ Refresh Earnings"}
                </button>
              </div>

              {earningsError && (
                <div className="provider-error">
                  {earningsError}
                </div>
              )}

              <div className="provider-summary provider-earnings-summary">

                <div className="provider-summary-card">
                  <p>Total Earnings</p>
                  <h2>
                    {formatMoney(paymentSummary.totalEarnings)}
                  </h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Amount</p>
                  <h2>
                    {formatMoney(paymentSummary.pendingAmount)}
                  </h2>
                </div>

                <div className="provider-summary-card">
                  <p>Paid Payments</p>
                  <h2>{paymentSummary.paidPayments}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Payments</p>
                  <h2>{paymentSummary.pendingPayments}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Failed Payments</p>
                  <h2>{paymentSummary.failedPayments}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Refunded Amount</p>
                  <h2>
                    {formatMoney(paymentSummary.refundedAmount)}
                  </h2>
                </div>

              </div>

              <div className="provider-payment-note">
                <strong>Note:</strong> Total Earnings represents
                successful payments recorded by RIHAVO. It does not
                necessarily mean that the amount has been transferred
                to your bank account.
              </div>

            </section>
          )}

          {/* PAYMENT HISTORY */}
          {activeSection === "history" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    TRANSACTION RECORDS
                  </span>

                  <h2>Payment History</h2>

                  <p>
                    Total Records: {earningsData.pagination.totalPayments}
                  </p>
                </div>

                <button
                  className="provider-btn refresh"
                  onClick={loadEarnings}
                  disabled={earningsLoading}
                >
                  {earningsLoading ? "Loading..." : "↻ Refresh"}
                </button>
              </div>

              {earningsError && (
                <div className="provider-error">
                  {earningsError}
                </div>
              )}

              {earningsLoading ? (
                <div className="provider-empty">
                  Loading payment history...
                </div>
              ) : earningsData.payments.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Payment Records Yet</h3>

                  <p>
                    Your service payment records will appear here
                    when students make payments.
                  </p>
                </div>
              ) : (
                <div className="provider-payment-list">

                  {earningsData.payments.map((payment) => (

                    <article
                      className="provider-payment-card"
                      key={payment._id}
                    >

                      <div className="provider-payment-top">

                        <div>
                          <h3>
                            {payment.serviceRequest?.title ||
                              "Service Payment"}
                          </h3>

                          <small>
                            {formatCategory(
                              payment.serviceRequest?.serviceCategory ||
                              payment.serviceRequest?.category
                            )}
                          </small>
                        </div>

                        <span
                          className={`provider-payment-status ${
                            String(payment.status || "").toLowerCase()
                          }`}
                        >
                          {formatPaymentStatus(payment.status)}
                        </span>

                      </div>

                      <div className="provider-payment-details">

                        <p>
                          <strong>Student:</strong>{" "}
                          {payment.student?.name ||
                            payment.student?.fullName ||
                            "Student"}
                        </p>

                        <p>
                          <strong>Student Email:</strong>{" "}
                          {payment.student?.email || "Not available"}
                        </p>

                        <p>
                          <strong>Amount:</strong>{" "}
                          {formatMoney(payment.amount)}
                        </p>

                        <p>
                          <strong>Payment Method:</strong>{" "}
                          {formatCategory(payment.paymentMethod)}
                        </p>

                        <p>
                          <strong>Order ID:</strong>{" "}
                          {payment.orderId || "Not available"}
                        </p>

                        <p>
                          <strong>Payment Date:</strong>{" "}
                          {formatDate(
                            payment.paidAt || payment.createdAt
                          )}
                        </p>

                      </div>

                      {payment.failureReason && (
                        <p className="provider-payment-failure">
                          <strong>Payment Information:</strong>{" "}
                          {payment.failureReason}
                        </p>
                      )}

                    </article>

                  ))}

                </div>
              )}

            </section>
          )}

          {/* RATINGS AND REVIEWS */}
          {activeSection === "reviews" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    CUSTOMER FEEDBACK
                  </span>

                  <h2>My Ratings & Reviews</h2>

                  <p>
                    See what students say about your services.
                  </p>
                </div>

                <button
                  className="provider-btn refresh"
                  onClick={loadDashboard}
                  disabled={loading}
                >
                  {loading ? "Loading..." : "↻ Refresh"}
                </button>
              </div>

              {reviewError && (
                <div className="provider-error">
                  {reviewError}
                </div>
              )}

              <div className="provider-rating-box">

                <div className="provider-rating-number">
                  ⭐ {Number(reviewData.averageRating).toFixed(1)} / 5
                </div>

                <div className="provider-stars">

                  {"★".repeat(
                    Math.min(
                      5,
                      Math.max(
                        0,
                        Math.round(Number(reviewData.averageRating))
                      )
                    )
                  )}

                  {"☆".repeat(
                    5 -
                    Math.min(
                      5,
                      Math.max(
                        0,
                        Math.round(Number(reviewData.averageRating))
                      )
                    )
                  )}

                </div>

                <strong>
                  {reviewData.totalReviews} Customer Reviews
                </strong>

              </div>

              {loading ? (
                <p>Loading reviews...</p>
              ) : reviewData.reviews.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Reviews Yet</h3>

                  <p>
                    Student reviews will appear here after completed services.
                  </p>
                </div>
              ) : (
                reviewData.reviews.map((review) => (
                  <article
                    className="provider-review-card"
                    key={review._id}
                  >

                    <h4>
                      {review.student?.fullName || "Student"}
                    </h4>

                    <div className="provider-stars">

                      {"★".repeat(
                        Math.min(
                          5,
                          Math.max(0, Number(review.rating) || 0)
                        )
                      )}

                      {"☆".repeat(
                        5 -
                        Math.min(
                          5,
                          Math.max(0, Number(review.rating) || 0)
                        )
                      )}

                    </div>

                    <p>
                      <strong>Service:</strong>{" "}
                      {review.serviceRequest?.title || "Service"}
                    </p>

                    <p>
                      {review.comment ||
                        "No written feedback provided."}
                    </p>

                    <small>
                      {formatDate(review.createdAt)}
                    </small>

                  </article>
                ))
              )}

            </section>
          )}

          {/* AVAILABLE REQUESTS */}
          {activeSection === "available" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    NEW OPPORTUNITIES
                  </span>

                  <h2>Available Service Requests</h2>

                  <p>
                    Accept or reject requests matching your services.
                  </p>
                </div>

                <button
                  className="provider-btn refresh"
                  onClick={loadDashboard}
                  disabled={loading}
                >
                  ↻ Refresh
                </button>
              </div>

              {availableError && (
                <div className="provider-error">
                  {availableError}
                </div>
              )}

              {loading ? (
                <p>Loading available requests...</p>
              ) : availableRequests.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Available Requests</h3>

                  <p>
                    New matching service requests will appear here.
                  </p>
                </div>
              ) : (
                availableRequests.map((request) => (
                  <article
                    className="provider-request-card"
                    key={request._id}
                  >

                    <div className="provider-request-top">
                      <h3>{request.title}</h3>

                      <span className="provider-status">
                        Pending
                      </span>
                    </div>

                    <div className="provider-request-details">

                      <p>
                        <strong>Student:</strong>{" "}
                        {request.student?.fullName || "Student"}
                      </p>

                      <p>
                        <strong>Student Phone:</strong>{" "}
                        {request.student?.phone || "Not provided"}
                      </p>

                      <p>
                        <strong>Category:</strong>{" "}
                        {formatCategory(request.serviceCategory)}
                      </p>

                      <p>
                        <strong>Description:</strong>{" "}
                        {request.description}
                      </p>

                      <p>
                        <strong>Service Area:</strong>{" "}
                        {request.serviceArea}
                      </p>

                      <p>
                        <strong>Address:</strong>{" "}
                        {request.serviceAddress}
                      </p>

                      <p>
                        <strong>Contact:</strong>{" "}
                        {request.contactNumber}
                      </p>

                      <p>
                        <strong>Preferred Date:</strong>{" "}
                        {formatDate(request.preferredDate)}
                      </p>

                    </div>

                    <div className="provider-action-area">

                      <label>
                        <strong>Your Service Charges (PKR)</strong>
                      </label>

                      <br />

                      <input
                        type="number"
                        min="0"
                        placeholder="Enter your charges"
                        value={charges[request._id] ?? ""}
                        onChange={(e) =>
                          handleChargesChange(
                            request._id,
                            e.target.value
                          )
                        }
                      />

                      <div>

                        <button
                          className="provider-btn"
                          onClick={() =>
                            respondToRequest(request, "accept")
                          }
                          disabled={actionLoading === request._id}
                        >
                          {actionLoading === request._id
                            ? "Processing..."
                            : "Accept Request"}
                        </button>

                        <button
                          className="provider-btn reject"
                          onClick={() =>
                            respondToRequest(request, "reject")
                          }
                          disabled={actionLoading === request._id}
                        >
                          Reject
                        </button>

                      </div>

                    </div>

                  </article>
                ))
              )}

            </section>
          )}

          {/* MY SERVICE REQUESTS */}
          {activeSection === "requests" && (
            <section className="provider-section">

              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">
                    YOUR WORK
                  </span>

                  <h2>My Service Requests</h2>

                  <p>
                    Manage the requests you have accepted.
                  </p>
                </div>

                <button
                  className="provider-btn refresh"
                  onClick={loadDashboard}
                  disabled={loading}
                >
                  ↻ Refresh
                </button>
              </div>

              {myRequestsError && (
                <div className="provider-error">
                  {myRequestsError}
                </div>
              )}

              {loading ? (
                <p>Loading your service requests...</p>
              ) : myRequests.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Assigned Requests</h3>

                  <p>
                    Your accepted requests will appear here.
                  </p>
                </div>
              ) : (
                myRequests.map((request) => (
                  <article
                    className="provider-request-card"
                    key={request._id}
                  >

                    <div className="provider-request-top">

                      <h3>{request.title}</h3>

                      <span
                        className={`provider-status ${request.status}`}
                      >
                        {formatCategory(request.status)}
                      </span>

                    </div>

                    <div className="provider-request-details">

                      <p>
                        <strong>Student:</strong>{" "}
                        {request.student?.fullName || "Student"}
                      </p>

                      <p>
                        <strong>Phone:</strong>{" "}
                        {request.student?.phone || "Not provided"}
                      </p>

                      <p>
                        <strong>Category:</strong>{" "}
                        {formatCategory(request.serviceCategory)}
                      </p>

                      <p>
                        <strong>Description:</strong>{" "}
                        {request.description}
                      </p>

                      <p>
                        <strong>Service Area:</strong>{" "}
                        {request.serviceArea}
                      </p>

                      <p>
                        <strong>Preferred Date:</strong>{" "}
                        {formatDate(request.preferredDate)}
                      </p>

                      <p>
                        <strong>Agreed Charges:</strong>{" "}
                        {request.agreedCharges !== null &&
                        request.agreedCharges !== undefined
                          ? formatMoney(request.agreedCharges)
                          : "Not agreed"}
                      </p>

                    </div>

                    <div className="provider-action-area">

                      {request.status === "accepted" && (
                        <button
                          className="provider-btn"
                          onClick={() => updateProgress(request)}
                          disabled={actionLoading === request._id}
                        >
                          {actionLoading === request._id
                            ? "Updating..."
                            : "Start Service"}
                        </button>
                      )}

                      {request.status === "in_progress" && (
                        <button
                          className="provider-btn complete"
                          onClick={() => updateProgress(request)}
                          disabled={actionLoading === request._id}
                        >
                          {actionLoading === request._id
                            ? "Updating..."
                            : "Mark Completed"}
                        </button>
                      )}

                      {request.status === "completed" && (
                        <p className="provider-completed-message">
                          ✓ Service Completed
                        </p>
                      )}

                      {request.providerResponse && (
                        <p>
                          <strong>Your Response:</strong>{" "}
                          {request.providerResponse}
                        </p>
                      )}

                    </div>

                  </article>
                ))
              )}

            </section>
          )}

          {/* FOOTER */}
          <footer className="provider-footer">
            <h2>RIHAVO.</h2>

            <p>Find Your Place. Live Your Way.</p>

            <small>
              © 2026 RIHAVO. All rights reserved.
            </small>
          </footer>

        </main>

      </div>

    </div>
  );
}

export default ServiceProviderDashboard;