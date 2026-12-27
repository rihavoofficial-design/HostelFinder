import { useState, useEffect, useCallback } from "react";
import "./ServiceProviderDashboard.css";
import NotificationBell from "./NotificationBell";

const API = "https://rihavo-api.vercel.app/api";

const styles = `
.provider-dashboard {
  min-height: 100vh;
  background: #f5f7fb;
  color: #1e293b;
  font-family: Arial, sans-serif;
  padding-bottom: 40px;
}

.provider-header {
  background: white;
  padding: 20px 6%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
}

.provider-logo {
  font-size: 27px;
  font-weight: 800;
  color: #17345b;
}

.provider-logo span {
  color: #2563eb;
}

.provider-header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.provider-header button,
.provider-btn {
  background: #2563eb;
  color: white;
  border: none;
  padding: 11px 18px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
}

.provider-welcome {
  padding: 35px 6%;
  background: #eaf1ff;
}

.provider-welcome h1 {
  margin: 8px 0;
  color: #17345b;
}

.provider-content {
  width: 88%;
  max-width: 1250px;
  margin: 30px auto;
}

.provider-section {
  background: white;
  padding: 25px;
  border-radius: 14px;
  margin-bottom: 25px;
  box-shadow: 0 3px 15px rgba(0,0,0,.04);
}

.provider-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.provider-section-heading h2 {
  margin: 5px 0;
  color: #17345b;
}

.provider-eyebrow {
  color: #2563eb;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
}

.provider-profile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 16px;
}

.provider-profile-item {
  padding: 16px;
  background: #f8fafc;
  border-radius: 9px;
}

.provider-profile-item p {
  color: #64748b;
  margin: 0 0 7px;
  font-size: 13px;
}

.provider-profile-item strong {
  overflow-wrap: anywhere;
}

.provider-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 18px;
  margin-bottom: 25px;
}

.provider-summary-card {
  background: white;
  padding: 22px;
  border-radius: 13px;
  border: 1px solid #e2e8f0;
}

.provider-summary-card p {
  color: #64748b;
  margin: 0 0 10px;
}

.provider-summary-card h2 {
  margin: 0;
  color: #17345b;
  font-size: 27px;
}

.provider-request-card,
.provider-review-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 15px;
  background: white;
}

.provider-request-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 15px;
}

.provider-request-top h3 {
  margin: 0;
  color: #17345b;
}

.provider-status {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  text-transform: capitalize;
  background: #fef3c7;
  color: #92400e;
}

.provider-status.accepted {
  background: #dbeafe;
  color: #1d4ed8;
}

.provider-status.in_progress {
  background: #ede9fe;
  color: #6d28d9;
}

.provider-status.completed {
  background: #dcfce7;
  color: #166534;
}

.provider-status.rejected,
.provider-status.cancelled {
  background: #fee2e2;
  color: #991b1b;
}

.provider-request-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.provider-request-details p {
  margin: 7px 0;
  overflow-wrap: anywhere;
}

.provider-action-area {
  border-top: 1px solid #e2e8f0;
  margin-top: 18px;
  padding-top: 16px;
}

.provider-action-area input {
  padding: 11px;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  margin: 7px 8px 7px 0;
  max-width: 240px;
}

.provider-btn {
  margin: 7px 7px 7px 0;
}

.provider-btn.reject {
  background: #dc2626;
}

.provider-btn.complete {
  background: #15803d;
}

.provider-btn.refresh {
  background: #e2e8f0;
  color: #17345b;
}

.provider-rating-box {
  padding: 25px;
  border-radius: 12px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  margin-bottom: 20px;
}

.provider-rating-number {
  font-size: 36px;
  color: #d97706;
  font-weight: 800;
}

.provider-stars {
  color: #f59e0b;
  font-size: 23px;
  letter-spacing: 2px;
  margin: 7px 0;
}

.provider-review-card h4 {
  margin: 0 0 8px;
  color: #17345b;
}

.provider-review-card p {
  line-height: 1.6;
}

.provider-review-card small {
  color: #64748b;
}

.provider-empty {
  text-align: center;
  padding: 30px 15px;
  background: #f8fafc;
  border-radius: 10px;
  color: #64748b;
}

.provider-error {
  background: #fee2e2;
  color: #991b1b;
  padding: 12px 15px;
  border-radius: 8px;
  margin-bottom: 15px;
}

.provider-success {
  background: #dcfce7;
  color: #166534;
  padding: 12px 15px;
  border-radius: 8px;
  margin-bottom: 15px;
}

.provider-footer {
  text-align: center;
  padding: 25px;
  color: #64748b;
}

@media (max-width: 650px) {
  .provider-header {
    padding: 16px 5%;
    flex-wrap: wrap;
    gap: 12px;
  }

  .provider-content {
    width: 92%;
  }

  .provider-section {
    padding: 17px;
  }

  .provider-section-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
`;

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString();
}

