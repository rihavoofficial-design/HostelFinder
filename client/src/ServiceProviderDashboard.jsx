import { useState, useEffect, useCallback } from "react";
import "./ServiceProviderDashboard.css";
import NotificationBell from "./NotificationBell";

const API = "https://rihavo-api.vercel.app/api";

const SERVICE_CATEGORIES = [
  "cleaning",
  "electrician",
  "plumber",
  "laundry",
  "water_supplier",
  "internet_technician",
  "carpenter",
  "security",
  "other",
  "motor_repair",
  "lighting_installation",
  "ac_repair",
  "painting",
  "general_maintenance"
];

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
  const [myQuotations, setMyQuotations] = useState([]);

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
  const [quotationsError, setQuotationsError] = useState("");

  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const [quotationForms, setQuotationForms] = useState({});

  // SIDEBAR
  const [activeSection, setActiveSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // PROFILE
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [pictureUploading, setPictureUploading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profilePicturePreview, setProfilePicturePreview] = useState("");

  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    serviceCategories: [],
    serviceDescription: "",
    serviceArea: "",
    serviceCharges: 0,
    experienceYears: 0
  });

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "profile", label: "My Profile", icon: "♙" },
    { id: "earnings", label: "Earnings & Payments", icon: "◆" },
    { id: "history", label: "Payment History", icon: "▤" },
    { id: "reviews", label: "My Ratings & Reviews", icon: "★" },
    { id: "available", label: "Available Requests", icon: "⌕" },
    { id: "quotations", label: "My Quotations", icon: "▧" },
    { id: "requests", label: "My Service Requests", icon: "▣" }
  ];

  const handleNavigation = (section) => {
    setActiveSection(section);
    setSidebarOpen(false);
    setMessage("");
    setProfileError("");
    setIsEditingProfile(false);
  };

  // LOAD USER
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

  // SYNC PROFILE FORM
  useEffect(() => {
    if (!user) return;

    const categories =
      Array.isArray(user.serviceCategories) &&
      user.serviceCategories.length > 0
        ? user.serviceCategories
        : user.serviceCategory
          ? [user.serviceCategory]
          : [];

    setProfileForm({
      fullName: user.fullName || "",
      phone: user.phone || "",
      serviceCategories: categories,
      serviceDescription: user.serviceDescription || "",
      serviceArea: user.serviceArea || "",
      serviceCharges: user.serviceCharges ?? 0,
      experienceYears: user.experienceYears ?? 0
    });

    setProfilePicturePreview(user.profilePicture || "");
  }, [user]);

  // API HELPER
  const fetchJSON = async (url, token, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body && !(options.body instanceof FormData)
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

  // SAVE USER
  const saveUserLocally = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  // LOAD EARNINGS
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

  // LOAD ALL DASHBOARD DATA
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
    setQuotationsError("");

    const results = await Promise.allSettled([
      fetchJSON(`${API}/services/available`, token),
      fetchJSON(`${API}/services/provider/my-requests`, token),
      fetchJSON(`${API}/reviews/provider`, token),
      fetchJSON(`${API}/services/provider/quotations`, token)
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

    if (results[3].status === "fulfilled") {
      setMyQuotations(results[3].value.quotations || []);
    } else {
      setQuotationsError(results[3].reason.message);
    }

    setLoading(false);

    await loadEarnings();
  }, [loadEarnings]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // OPEN PROFILE EDITOR
  const openProfileEditor = () => {
    if (!user) return;

    setProfileError("");
    setMessage("");
    setIsEditingProfile(true);

    setProfileForm({
      fullName: user.fullName || "",
      phone: user.phone || "",
      serviceCategories:
        user.serviceCategories?.length > 0
          ? [...user.serviceCategories]
          : user.serviceCategory
            ? [user.serviceCategory]
            : [],
      serviceDescription: user.serviceDescription || "",
      serviceArea: user.serviceArea || "",
      serviceCharges: user.serviceCharges ?? 0,
      experienceYears: user.experienceYears ?? 0
    });
  };

  // CANCEL PROFILE EDIT
  const cancelProfileEditing = () => {
    setIsEditingProfile(false);
    setProfileError("");

    if (user) {
      setProfileForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        serviceCategories:
          user.serviceCategories?.length > 0
            ? [...user.serviceCategories]
            : user.serviceCategory
              ? [user.serviceCategory]
              : [],
        serviceDescription: user.serviceDescription || "",
        serviceArea: user.serviceArea || "",
        serviceCharges: user.serviceCharges ?? 0,
        experienceYears: user.experienceYears ?? 0
      });

      setProfilePicturePreview(user.profilePicture || "");
    }
  };

  // PROFILE INPUT
  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // CATEGORY SELECTION
  const handleCategoryToggle = (category) => {
    setProfileForm((previous) => {
      const alreadySelected =
        previous.serviceCategories.includes(category);

      return {
        ...previous,
        serviceCategories: alreadySelected
          ? previous.serviceCategories.filter(
              (item) => item !== category
            )
          : [...previous.serviceCategories, category]
      };
    });
  };

  // SAVE PROFILE
  const saveProfileChanges = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setProfileError("Please login again.");
      return;
    }

    if (!profileForm.fullName.trim() || !profileForm.phone.trim()) {
      setProfileError("Please enter your name and phone number.");
      return;
    }

    if (!profileForm.serviceCategories.length) {
      setProfileError("Please select at least one service category.");
      return;
    }

    const chargesValue = Number(profileForm.serviceCharges);
    const experienceValue = Number(profileForm.experienceYears);

    if (!Number.isFinite(chargesValue) || chargesValue < 0) {
      setProfileError("Please enter a valid service price.");
      return;
    }

    if (
      !Number.isInteger(experienceValue) ||
      experienceValue < 0 ||
      experienceValue > 60
    ) {
      setProfileError("Experience must be between 0 and 60 years.");
      return;
    }

    try {
      setProfileSaving(true);
      setProfileError("");
      setMessage("");

      const payload = {
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        serviceCategories: profileForm.serviceCategories,
        serviceCategory: profileForm.serviceCategories[0],
        serviceDescription: profileForm.serviceDescription.trim(),
        serviceArea: profileForm.serviceArea.trim(),
        serviceCharges: chargesValue,
        experienceYears: experienceValue
      };

      const data = await fetchJSON(
        `${API}/auth/profile`,
        token,
        {
          method: "PUT",
          body: JSON.stringify(payload)
        }
      );

      if (data.user) {
        saveUserLocally({
          ...user,
          ...data.user
        });
      }

      setIsEditingProfile(false);
      setMessage(data.message || "Profile updated successfully!");
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };

  // PROFILE PICTURE UPLOAD
  const handleProfilePictureUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileError("Please select a valid image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setProfileError("Please login again.");
      return;
    }

    try {
      setPictureUploading(true);
      setProfileError("");
      setMessage("");

      const formData = new FormData();
      formData.append("profilePicture", file);

      const response = await fetch(
        `${API}/auth/profile-picture`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to upload profile picture."
        );
      }

      if (data.user) {
        saveUserLocally({
          ...user,
          ...data.user
        });
      } else if (data.profilePicture) {
        saveUserLocally({
          ...user,
          profilePicture: data.profilePicture
        });
      }

      setMessage("Profile picture uploaded successfully!");
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setPictureUploading(false);
      e.target.value = "";
    }
  };

  // UPDATE QUOTATION FORM
  const handleQuotationChange = (requestId, field, value) => {
    setQuotationForms((previous) => ({
      ...previous,
      [requestId]: {
        price: "",
        labourCharges: "",
        materialCharges: "",
        estimatedTime: "",
        details: "",
        ...previous[requestId],
        [field]: value
      }
    }));
  };

  // SUBMIT QUOTATION
  const submitQuotation = async (request) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setAvailableError("Please login again.");
      return;
    }

    const form = quotationForms[request._id] || {};

    const price = Number(form.price);
    const labourCharges = Number(form.labourCharges || 0);
    const materialCharges = Number(form.materialCharges || 0);

    if (!Number.isFinite(price) || price <= 0) {
      setAvailableError("Please enter a quotation price greater than zero.");
      return;
    }

    if (
      !Number.isFinite(labourCharges) ||
      labourCharges < 0 ||
      !Number.isFinite(materialCharges) ||
      materialCharges < 0
    ) {
      setAvailableError("Please enter valid labour and material charges.");
      return;
    }

    if (!form.estimatedTime?.trim()) {
      setAvailableError("Please enter the estimated completion time.");
      return;
    }

    try {
      setActionLoading(request._id);
      setAvailableError("");
      setMessage("");

      const data = await fetchJSON(
        `${API}/services/${request._id}/quotations`,
        token,
        {
          method: "POST",
          body: JSON.stringify({
            price,
            labourCharges,
            materialCharges,
            estimatedTime: form.estimatedTime.trim(),
            details: (form.details || "").trim()
          })
        }
      );

      setMessage(data.message || "Quotation submitted successfully!");

      setQuotationForms((previous) => ({
        ...previous,
        [request._id]: {
          price: "",
          labourCharges: "",
          materialCharges: "",
          estimatedTime: "",
          details: ""
        }
      }));

      await loadDashboard();
    } catch (error) {
      setAvailableError(error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // WITHDRAW QUOTATION
  const withdrawQuotation = async (item) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setQuotationsError("Please login again.");
      return;
    }

    const requestId =
      item.serviceRequest?._id ||
      item.serviceRequest ||
      item.request?._id ||
      item.requestId;

    const quotationId =
      item.quotation?._id ||
      item.quotationId ||
      item._id;

    if (!requestId || !quotationId) {
      setQuotationsError("Unable to identify this quotation.");
      return;
    }

    if (!window.confirm("Are you sure you want to withdraw this quotation?")) {
      return;
    }

    try {
      setActionLoading(quotationId);
      setQuotationsError("");
      setMessage("");

      const data = await fetchJSON(
        `${API}/services/${requestId}/quotations/${quotationId}/withdraw`,
        token,
        {
          method: "PUT"
        }
      );

      setMessage(data.message || "Quotation withdrawn successfully.");

      await loadDashboard();
    } catch (error) {
      setQuotationsError(error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // UPDATE SERVICE PROGRESS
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

  // QUOTATION DATA HELPERS
  const getQuotationRequest = (item) => {
    return item.serviceRequest || item.request || {};
  };

  const getQuotationDetails = (item) => {
    return item.quotation || item;
  };

  const getQuotationStatus = (item) => {
    return getQuotationDetails(item).status || "pending";
  };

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
          <strong>{user?.fullName || "Service Provider"}</strong>
          <NotificationBell />
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <div className="provider-layout">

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
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="Profile" />
              ) : (
                user?.fullName
                  ? user.fullName.charAt(0).toUpperCase()
                  : "P"
              )}
            </div>

            <div>
              <strong>{user?.fullName || "Service Provider"}</strong>
              <small>Service Provider</small>
            </div>
          </div>

          <div className="provider-sidebar-label">MAIN MENU</div>

          <nav className="provider-sidebar-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`provider-sidebar-link ${
                  activeSection === item.id ? "active" : ""
                }`}
                onClick={() => handleNavigation(item.id)}
              >
                <span className="provider-sidebar-icon">{item.icon}</span>
                <span>{item.label}</span>

                {item.id === "available" &&
                  availableRequests.length > 0 && (
                    <span className="provider-sidebar-badge">
                      {availableRequests.length}
                    </span>
                  )}

                {item.id === "quotations" &&
                  myQuotations.length > 0 && (
                    <span className="provider-sidebar-badge">
                      {myQuotations.length}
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
            <div className="provider-success">{message}</div>
          )}

          {/* DASHBOARD */}
          {activeSection === "dashboard" && (
            <>
              <section className="provider-welcome">
                <span className="provider-eyebrow">
                  YOUR BUSINESS OVERVIEW
                </span>

                <h2>Welcome, {user?.fullName || "Provider"}!</h2>

                <p>
                  Manage your services, quotations, earnings and customer
                  reviews from one place.
                </p>
              </section>

              <section className="provider-summary">
                <div className="provider-summary-card">
                  <p>Available Requests</p>
                  <h2>{availableRequests.length}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>My Quotations</p>
                  <h2>{myQuotations.length}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>My Service Requests</p>
                  <h2>{myRequests.length}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Average Rating</p>
                  <h2>⭐ {Number(reviewData.averageRating).toFixed(1)}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Total Reviews</p>
                  <h2>{reviewData.totalReviews}</h2>
                </div>
              </section>

              <section className="provider-summary provider-earnings-summary">
                <div className="provider-summary-card">
                  <p>Total Earnings</p>
                  <h2>{formatMoney(paymentSummary.totalEarnings)}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Amount</p>
                  <h2>{formatMoney(paymentSummary.pendingAmount)}</h2>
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
                    <span className="provider-eyebrow">QUICK OVERVIEW</span>
                    <h2>Account Activity</h2>
                  </div>
                </div>

                <div className="provider-quick-links">
                  <button onClick={() => handleNavigation("available")}>
                    <span>⌕</span>
                    <strong>Available Requests</strong>
                    <small>Explore new service opportunities</small>
                  </button>

                  <button onClick={() => handleNavigation("quotations")}>
                    <span>▧</span>
                    <strong>My Quotations</strong>
                    <small>Manage your submitted quotations</small>
                  </button>

                  <button onClick={() => handleNavigation("requests")}>
                    <span>▣</span>
                    <strong>My Service Requests</strong>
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
                  <span className="provider-eyebrow">YOUR ACCOUNT</span>
                  <h2>My Profile</h2>
                  <p>Manage your registered service provider information.</p>
                </div>

                {!isEditingProfile && (
                  <button
                    className="provider-btn"
                    onClick={openProfileEditor}
                  >
                    ✎ Edit Profile
                  </button>
                )}
              </div>

              {profileError && (
                <div className="provider-error">{profileError}</div>
              )}

              {!isEditingProfile ? (
                <>
                  <div className="provider-profile-photo-section">
                    <div className="provider-profile-photo">
                      {user?.profilePicture ? (
                        <img
                          src={user.profilePicture}
                          alt="Provider profile"
                        />
                      ) : (
                        <span>
                          {user?.fullName?.charAt(0)?.toUpperCase() || "P"}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3>{user?.fullName || "Service Provider"}</h3>
                      <p>Service Provider</p>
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
                      <p>Categories</p>
                      <strong>
                        {(user?.serviceCategories?.length
                          ? user.serviceCategories
                          : user?.serviceCategory
                            ? [user.serviceCategory]
                            : []
                        ).map(formatCategory).join(", ") || "Not provided"}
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
                      <strong>{user?.serviceArea || "Not provided"}</strong>
                    </div>

                    <div className="provider-profile-item">
                      <p>Starting Price</p>
                      <strong>{formatMoney(user?.serviceCharges)}</strong>
                    </div>

                    <div className="provider-profile-item">
                      <p>Experience</p>
                      <strong>{user?.experienceYears || 0} Years</strong>
                    </div>
                  </div>
                </>
              ) : (
                <form
                  className="provider-edit-profile-form"
                  onSubmit={saveProfileChanges}
                >
                  <div className="provider-edit-photo-section">
                    <div className="provider-edit-photo">
                      {profilePicturePreview ? (
                        <img
                          src={profilePicturePreview}
                          alt="Profile preview"
                        />
                      ) : (
                        <span>
                          {profileForm.fullName?.charAt(0)?.toUpperCase() || "P"}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3>Profile Picture</h3>
                      <p>Upload a clear picture for your profile.</p>

                      <label className="provider-btn provider-upload-btn">
                        {pictureUploading ? "Uploading..." : "↑ Upload Picture"}

                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfilePictureUpload}
                          disabled={pictureUploading}
                          hidden
                        />
                      </label>

                      <small>Maximum image size: 5 MB</small>
                    </div>
                  </div>

                  <div className="provider-edit-form-grid">
                    <div className="provider-form-field">
                      <label htmlFor="providerFullName">Full Name</label>
                      <input
                        id="providerFullName"
                        type="text"
                        name="fullName"
                        value={profileForm.fullName}
                        onChange={handleProfileChange}
                        required
                      />
                    </div>

                    <div className="provider-form-field">
                      <label>Email Address</label>
                      <input
                        type="email"
                        value={user?.email || ""}
                        disabled
                      />
                      <small>Email cannot be changed here.</small>
                    </div>

                    <div className="provider-form-field">
                      <label htmlFor="providerPhone">Phone Number</label>
                      <input
                        id="providerPhone"
                        type="tel"
                        name="phone"
                        value={profileForm.phone}
                        onChange={handleProfileChange}
                        required
                      />
                    </div>

                    <div className="provider-form-field">
                      <label htmlFor="providerArea">Service Area</label>
                      <input
                        id="providerArea"
                        type="text"
                        name="serviceArea"
                        value={profileForm.serviceArea}
                        onChange={handleProfileChange}
                        placeholder="e.g. Gulshan, Karachi"
                      />
                    </div>

                    <div className="provider-form-field provider-full-width">
                      <label>My Service Categories</label>
                      <p>Select all services that you provide.</p>

                      <div className="provider-category-options">
                        {SERVICE_CATEGORIES.map((category) => (
                          <label
                            className={`provider-category-option ${
                              profileForm.serviceCategories.includes(category)
                                ? "selected"
                                : ""
                            }`}
                            key={category}
                          >
                            <input
                              type="checkbox"
                              checked={profileForm.serviceCategories.includes(
                                category
                              )}
                              onChange={() => handleCategoryToggle(category)}
                            />
                            <span>{formatCategory(category)}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="provider-form-field provider-full-width">
                      <label htmlFor="providerDescription">
                        Service Description
                      </label>

                      <textarea
                        id="providerDescription"
                        name="serviceDescription"
                        value={profileForm.serviceDescription}
                        onChange={handleProfileChange}
                        rows="5"
                        maxLength="2000"
                        placeholder="Describe your services, skills and work quality..."
                      />

                      <small>
                        {profileForm.serviceDescription.length}/2000 characters
                      </small>
                    </div>

                    <div className="provider-form-field">
                      <label htmlFor="providerCharges">
                        Starting Price (PKR)
                      </label>

                      <input
                        id="providerCharges"
                        type="number"
                        name="serviceCharges"
                        min="0"
                        step="1"
                        value={profileForm.serviceCharges}
                        onChange={handleProfileChange}
                      />
                    </div>

                    <div className="provider-form-field">
                      <label htmlFor="providerExperience">
                        Experience (Years)
                      </label>

                      <input
                        id="providerExperience"
                        type="number"
                        name="experienceYears"
                        min="0"
                        max="60"
                        step="1"
                        value={profileForm.experienceYears}
                        onChange={handleProfileChange}
                      />
                    </div>
                  </div>

                  <div className="provider-edit-actions">
                    <button
                      type="button"
                      className="provider-btn reject"
                      onClick={cancelProfileEditing}
                      disabled={profileSaving}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="provider-btn"
                      disabled={profileSaving || pictureUploading}
                    >
                      {profileSaving ? "Saving Changes..." : "✓ Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* EARNINGS */}
          {activeSection === "earnings" && (
            <section className="provider-section">
              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">FINANCIAL OVERVIEW</span>
                  <h2>Earnings & Payments</h2>
                  <p>Track your service payments and earnings summary.</p>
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
                <div className="provider-error">{earningsError}</div>
              )}

              <div className="provider-summary provider-earnings-summary">
                <div className="provider-summary-card">
                  <p>Total Earnings</p>
                  <h2>{formatMoney(paymentSummary.totalEarnings)}</h2>
                </div>

                <div className="provider-summary-card">
                  <p>Pending Amount</p>
                  <h2>{formatMoney(paymentSummary.pendingAmount)}</h2>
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
                  <h2>{formatMoney(paymentSummary.refundedAmount)}</h2>
                </div>
              </div>

              <div className="provider-payment-note">
                <strong>Note:</strong> Total Earnings represents successful
                payments recorded by RIHAVO. It does not necessarily mean
                that the amount has been transferred to your bank account.
              </div>
            </section>
          )}

          {/* PAYMENT HISTORY */}
          {activeSection === "history" && (
            <section className="provider-section">
              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">TRANSACTION RECORDS</span>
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
                <div className="provider-error">{earningsError}</div>
              )}

              {earningsLoading ? (
                <div className="provider-empty">
                  Loading payment history...
                </div>
              ) : earningsData.payments.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Payment Records Yet</h3>
                  <p>
                    Your service payment records will appear here when
                    students make payments.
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
                            {payment.serviceRequest?.title || "Service Payment"}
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
                          {formatDate(payment.paidAt || payment.createdAt)}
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

          {/* REVIEWS */}
          {activeSection === "reviews" && (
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
                <div className="provider-error">{reviewError}</div>
              )}

              <div className="provider-rating-box">
                <div className="provider-rating-number">
                  ⭐ {Number(reviewData.averageRating).toFixed(1)} / 5
                </div>

                <div className="provider-stars">
                  {"★".repeat(
                    Math.min(
                      5,
                      Math.max(0, Math.round(Number(reviewData.averageRating)))
                    )
                  )}
                  {"☆".repeat(
                    5 -
                    Math.min(
                      5,
                      Math.max(0, Math.round(Number(reviewData.averageRating)))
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
                    <h4>{review.student?.fullName || "Student"}</h4>

                    <div className="provider-stars">
                      {"★".repeat(
                        Math.min(5, Math.max(0, Number(review.rating) || 0))
                      )}
                      {"☆".repeat(
                        5 -
                        Math.min(5, Math.max(0, Number(review.rating) || 0))
                      )}
                    </div>

                    <p>
                      <strong>Service:</strong>{" "}
                      {review.serviceRequest?.title || "Service"}
                    </p>

                    <p>
                      {review.comment || "No written feedback provided."}
                    </p>

                    <small>{formatDate(review.createdAt)}</small>
                  </article>
                ))
              )}
            </section>
          )}

          {/* AVAILABLE REQUESTS AND QUOTATION FORM */}
          {activeSection === "available" && (
            <section className="provider-section">
              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">NEW OPPORTUNITIES</span>
                  <h2>Available Service Requests</h2>
                  <p>
                    Review student requests and submit your service quotation.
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
                <div className="provider-error">{availableError}</div>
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
                availableRequests.map((request) => {
                  const form = quotationForms[request._id] || {};

                  return (
                    <article
                      className="provider-request-card"
                      key={request._id}
                    >
                      <div className="provider-request-top">
                        <h3>{request.title}</h3>
                        <span className="provider-status">Pending</span>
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
                          {formatCategory(
                            request.serviceCategory || request.category
                          )}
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

                      <div className="provider-action-area provider-quotation-form">
                        <h3>Submit Your Quotation</h3>

                        <p>
                          Enter your estimated service price and charges.
                          The student will review your quotation.
                        </p>

                        <div className="provider-quotation-grid">
                          <div>
                            <label>Service Price (PKR) *</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              placeholder="Total quotation price"
                              value={form.price ?? ""}
                              onChange={(e) =>
                                handleQuotationChange(
                                  request._id,
                                  "price",
                                  e.target.value
                                )
                              }
                            />
                          </div>

                          <div>
                            <label>Labour Charges (PKR)</label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="Labour charges"
                              value={form.labourCharges ?? ""}
                              onChange={(e) =>
                                handleQuotationChange(
                                  request._id,
                                  "labourCharges",
                                  e.target.value
                                )
                              }
                            />
                          </div>

                          <div>
                            <label>Material Charges (PKR)</label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="Material charges"
                              value={form.materialCharges ?? ""}
                              onChange={(e) =>
                                handleQuotationChange(
                                  request._id,
                                  "materialCharges",
                                  e.target.value
                                )
                              }
                            />
                          </div>

                          <div>
                            <label>Estimated Completion Time *</label>
                            <input
                              type="text"
                              placeholder="e.g. 2 hours or 1 day"
                              value={form.estimatedTime ?? ""}
                              onChange={(e) =>
                                handleQuotationChange(
                                  request._id,
                                  "estimatedTime",
                                  e.target.value
                                )
                              }
                            />
                          </div>

                          <div className="provider-quotation-full-width">
                            <label>Additional Details</label>
                            <textarea
                              rows="3"
                              maxLength="1000"
                              placeholder="Explain your work, included services or other details..."
                              value={form.details ?? ""}
                              onChange={(e) =>
                                handleQuotationChange(
                                  request._id,
                                  "details",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                        </div>

                        <button
                          className="provider-btn"
                          onClick={() => submitQuotation(request)}
                          disabled={actionLoading === request._id}
                        >
                          {actionLoading === request._id
                            ? "Submitting..."
                            : "✓ Submit Quotation"}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          )}

          {/* MY QUOTATIONS */}
          {activeSection === "quotations" && (
            <section className="provider-section">
              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">YOUR PRICE OFFERS</span>
                  <h2>My Quotations</h2>
                  <p>
                    Track quotations you have submitted to students.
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

              {quotationsError && (
                <div className="provider-error">{quotationsError}</div>
              )}

              {loading ? (
                <div className="provider-empty">
                  Loading your quotations...
                </div>
              ) : myQuotations.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Quotations Yet</h3>
                  <p>
                    Your submitted quotations will appear here.
                    Visit Available Requests to submit your first quotation.
                  </p>

                  <button
                    className="provider-btn"
                    onClick={() => handleNavigation("available")}
                  >
                    View Available Requests
                  </button>
                </div>
              ) : (
                <div className="provider-quotation-list">
                  {myQuotations.map((item, index) => {
                    const request = getQuotationRequest(item);
                    const quotation = getQuotationDetails(item);
                    const status = getQuotationStatus(item);

                    const quotationId =
                      quotation._id || item.quotationId || item._id;

                    const student =
                      item.student ||
                      request.student ||
                      {};

                    return (
                      <article
                        className="provider-request-card provider-quotation-card"
                        key={quotationId || index}
                      >
                        <div className="provider-request-top">
                          <h3>{request.title || "Service Request"}</h3>

                          <span
                            className={`provider-status ${status}`}
                          >
                            {formatCategory(status)}
                          </span>
                        </div>

                        <div className="provider-request-details">
                          <p>
                            <strong>Student:</strong>{" "}
                            {student.fullName || student.name || "Student"}
                          </p>

                          <p>
                            <strong>Category:</strong>{" "}
                            {formatCategory(
                              request.serviceCategory || request.category
                            )}
                          </p>

                          <p>
                            <strong>Service Area:</strong>{" "}
                            {request.serviceArea || "Not available"}
                          </p>

                          <p>
                            <strong>Quotation Price:</strong>{" "}
                            {formatMoney(quotation.price)}
                          </p>

                          <p>
                            <strong>Labour Charges:</strong>{" "}
                            {formatMoney(quotation.labourCharges)}
                          </p>

                          <p>
                            <strong>Material Charges:</strong>{" "}
                            {formatMoney(quotation.materialCharges)}
                          </p>

                          <p>
                            <strong>Estimated Time:</strong>{" "}
                            {quotation.estimatedTime || "Not provided"}
                          </p>

                          <p>
                            <strong>Submitted Date:</strong>{" "}
                            {formatDate(
                              quotation.submittedAt || quotation.createdAt
                            )}
                          </p>
                        </div>

                        {quotation.details && (
                          <div className="provider-quotation-details">
                            <strong>Additional Details:</strong>
                            <p>{quotation.details}</p>
                          </div>
                        )}

                        {status === "pending" && (
                          <div className="provider-action-area">
                            <button
                              className="provider-btn reject"
                              onClick={() => withdrawQuotation(item)}
                              disabled={actionLoading === quotationId}
                            >
                              {actionLoading === quotationId
                                ? "Withdrawing..."
                                : "Withdraw Quotation"}
                            </button>
                          </div>
                        )}

                        {status === "accepted" && (
                          <p className="provider-completed-message">
                            ✓ Your quotation has been accepted by the student.
                          </p>
                        )}

                        {status === "rejected" && (
                          <p className="provider-payment-failure">
                            This quotation was not selected.
                          </p>
                        )}

                        {status === "withdrawn" && (
                          <p className="provider-payment-failure">
                            You withdrew this quotation.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* MY SERVICE REQUESTS */}
          {activeSection === "requests" && (
            <section className="provider-section">
              <div className="provider-section-heading">
                <div>
                  <span className="provider-eyebrow">YOUR WORK</span>
                  <h2>My Service Requests</h2>
                  <p>
                    Manage the service requests assigned to you.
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
                <div className="provider-error">{myRequestsError}</div>
              )}

              {loading ? (
                <p>Loading your service requests...</p>
              ) : myRequests.length === 0 ? (
                <div className="provider-empty">
                  <h3>No Assigned Requests</h3>
                  <p>
                    When a student accepts your quotation, the request
                    will appear here.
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

                      <span className={`provider-status ${request.status}`}>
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
            <small>© 2026 RIHAVO. All rights reserved.</small>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default ServiceProviderDashboard;