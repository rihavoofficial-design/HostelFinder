import { useState, useEffect } from "react";
import "./AdminDashboard.css";

function AdminDashboard({ onLogout }) {
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [deletingHostel, setDeletingHostel] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Dashboard Statistics
  const [stats, setStats] = useState({
    totalHostels: 0,
    pendingHostels: 0,
    approvedHostels: 0,
    rejectedHostels: 0,
    totalStudents: 0,
    totalOwners: 0
  });

  const [statsLoading, setStatsLoading] = useState(true);

  // Booking Management States
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingStatus, setBookingStatus] = useState("all");

  // Fetch Dashboard Statistics
  const fetchDashboardStats = async () => {
    try {
      setStatsLoading(true);

      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://rihavo-api.vercel.app/api/admin/stats",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load statistics");
      }

      setStats(data.stats);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch Hostels According to Status
  const fetchHostels = async (status = selectedStatus) => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://rihavo-api.vercel.app/api/admin/all-hostels?status=${status}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load hostels");
      }

      setHostels(data.hostels || []);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch All Bookings According to Status
  const fetchBookings = async (status = bookingStatus) => {
    try {
      setBookingsLoading(true);

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://rihavo-api.vercel.app/api/bookings/admin/all?status=${status}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load bookings");
      }

      setBookings(data.bookings || []);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBookingsLoading(false);
    }
  };

  // Change Hostel Status
  const handleHostelStatus = async (hostelId, status) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://rihavo-api.vercel.app/api/admin/hostel/${hostelId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update hostel status");
      }

      await fetchHostels(selectedStatus);
      await fetchDashboardStats();

      setMessage(`Hostel ${status} successfully!`);

    } catch (error) {
      setMessage(error.message);
    }
  };

  // Delete Hostel
  const handleDeleteHostel = async (hostelId, hostelName) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${hostelName}"?`
    );

    if (!confirmDelete) return;

    try {
      setDeletingHostel(hostelId);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://rihavo-api.vercel.app/api/admin/hostel/${hostelId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete hostel");
      }

      await fetchHostels(selectedStatus);
      await fetchDashboardStats();

      setMessage("Hostel deleted successfully!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setDeletingHostel("");
    }
  };

  // Change Hostel Filter
  const handleFilterChange = (status) => {
    setSelectedStatus(status);
    fetchHostels(status);
  };

  // Change Booking Filter
  const handleBookingFilterChange = (status) => {
    setBookingStatus(status);
    fetchBookings(status);
  };

  // Format Date
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString();
  };

  // Initial Data Loading
  useEffect(() => {
    fetchHostels("all");
    fetchDashboardStats();
    fetchBookings("all");
  }, []);

  return (
    <div className="admin-dashboard">

      <header className="admin-header">
        <h2>RIHAVO - Admin Panel</h2>
        <button onClick={onLogout}>Logout</button>
      </header>

      <div className="admin-content">

        <h1>Admin Dashboard</h1>
        <p>Manage your RIHAVO platform.</p>

        {/* DASHBOARD STATISTICS */}
        <h2>Platform Overview</h2>

        {statsLoading ? (
          <p>Loading statistics...</p>
        ) : (

          <div className="admin-stats-grid">

            <div className="admin-stat-card total-card">
              <h3>Total Hostels</h3>
              <h1>{stats.totalHostels}</h1>
            </div>

            <div className="admin-stat-card pending-card">
              <h3>Pending Hostels</h3>
              <h1>{stats.pendingHostels}</h1>
            </div>

            <div className="admin-stat-card approved-card">
              <h3>Approved Hostels</h3>
              <h1>{stats.approvedHostels}</h1>
            </div>

            <div className="admin-stat-card rejected-card">
              <h3>Rejected Hostels</h3>
              <h1>{stats.rejectedHostels}</h1>
            </div>

            <div className="admin-stat-card students-card">
              <h3>Total Students</h3>
              <h1>{stats.totalStudents}</h1>
            </div>

            <div className="admin-stat-card owners-card">
              <h3>Total Owners</h3>
              <h1>{stats.totalOwners}</h1>
            </div>

          </div>
        )}

        {/* HOSTEL MANAGEMENT */}
        <h2>Manage Hostel Listings</h2>

        <div className="admin-filters">

          {["all", "pending", "approved", "rejected"].map((status) => (
            <button
              key={status}
              className={selectedStatus === status ? "active-filter" : ""}
              onClick={() => handleFilterChange(status)}
            >
              {status === "all"
                ? "All Hostels"
                : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}

        </div>

        <h2>
          {selectedStatus === "all"
            ? "All Hostels"
            : `${selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)} Hostels`}
        </h2>

        {loading ? (
          <p>Loading hostels...</p>
        ) : hostels.length === 0 ? (
          <p>No hostels available in this category.</p>
        ) : (

          hostels.map((hostel) => (

            <div className="admin-hostel-card" key={hostel._id}>

              <h3>{hostel.hostelName}</h3>

              {hostel.images && hostel.images.length > 0 && (
                <div className="admin-hostel-images">

                  {hostel.images.map((image, index) => (
                    <img
                      key={index}
                      src={`https://rihavo-api.vercel.app${image}`}
                      alt={`${hostel.hostelName} ${index + 1}`}
                      style={{
                        width: "180px",
                        height: "130px",
                        objectFit: "cover",
                        borderRadius: "8px",
                        margin: "8px"
                      }}
                    />
                  ))}

                </div>
              )}

              <p>Location: {hostel.location}</p>
              <p>Monthly Rent: PKR {hostel.monthlyRent}</p>
              <p>Contact: {hostel.contactNumber}</p>

              <p>
                Owner: {hostel.owner?.fullName || "Unknown"}
              </p>

              <p>
                Email: {hostel.owner?.email || "Not available"}
              </p>

              <p>
                Status: <strong>{hostel.status.toUpperCase()}</strong>
              </p>

              <div className="admin-actions">

                {hostel.status !== "approved" && (
                  <button
                    onClick={() =>
                      handleHostelStatus(hostel._id, "approved")
                    }
                  >
                    Approve
                  </button>
                )}

                {hostel.status !== "rejected" && (
                  <button
                    onClick={() =>
                      handleHostelStatus(hostel._id, "rejected")
                    }
                  >
                    Reject
                  </button>
                )}

                <button
                  onClick={() =>
                    handleDeleteHostel(hostel._id, hostel.hostelName)
                  }
                  disabled={deletingHostel === hostel._id}
                  style={{
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    padding: "10px 16px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    marginLeft: "8px"
                  }}
                >
                  {deletingHostel === hostel._id
                    ? "Deleting..."
                    : "Delete Hostel"}
                </button>

              </div>

            </div>

          ))
        )}

        {/* BOOKING MANAGEMENT */}
        <div className="admin-booking-section">

          <h2>Booking Management</h2>

          <p>View and monitor all student hostel booking requests.</p>

          {/* BOOKING FILTERS */}
          <div className="admin-filters">

            {["all", "pending", "approved", "rejected", "cancelled"].map((status) => (
              <button
                key={status}
                className={bookingStatus === status ? "active-filter" : ""}
                onClick={() => handleBookingFilterChange(status)}
              >
                {status === "all"
                  ? "All Bookings"
                  : status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}

          </div>

          <h3>
            {bookingStatus === "all"
              ? "All Bookings"
              : `${bookingStatus.charAt(0).toUpperCase() + bookingStatus.slice(1)} Bookings`}
          </h3>

          {bookingsLoading ? (
            <p>Loading bookings...</p>
          ) : bookings.length === 0 ? (
            <p>No bookings available in this category.</p>
          ) : (

            <div className="admin-bookings-grid">

              {bookings.map((booking) => (

                <div className="admin-booking-card" key={booking._id}>

                  <div className="admin-booking-heading">
                    <h3>
                      {booking.hostel?.hostelName || "Hostel unavailable"}
                    </h3>

                    <span className={`booking-status ${booking.status}`}>
                      {booking.status?.toUpperCase()}
                    </span>
                  </div>

                  <p>
                    <strong>Student:</strong>{" "}
                    {booking.studentName || booking.student?.fullName || "Unknown"}
                  </p>

                  <p>
                    <strong>Student Email:</strong>{" "}
                    {booking.student?.email || "Not available"}
                  </p>

                  <p>
                    <strong>Contact:</strong>{" "}
                    {booking.contactNumber || booking.student?.phone || "Not available"}
                  </p>

                  <p>
                    <strong>Hostel Location:</strong>{" "}
                    {booking.hostel?.location || "Not available"}
                  </p>

                  <p>
                    <strong>City:</strong>{" "}
                    {booking.hostel?.city || "Not available"}
                  </p>

                  <p>
                    <strong>Check-in Date:</strong>{" "}
                    {formatDate(booking.checkInDate)}
                  </p>

                  <p>
                    <strong>Requested Beds:</strong>{" "}
                    {booking.requestedBeds}
                  </p>

                  <p>
                    <strong>Total Amount:</strong>{" "}
                    PKR {booking.totalAmount?.toLocaleString() || 0}
                  </p>

                  <p>
                    <strong>Booking Created:</strong>{" "}
                    {formatDate(booking.createdAt)}
                  </p>

                  <p>
                    <strong>Booking ID:</strong>{" "}
                    {booking._id}
                  </p>

                </div>

              ))}

            </div>
          )}

        </div>

        {message && <p className="admin-message">{message}</p>}

      </div>
    </div>
  );
}

export default AdminDashboard;