function formatCategory(category) {
  if (!category) return "Not provided";

  return category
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

  const [loading, setLoading] = useState(true);
  const [availableError, setAvailableError] = useState("");
  const [myRequestsError, setMyRequestsError] = useState("");
  const [reviewError, setReviewError] = useState("");

  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const [charges, setCharges] = useState({});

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
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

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
  }, []);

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
      (agreedCharges === undefined ||
        agreedCharges === "" ||
        !Number.isFinite(Number(agreedCharges)) ||
        Number(agreedCharges) < 0)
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

  // Determine next service status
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

  return (
    <div className="provider-dashboard">

      <style>{styles}</style>

      {/* HEADER */}
      <header className="provider-header">
        <div>
          <div className="provider-logo">
            RIHAVO<span>.</span>
          </div>
          <small>Service Provider Dashboard</small>
        </div>

       <div className="provider-header-right">
  <strong>{user?.fullName || "Service Provider"}</strong>

  <NotificationBell />

  <button onClick={onLogout}>
    Logout
  </button>
</div>
      </header>

      {/* WELCOME */}
      <section className="provider-welcome">
        <span className="provider-eyebrow">SERVICE PROVIDER PANEL</span>

        <h1>Welcome, {user?.fullName || "Provider"}!</h1>

        <p>Manage your services, requests and customer reviews.</p>
      </section>

      <main className="provider-content">

        {message && (
          <div className="provider-success">
            {message}
          </div>
        )}

        {/* SUMMARY */}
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

        {/* PROFILE */}
        <section className="provider-section">

          <div className="provider-section-heading">
            <div>
              <span className="provider-eyebrow">YOUR ACCOUNT</span>
              <h2>My Profile</h2>
            </div>
          </div>

          <div className="provider-profile-grid">

            <div className="provider-profile-item">
              <p>Name</p>
              <strong>{user?.fullName || "Not provided"}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Email</p>
              <strong>{user?.email || "Not provided"}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Phone</p>
              <strong>{user?.phone || "Not provided"}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Category</p>
              <strong>{formatCategory(user?.serviceCategory)}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Description</p>
              <strong>{user?.serviceDescription || "Not provided"}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Service Area</p>
              <strong>{user?.serviceArea || "Not provided"}</strong>
            </div>

            <div className="provider-profile-item">
              <p>Profile Charges</p>
              <strong>
                {user?.serviceCharges !== undefined
                  ? `PKR ${Number(user.serviceCharges).toLocaleString()}`
                  : "Not provided"}
              </strong>
            </div>

          </div>
        </section>

        {/* RATINGS AND REVIEWS */}
        <section className="provider-section">

          <div className="provider-section-heading">
            <div>
              <span className="provider-eyebrow">CUSTOMER FEEDBACK</span>
              <h2>My Ratings & Reviews</h2>
              <p>See what students say about your services.</p>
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
                Math.round(Number(reviewData.averageRating))
              )}
              {"☆".repeat(
                5 -
                Math.round(Number(reviewData.averageRating))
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
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>

                <p>
                  <strong>Service:</strong>{" "}
                  {review.serviceRequest?.title || "Service"}
                </p>

                <p>
                  {review.comment || "No written feedback provided."}
                </p>

                <small>
                  {formatDate(review.createdAt)}
                </small>

              </article>
            ))
          )}

        </section>

        {/* AVAILABLE REQUESTS */}
        <section className="provider-section">

          <div className="provider-section-heading">
            <div>
              <span className="provider-eyebrow">NEW OPPORTUNITIES</span>
              <h2>Available Service Requests</h2>
              <p>Accept or reject requests matching your services.</p>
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
              <p>New matching service requests will appear here.</p>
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

        {/* MY SERVICE REQUESTS */}
        <section className="provider-section">

          <div className="provider-section-heading">
            <div>
              <span className="provider-eyebrow">YOUR WORK</span>
              <h2>My Service Requests</h2>
              <p>Manage the requests you have accepted.</p>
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
              <p>Your accepted requests will appear here.</p>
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
                    {request.status.replaceAll("_", " ")}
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
                      ? `PKR ${Number(
                          request.agreedCharges
                        ).toLocaleString()}`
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
                    <p style={{ color: "#15803d", fontWeight: 700 }}>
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

      </main>

      {/* FOOTER */}
      <footer className="provider-footer">
        <h2>RIHAVO.</h2>
        <p>Find Your Place. Live Your Way.</p>
        <small>© 2026 RIHAVO. All rights reserved.</small>
      </footer>

    </div>
  );
}

export default ServiceProviderDashboard;