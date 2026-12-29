import "./HostelOwnerDashboard.css";
import { useEffect, useMemo, useState } from "react";

const API = "https://rihavo-api.vercel.app/api";

const initialForm = {
  hostelName: "",
  description: "",
  location: "",
  city: "Karachi",
  monthlyRent: "",
  securityDeposit: "",
  gender: "male",
  roomType: "double",
  facilities: "",
  totalBeds: "",
  availableBeds: "",
  contactNumber: "",
};

const emptyRoom = {
  roomNumber: "",
  roomType: "shared",
  capacity: 2,
  monthlyRent: "",
  description: "",
};

const emptyOffline = {
  hostelId: "",
  roomId: "",
  studentName: "",
  contactNumber: "",
  checkInDate: "",
  requestedBeds: 1,
};

function HostelOwnerDashboard({ onLogout }) {
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const [activeSection, setActiveSection] = useState("overview");
  const [myHostels, setMyHostels] = useState([]);
  const [bookingRequests, setBookingRequests] = useState([]);
  const [bedListingRequests, setBedListingRequests] = useState([]);

  const [listingsLoading, setListingsLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bedListingsLoading, setBedListingsLoading] = useState(true);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [bookingMessage, setBookingMessage] = useState("");
  const [bedListingMessage, setBedListingMessage] = useState("");

  const [hostelFilter, setHostelFilter] = useState("all");
  const [hostelSearch, setHostelSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState("all");

  const [processingBooking, setProcessingBooking] = useState("");
  const [processingBedListing, setProcessingBedListing] = useState("");
  const [deletingHostel, setDeletingHostel] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState(initialForm);
  const [images, setImages] = useState([]);
  const [roomHostelId, setRoomHostelId] = useState("");
  const [roomForm, setRoomForm] = useState(emptyRoom);
  const [roomImages, setRoomImages] = useState([]);
  const [editingRoomId, setEditingRoomId] = useState("");
  const [roomSaving, setRoomSaving] = useState(false);
  const [roomBusyId, setRoomBusyId] = useState("");
  const [offlineForm, setOfflineForm] = useState(emptyOffline);
  const [offlineSaving, setOfflineSaving] = useState(false);

  // Finance records are stored locally in this browser for now.
  // They are not shared across devices until a backend finance API is added.
  const [financeExpenses, setFinanceExpenses] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rihavoOwnerExpenses") || "[]"); }
    catch { return []; }
  });
  const [financeStaff, setFinanceStaff] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rihavoOwnerStaff") || "[]"); }
    catch { return []; }
  });
  const [expenseForm, setExpenseForm] = useState({
    title: "", category: "Utilities", amount: "", date: new Date().toISOString().slice(0, 10)
  });
  const [staffForm, setStaffForm] = useState({ name: "", role: "", salary: "" });
  const [financePeriod, setFinancePeriod] = useState("month");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const parseResponse = async (response, fallback) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || fallback);
    }
    return data;
  };

  // =====================================
  // FETCH OWNER'S HOSTELS
  // =====================================
  const fetchMyHostels = async () => {
    try {
      const response = await fetch(`${API}/hostels/my-listings`, { headers });
      const data = await parseResponse(
        response,
        "Unable to load hostel listings."
      );
      setMyHostels(Array.isArray(data.hostels) ? data.hostels : []);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setListingsLoading(false);
    }
  };

  // =====================================
  // FETCH BOOKING REQUESTS
  // =====================================
  const fetchBookingRequests = async () => {
    try {
      const response = await fetch(`${API}/bookings/owner-requests`, { headers });
      const data = await parseResponse(
        response,
        "Unable to load booking requests."
      );
      setBookingRequests(Array.isArray(data.bookings) ? data.bookings : []);
      setBookingMessage("");
    } catch (error) {
      setBookingMessage(error.message);
    } finally {
      setBookingsLoading(false);
    }
  };

  // =====================================
  // FETCH BED-SHARING REQUESTS
  // =====================================
  const fetchBedListingRequests = async () => {
    try {
      setBedListingsLoading(true);
      const response = await fetch(`${API}/bed-listings/owner-requests`, {
        headers,
      });
      const data = await parseResponse(
        response,
        "Unable to load bed-sharing requests."
      );
      setBedListingRequests(Array.isArray(data.listings) ? data.listings : []);
      setBedListingMessage("");
    } catch (error) {
      setBedListingMessage(error.message);
    } finally {
      setBedListingsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyHostels();
    fetchBookingRequests();
    fetchBedListingRequests();
    // These requests should run once when the owner dashboard opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(
    () => ({
      total: myHostels.length,
      approved: myHostels.filter((hostel) => hostel.status === "approved").length,
      pending: myHostels.filter((hostel) => hostel.status === "pending").length,
      rejected: myHostels.filter((hostel) => hostel.status === "rejected").length,
      totalBeds: myHostels.reduce(
        (total, hostel) => total + Number(hostel.totalBeds || 0),
        0
      ),
      availableBeds: myHostels.reduce(
        (total, hostel) => total + Number(hostel.availableBeds || 0),
        0
      ),
      pendingBookings: bookingRequests.filter(
        (booking) => booking.status === "pending"
      ).length,
      pendingBedListings: bedListingRequests.length,
    }),
    [myHostels, bookingRequests, bedListingRequests]
  );

  useEffect(() => {
    localStorage.setItem("rihavoOwnerExpenses", JSON.stringify(financeExpenses));
  }, [financeExpenses]);

  useEffect(() => {
    localStorage.setItem("rihavoOwnerStaff", JSON.stringify(financeStaff));
  }, [financeStaff]);

  const analytics = useMemo(() => {
    const now = new Date();
    const sameMonth = (value) => {
      if (!value) return false;
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();
    };
    const approved = bookingRequests.filter((b) => b.status === "approved");
    const currentBookings = approved.filter((b) => {
      const start = b.checkInDate ? new Date(b.checkInDate) : null;
      const end = b.checkOutDate ? new Date(b.checkOutDate) : null;
      return start && !Number.isNaN(start.getTime()) && start <= now &&
        (!end || Number.isNaN(end.getTime()) || end >= now);
    });
    const todayKey = now.toDateString();
    const todayCheckIns = approved.filter((b) =>
      b.checkInDate && new Date(b.checkInDate).toDateString() === todayKey
    ).length;
    const hasCheckoutDates = approved.some((b) => b.checkOutDate);
    const todayCheckOuts = approved.filter((b) =>
      b.checkOutDate && new Date(b.checkOutDate).toDateString() === todayKey
    ).length;

    const currentExpenses = financeExpenses.filter((e) =>
      financePeriod === "all" || sameMonth(e.date)
    );
    const currentIncomeBookings = approved.filter((b) =>
      financePeriod === "all" || sameMonth(b.createdAt || b.checkInDate)
    );
    const income = currentIncomeBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    const expenses = currentExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const salaries = financeStaff.reduce((sum, s) => sum + Number(s.salary || 0), 0);
    const totalExpenses = expenses + salaries;
    const maleArrivals = approved.filter((b) =>
      b.checkInDate && new Date(b.checkInDate).toDateString() === todayKey &&
      ["male", "m", "boy"].includes(String(b.student?.gender || b.gender || "").toLowerCase())
    ).length;
    const femaleArrivals = approved.filter((b) =>
      b.checkInDate && new Date(b.checkInDate).toDateString() === todayKey &&
      ["female", "f", "girl"].includes(String(b.student?.gender || b.gender || "").toLowerCase())
    ).length;
    const maleLeaving = approved.filter((b) =>
      b.checkOutDate && new Date(b.checkOutDate).toDateString() === todayKey &&
      ["male", "m", "boy"].includes(String(b.student?.gender || b.gender || "").toLowerCase())
    ).length;
    const femaleLeaving = approved.filter((b) =>
      b.checkOutDate && new Date(b.checkOutDate).toDateString() === todayKey &&
      ["female", "f", "girl"].includes(String(b.student?.gender || b.gender || "").toLowerCase())
    ).length;

    return {
      approvedCount: approved.length,
      staying: currentBookings.length,
      todayCheckIns,
      todayCheckOuts,
      hasCheckoutDates,
      maleArrivals,
      femaleArrivals,
      maleLeaving,
      femaleLeaving,
      income,
      expenses,
      salaries,
      totalExpenses,
      profit: income - totalExpenses,
      occupiedBeds: Math.max(0, stats.totalBeds - stats.availableBeds),
      occupancy: stats.totalBeds ? Math.round(((stats.totalBeds - stats.availableBeds) / stats.totalBeds) * 100) : 0,
      expenseCategories: ["Utilities", "Maintenance", "Food", "Other"].map((category) => ({
        category,
        amount: currentExpenses.filter((e) => e.category === category).reduce((sum, e) => sum + Number(e.amount || 0), 0)
      }))
    };
  }, [bookingRequests, financeExpenses, financeStaff, financePeriod, stats]);

  const addExpense = (event) => {
    event.preventDefault();
    if (!expenseForm.title.trim() || Number(expenseForm.amount) <= 0 || !expenseForm.date) {
      showMessage("Expense title, valid amount and date are required.", "error");
      return;
    }
    setFinanceExpenses((items) => [{ ...expenseForm, id: Date.now(), amount: Number(expenseForm.amount) }, ...items]);
    setExpenseForm({ title: "", category: "Utilities", amount: "", date: new Date().toISOString().slice(0, 10) });
    showMessage("Expense saved in this browser.");
  };

  const addStaff = (event) => {
    event.preventDefault();
    if (!staffForm.name.trim() || !staffForm.role.trim() || Number(staffForm.salary) <= 0) {
      showMessage("Enter staff name, role and valid monthly salary.", "error");
      return;
    }
    setFinanceStaff((items) => [...items, { ...staffForm, id: Date.now(), salary: Number(staffForm.salary) }]);
    setStaffForm({ name: "", role: "", salary: "" });
    showMessage("Staff salary record saved in this browser.");
  };

  const money = (value) => `PKR ${Number(value || 0).toLocaleString()}`;

  const filteredHostels = myHostels.filter((hostel) => {
    const statusMatch =
      hostelFilter === "all" || hostel.status === hostelFilter;
    const text = `${hostel.hostelName || ""} ${hostel.location || ""} ${hostel.city || ""}`.toLowerCase();
    return statusMatch && text.includes(hostelSearch.toLowerCase());
  });

  const filteredBookings =
    bookingFilter === "all"
      ? bookingRequests
      : bookingRequests.filter((booking) => booking.status === bookingFilter);

  const formatDate = (value) => {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Not available"
      : date.toLocaleDateString();
  };

  const statusClass = (status) =>
    `status-badge status-${status || "pending"}`;

  const selectedHostel = myHostels.find(
    (hostel) => hostel._id === roomHostelId
  );
  const offlineHostel = myHostels.find(
    (hostel) => hostel._id === offlineForm.hostelId
  );
  const offlineRoom = offlineHostel?.rooms?.find(
    (room) => room._id === offlineForm.roomId
  );

  // =====================================
  // HOSTEL IMAGE VALIDATION
  // =====================================
  const handleHostelImages = (event) => {
    const files = Array.from(event.target.files || []);
    const invalidFiles = files.some(
      (file) =>
        !file.type.startsWith("image/") || file.size > 5 * 1024 * 1024
    );

    if (files.length > 5 || invalidFiles) {
      showMessage(
        "Maximum 5 images allowed; each must be a valid image under 5 MB.",
        "error"
      );
      event.target.value = "";
      setImages([]);
      return;
    }

    setImages(files);
  };

  // =====================================
  // ROOM IMAGE VALIDATION
  // =====================================
  const handleRoomImages = (event) => {
    const files = Array.from(event.target.files || []);
    const invalidFiles = files.some(
      (file) =>
        !file.type.startsWith("image/") || file.size > 5 * 1024 * 1024
    );

    if (files.length > 5 || invalidFiles) {
      showMessage(
        "Maximum 5 images allowed; each must be a valid image under 5 MB.",
        "error"
      );
      event.target.value = "";
      setRoomImages([]);
      return;
    }

    setRoomImages(files);
  };

  // =====================================
  // ADD HOSTEL
  // =====================================
  const handleSubmitHostel = async (event) => {
    event.preventDefault();

    const total = Number(formData.totalBeds);
    const available = Number(formData.availableBeds);

    if (
      total < 1 ||
      available < 0 ||
      available > total ||
      Number(formData.monthlyRent) <= 0
    ) {
      showMessage("Please enter valid rent and bed numbers.", "error");
      return;
    }

    setLoading(true);

    try {
      const body = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        body.append(key, value);
      });
      body.set(
        "facilities",
        formData.facilities
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
          .join(",")
      );
      images.forEach((file) => body.append("images", file));

      const response = await fetch(`${API}/hostels/add`, {
        method: "POST",
        headers,
        body,
      });
      const data = await parseResponse(response, "Unable to add hostel.");

      showMessage(data.message || "Hostel submitted for admin approval.");
      setFormData(initialForm);
      setImages([]);

      const input = document.getElementById("hostel-images");
      if (input) input.value = "";

      await fetchMyHostels();
      setActiveSection("listings");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // APPROVE / REJECT NORMAL BOOKING
  // =====================================
  const handleBookingStatus = async (bookingId, status) => {
    if (!window.confirm(`Are you sure you want to ${status} this booking?`)) {
      return;
    }

    setProcessingBooking(bookingId);

    try {
      const response = await fetch(`${API}/bookings/${bookingId}/status`, {
        method: "PUT",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });
      const data = await parseResponse(
        response,
        "Unable to update booking."
      );

      setBookingMessage(data.message || "Booking updated.");
      await Promise.all([fetchBookingRequests(), fetchMyHostels()]);
    } catch (error) {
      setBookingMessage(error.message);
    } finally {
      setProcessingBooking("");
    }
  };

  // =====================================
  // APPROVE / REJECT BED-SHARING REQUEST
  // =====================================
  const handleBedListingApproval = async (listingId, status) => {
    const action = status === "approved" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this bed-sharing request?`
      )
    ) {
      return;
    }

    setProcessingBedListing(listingId);
    setBedListingMessage("");

    try {
      const response = await fetch(
        `${API}/bed-listings/${listingId}/owner-approval`,
        {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await parseResponse(
        response,
        "Unable to update bed-sharing request."
      );

      setBedListingMessage(data.message || "Bed-sharing request updated.");
      await fetchBedListingRequests();
    } catch (error) {
      setBedListingMessage(error.message);
    } finally {
      setProcessingBedListing("");
    }
  };

  // =====================================
  // DELETE HOSTEL
  // =====================================
  const handleDeleteHostel = async (hostel) => {
    if (
      !window.confirm(
        `Delete "${hostel.hostelName}"? This cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingHostel(hostel._id);

    try {
      const response = await fetch(`${API}/hostels/${hostel._id}`, {
        method: "DELETE",
        headers,
      });
      const data = await parseResponse(response, "Unable to delete hostel.");

      showMessage(data.message || "Hostel deleted.");
      await Promise.all([fetchMyHostels(), fetchBedListingRequests()]);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setDeletingHostel("");
    }
  };

  // =====================================
  // ROOM FORM HELPERS
  // =====================================
  const resetRoomForm = () => {
    setRoomForm(emptyRoom);
    setRoomImages([]);
    setEditingRoomId("");
    const input = document.getElementById("room-images");
    if (input) input.value = "";
  };

  const startEditRoom = (room) => {
    setEditingRoomId(room._id);
    setRoomForm({
      roomNumber: room.roomNumber || "",
      roomType: room.roomType || "shared",
      capacity: room.capacity || room.beds?.length || 1,
      monthlyRent: room.monthlyRent || "",
      description: room.description || "",
    });
    setRoomImages([]);
    setActiveSection("rooms");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // =====================================
  // ADD / UPDATE ROOM
  // =====================================
  const saveRoom = async (event) => {
    event.preventDefault();

    if (!roomHostelId) {
      showMessage("Select a hostel first.", "error");
      return;
    }

    if (
      !roomForm.roomNumber.trim() ||
      Number(roomForm.capacity) < 1 ||
      Number(roomForm.monthlyRent) <= 0
    ) {
      showMessage("Enter room number, capacity and valid rent.", "error");
      return;
    }

    setRoomSaving(true);

    try {
      const body = new FormData();
      Object.entries(roomForm).forEach(([key, value]) => {
        body.append(key, value);
      });
      roomImages.forEach((file) => body.append("images", file));

      const url = editingRoomId
        ? `${API}/rooms/${roomHostelId}/${editingRoomId}`
        : `${API}/rooms/add`;

      if (!editingRoomId) {
        body.append("hostelId", roomHostelId);
      }

      const response = await fetch(url, {
        method: editingRoomId ? "PUT" : "POST",
        headers,
        body,
      });
      const data = await parseResponse(response, "Unable to save room.");

      showMessage(
        data.message || (editingRoomId ? "Room updated." : "Room added.")
      );
      resetRoomForm();
      await fetchMyHostels();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setRoomSaving(false);
    }
  };

  // =====================================
  // DELETE ROOM
  // =====================================
  const deleteRoom = async (hostelId, room) => {
    if (!window.confirm(`Delete room ${room.roomNumber}?`)) return;

    setRoomBusyId(room._id);

    try {
      const response = await fetch(
        `${API}/rooms/${hostelId}/${room._id}`,
        { method: "DELETE", headers }
      );
      const data = await parseResponse(response, "Unable to delete room.");

      showMessage(data.message || "Room deleted.");
      await fetchMyHostels();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setRoomBusyId("");
    }
  };

  // =====================================
  // TOGGLE BED MAINTENANCE
  // =====================================
  const toggleBedMaintenance = async (hostelId, roomId, bed) => {
    const status = bed.status === "maintenance" ? "available" : "maintenance";
    setRoomBusyId(bed._id);

    try {
      const response = await fetch(
        `${API}/rooms/${hostelId}/${roomId}/beds/${bed._id}`,
        {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = await parseResponse(
        response,
        "Unable to update bed status."
      );

      showMessage(data.message || `Bed marked ${status}.`);
      await fetchMyHostels();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setRoomBusyId("");
    }
  };

  // =====================================
  // CREATE WALK-IN / OFFLINE BOOKING
  // =====================================
  const submitOfflineBooking = async (event) => {
    event.preventDefault();

    if (
      !offlineForm.hostelId ||
      !offlineForm.roomId ||
      !offlineForm.studentName.trim() ||
      !offlineForm.contactNumber.trim() ||
      !offlineForm.checkInDate ||
      Number(offlineForm.requestedBeds) < 1
    ) {
      showMessage("Complete all walk-in booking details.", "error");
      return;
    }

    setOfflineSaving(true);

    try {
      const response = await fetch(`${API}/bookings/offline`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...offlineForm,
          requestedBeds: Number(offlineForm.requestedBeds),
        }),
      });
      const data = await parseResponse(
        response,
        "Unable to create offline booking."
      );

      showMessage(data.message || "Walk-in booking created.");
      setOfflineForm(emptyOffline);
      await Promise.all([fetchMyHostels(), fetchBookingRequests()]);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setOfflineSaving(false);
    }
  };

  const navItems = [
    ["overview", "Overview"],
    ["listings", "My Hostels"],
    ["rooms", "Rooms & Beds"],
    ["bookings", "Bookings"],
    ["bed-sharing", "Bed Sharing Requests"],
    ["offline", "Walk-in Booking"],
    ["add", "Add Hostel"],
  ];

  const handleNavigation = (section) => {
    setActiveSection(section);
    setMessage("");

    if (section === "bed-sharing") {
      fetchBedListingRequests();
    } else if (section === "bookings") {
      fetchBookingRequests();
    }
  };

  return (
    <div className="owner-dashboard">
      <style>{`
        .owner-analytics { color:#173b34; }
        .owner-analytics-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:18px 0 22px; }
        .owner-analytics-card,.owner-chart-card { background:#fff; border:1px solid #e5ece7; border-radius:18px; padding:18px; box-shadow:0 8px 24px rgba(22,61,49,.06); min-width:0; }
        .owner-analytics-card { display:flex; flex-direction:column; gap:7px; }
        .owner-analytics-card>span:nth-child(2) { color:#64756d; font-size:13px; font-weight:700; }
        .owner-analytics-card strong { color:#174d40; font-size:clamp(20px,2vw,27px); overflow-wrap:anywhere; }
        .owner-analytics-card small,.owner-chart-card p,.owner-data-note { color:#77857e; font-size:12px; line-height:1.5; }
        .owner-analytics-icon { font-size:22px; }
        .owner-chart-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin:16px 0; }
        .owner-chart-card h3 { margin:0 0 6px; color:#174d40; }
        .owner-bar-row { display:grid; grid-template-columns:112px minmax(45px,1fr) auto; gap:10px; align-items:center; margin:16px 0; font-size:12px; }
        .owner-bar-track { height:10px; background:#edf2ee; border-radius:20px; overflow:hidden; }
        .owner-bar-track i { display:block; height:100%; border-radius:20px; background:linear-gradient(90deg,#1c705c,#e0ad52); min-width:0; }
        .owner-bar-row b { font-size:12px; color:#174d40; }
        .owner-finance-form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; margin:15px 0; }
        .owner-finance-form input,.owner-finance-form select { width:100%; min-width:0; padding:11px 12px; border:1px solid #dce6df; border-radius:10px; background:#fff; }
        .owner-finance-form button { grid-column:1/-1; }
        .owner-finance-list>div { display:flex; gap:10px; align-items:center; justify-content:space-between; border-top:1px solid #edf1ed; padding:10px 0; font-size:12px; }
        .owner-finance-list>div span { flex:1; }
        .owner-finance-list>div button { border:0; background:#fff1ed; color:#a34532; border-radius:8px; padding:6px 9px; cursor:pointer; }
        @media(max-width:900px){ .owner-analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr));} }
        @media(max-width:620px){ .owner-analytics-grid,.owner-chart-grid,.owner-finance-form{grid-template-columns:1fr;} .owner-bar-row{grid-template-columns:90px minmax(35px,1fr) auto;} }
      `}</style>
      <header className="owner-header">
        <div className="owner-brand">
          <h2>RIHAVO</h2>
          <span>Owner Portal</span>
        </div>
        <div className="owner-header-actions">
          <span className="owner-header-label">Hostel Management</span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="owner-content">
        <div className="owner-welcome">
          <div>
            <span className="owner-eyebrow">OWNER CONTROL PANEL</span>
            <h1>Welcome to Your Dashboard</h1>
            <p>Manage hostels, rooms, beds and student bookings.</p>
          </div>
          <button
            className="owner-add-shortcut"
            onClick={() => setActiveSection("add")}
          >
            + Add New Hostel
          </button>
        </div>

        {message && (
          <div className={`owner-alert ${messageType}`}>{message}</div>
        )}

        <nav className="owner-navigation">
          {navItems.map(([section, label]) => (
            <button
              key={section}
              className={activeSection === section ? "active" : ""}
              onClick={() => handleNavigation(section)}
            >
              {label}
              {section === "bed-sharing" && stats.pendingBedListings > 0 && (
                <span className="owner-nav-count">
                  {stats.pendingBedListings}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* =====================================
            OVERVIEW
        ===================================== */}
        {activeSection === "overview" && (
          <>
            <section className="owner-stats-grid">
              {[
                ["Total Hostels", stats.total, "Your submitted listings"],
                ["Approved Hostels", stats.approved, "Visible to students"],
                ["Pending Listings", stats.pending, "Waiting for approval"],
                ["Pending Bookings", stats.pendingBookings, "Need your attention"],
                [
                  "Bed Sharing Requests",
                  stats.pendingBedListings,
                  "Waiting for your decision",
                ],
              ].map(([label, value, note]) => (
                <div className="owner-stat-card" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </div>
              ))}
            </section>

            <section className="owner-capacity-panel">
              <div>
                <span>Total Beds</span>
                <strong>{stats.totalBeds}</strong>
              </div>
              <div>
                <span>Available Beds</span>
                <strong>{stats.availableBeds}</strong>
              </div>
              <div>
                <span>Rejected Listings</span>
                <strong>{stats.rejected}</strong>
              </div>
            </section>

            <section className="owner-overview-section">
              <div className="owner-section-heading">
                <div>
                  <h2>Recent Hostel Listings</h2>
                  <p>Quick overview of your accommodation listings.</p>
                </div>
                <button onClick={() => setActiveSection("listings")}>
                  View All
                </button>
              </div>

              {listingsLoading ? (
                <p className="owner-empty">Loading hostels...</p>
              ) : myHostels.length === 0 ? (
                <p className="owner-empty">
                  You have not submitted any hostels yet.
                </p>
              ) : (
                <div className="owner-listing-grid">
                  {myHostels.slice(0, 3).map((hostel) => (
                    <article className="owner-listing-card" key={hostel._id}>
                      <h3>{hostel.hostelName}</h3>
                      <p>
                        {hostel.location}, {hostel.city}
                      </p>
                      <strong>
                        PKR {Number(hostel.monthlyRent || 0).toLocaleString()}
                      </strong>
                      <span className={statusClass(hostel.status)}>
                        {hostel.status}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* =====================================
            BUSINESS ANALYTICS & FINANCE
        ===================================== */}
        {activeSection === "analytics" && (
          <section className="owner-section owner-analytics">
            <div className="owner-section-heading">
              <div>
                <h2>Business Analytics & Finance</h2>
                <p>Student movement, occupancy, income, expenses and estimated profit.</p>
              </div>
              <select value={financePeriod} onChange={(e) => setFinancePeriod(e.target.value)}>
                <option value="month">This month</option>
                <option value="all">All recorded time</option>
              </select>
            </div>

            <div className="owner-analytics-grid">
              {[
                ["Currently Staying", analytics.staying, "Approved bookings with valid stay dates", "🏠"],
                ["Today's Check-ins", analytics.todayCheckIns, "Approved bookings scheduled today", "↗"],
                ["Today's Check-outs", analytics.hasCheckoutDates ? analytics.todayCheckOuts : "N/A", analytics.hasCheckoutDates ? "Based on recorded check-out dates" : "Backend booking data has no check-out dates", "↙"],
                ["Occupied Beds", `${analytics.occupiedBeds}/${stats.totalBeds}`, `${analytics.occupancy}% occupancy`, "🛏️"],
                ["Approved Booking Value", money(analytics.income), "Not confirmed as collected payments", "💰"],
                ["Recorded Expenses", money(analytics.expenses), "Expenses entered below", "🧾"],
                ["Monthly Staff Salaries", money(analytics.salaries), "Current staff salary total", "👥"],
                ["Estimated Profit", money(analytics.profit), "Booking value minus recorded costs", "📈"],
              ].map(([label, value, note, icon]) => (
                <article className="owner-analytics-card" key={label}>
                  <span className="owner-analytics-icon">{icon}</span>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </article>
              ))}
            </div>

            <div className="owner-chart-grid">
              <article className="owner-chart-card">
                <h3>Today's Student Movement</h3>
                <p>Male/female counts are shown only when booking records include student gender.</p>
                {[
                  ["Male arriving", analytics.maleArrivals],
                  ["Female arriving", analytics.femaleArrivals],
                  ["Male leaving", analytics.maleLeaving],
                  ["Female leaving", analytics.femaleLeaving],
                ].map(([label, value]) => (
                  <div className="owner-bar-row" key={label}>
                    <span>{label}</span>
                    <div className="owner-bar-track"><i style={{ width: `${Math.min(100, value * 12)}%` }} /></div>
                    <b>{value}</b>
                  </div>
                ))}
                {!analytics.hasCheckoutDates && <small className="owner-data-note">Checkout graph will populate when the backend stores checkOutDate for bookings.</small>}
              </article>

              <article className="owner-chart-card">
                <h3>Income vs Expenses</h3>
                <p>PKR comparison for the selected period.</p>
                {[
                  ["Booking value", analytics.income],
                  ["Expenses", analytics.expenses],
                  ["Staff salaries", analytics.salaries],
                  ["Estimated profit", analytics.profit],
                ].map(([label, value]) => {
                  const max = Math.max(analytics.income, analytics.expenses, analytics.salaries, Math.abs(analytics.profit), 1);
                  return (
                    <div className="owner-bar-row" key={label}>
                      <span>{label}</span>
                      <div className="owner-bar-track"><i style={{ width: `${Math.min(100, Math.abs(value) / max * 100)}%` }} /></div>
                      <b>{money(value)}</b>
                    </div>
                  );
                })}
                <small className="owner-data-note">Booking value is not proof of payment collection. Use actual payment records when a verified owner-payment API is available.</small>
              </article>
            </div>

            <div className="owner-chart-grid">
              <article className="owner-chart-card">
                <h3>Record Hostel Expense</h3>
                <form className="owner-finance-form" onSubmit={addExpense}>
                  <input placeholder="Expense title (e.g. Electricity)" value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} required />
                  <select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
                    <option>Utilities</option><option>Maintenance</option><option>Food</option><option>Other</option>
                  </select>
                  <input type="number" min="1" placeholder="Amount (PKR)" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required />
                  <input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} required />
                  <button className="owner-submit-btn">Save Expense</button>
                </form>
                <div className="owner-finance-list">
                  {financeExpenses.length === 0 ? <p className="owner-empty">No expenses recorded yet.</p> : financeExpenses.slice(0, 8).map((item) => (
                    <div key={item.id}><span>{item.title} · {item.category} · {item.date}</span><b>{money(item.amount)}</b><button type="button" onClick={() => setFinanceExpenses((items) => items.filter((x) => x.id !== item.id))}>Remove</button></div>
                  ))}
                </div>
              </article>

              <article className="owner-chart-card">
                <h3>Staff & Monthly Salaries</h3>
                <form className="owner-finance-form" onSubmit={addStaff}>
                  <input placeholder="Staff name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} required />
                  <input placeholder="Job role (e.g. Warden)" value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} required />
                  <input type="number" min="1" placeholder="Monthly salary (PKR)" value={staffForm.salary} onChange={(e) => setStaffForm({ ...staffForm, salary: e.target.value })} required />
                  <button className="owner-submit-btn">Add Staff Salary</button>
                </form>
                <div className="owner-finance-list">
                  {financeStaff.length === 0 ? <p className="owner-empty">No staff salary records yet.</p> : financeStaff.map((person) => (
                    <div key={person.id}><span>{person.name} · {person.role}</span><b>{money(person.salary)}/month</b><button type="button" onClick={() => setFinanceStaff((items) => items.filter((x) => x.id !== person.id))}>Remove</button></div>
                  ))}
                </div>
              </article>
            </div>
            <p className="owner-data-note">Note: Expense and staff records are currently saved in this browser only (localStorage). They will not sync to another device or account until a backend finance module is developed.</p>
          </section>
        )}

        {/* =====================================
            MY HOSTEL LISTINGS
        ===================================== */}
        {activeSection === "listings" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>My Hostel Listings</h2>
                <p>Manage and monitor your submitted hostels.</p>
              </div>
            </div>

            <div className="owner-filter-bar">
              <input
                type="search"
                placeholder="Search hostel or location..."
                value={hostelSearch}
                onChange={(event) => setHostelSearch(event.target.value)}
              />
              <select
                value={hostelFilter}
                onChange={(event) => setHostelFilter(event.target.value)}
              >
                <option value="all">All Listings</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {listingsLoading ? (
              <p className="owner-empty">Loading your hostels...</p>
            ) : filteredHostels.length === 0 ? (
              <p className="owner-empty">No matching hostel listings found.</p>
            ) : (
              <div className="owner-listing-grid">
                {filteredHostels.map((hostel) => (
                  <article className="owner-listing-card" key={hostel._id}>
                    <div className="owner-listing-top">
                      <h3>{hostel.hostelName}</h3>
                      <span className={statusClass(hostel.status)}>
                        {hostel.status}
                      </span>
                    </div>
                    <p>
                      {hostel.location}, {hostel.city}
                    </p>
                    <div className="owner-listing-info">
                      <span>
                        Monthly Rent: <strong>PKR {Number(hostel.monthlyRent || 0).toLocaleString()}</strong>
                      </span>
                      <span>
                        Total Beds: <strong>{hostel.totalBeds || 0}</strong>
                      </span>
                      <span>
                        Available Beds: <strong>{hostel.availableBeds || 0}</strong>
                      </span>
                      <span>
                        Rooms: <strong>{hostel.rooms?.length || 0}</strong>
                      </span>
                    </div>
                    <div className="owner-card-actions">
                      <button
                        className="secondary-btn"
                        onClick={() => {
                          setRoomHostelId(hostel._id);
                          setActiveSection("rooms");
                        }}
                      >
                        Manage Rooms
                      </button>
                      <button
                        className="delete-hostel-btn"
                        onClick={() => handleDeleteHostel(hostel)}
                        disabled={deletingHostel === hostel._id}
                      >
                        {deletingHostel === hostel._id
                          ? "Deleting..."
                          : "Delete Hostel"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* =====================================
            ROOMS & BEDS
        ===================================== */}
        {activeSection === "rooms" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>Room & Bed Management</h2>
                <p>
                  Create rooms, update room details and manage bed availability.
                </p>
              </div>
            </div>

            <div className="owner-form-card">
              <div className="owner-field">
                <label>Select Hostel</label>
                <select
                  value={roomHostelId}
                  onChange={(event) => {
                    setRoomHostelId(event.target.value);
                    resetRoomForm();
                  }}
                >
                  <option value="">Choose your hostel</option>
                  {myHostels.map((hostel) => (
                    <option key={hostel._id} value={hostel._id}>
                      {hostel.hostelName}
                    </option>
                  ))}
                </select>
              </div>

              {roomHostelId && (
                <form onSubmit={saveRoom} className="owner-room-form">
                  <h3>{editingRoomId ? "Edit Room" : "Add a Room"}</h3>
                  <div className="owner-form-grid">
                    <div className="owner-field">
                      <label>Room Number / Name</label>
                      <input
                        value={roomForm.roomNumber}
                        onChange={(event) =>
                          setRoomForm({
                            ...roomForm,
                            roomNumber: event.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="owner-field">
                      <label>Room Type</label>
                      <select
                        value={roomForm.roomType}
                        onChange={(event) =>
                          setRoomForm({
                            ...roomForm,
                            roomType: event.target.value,
                          })
                        }
                      >
                        <option value="single">Single</option>
                        <option value="double">Double</option>
                        <option value="triple">Triple</option>
                        <option value="shared">Shared</option>
                      </select>
                    </div>

                    <div className="owner-field">
                      <label>Bed Capacity</label>
                      <input
                        type="number"
                        min="1"
                        value={roomForm.capacity}
                        onChange={(event) =>
                          setRoomForm({
                            ...roomForm,
                            capacity: event.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="owner-field">
                      <label>Monthly Rent (PKR)</label>
                      <input
                        type="number"
                        min="1"
                        value={roomForm.monthlyRent}
                        onChange={(event) =>
                          setRoomForm({
                            ...roomForm,
                            monthlyRent: event.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="owner-field full-width">
                      <label>Description</label>
                      <textarea
                        value={roomForm.description}
                        onChange={(event) =>
                          setRoomForm({
                            ...roomForm,
                            description: event.target.value,
                          })
                        }
                        placeholder="Room details..."
                      />
                    </div>

                    <div className="owner-field full-width">
                      <label>Room Images (up to 5)</label>
                      <input
                        id="room-images"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleRoomImages}
                      />
                    </div>
                  </div>

                  <div className="owner-card-actions">
                    <button className="owner-submit-btn" disabled={roomSaving}>
                      {roomSaving
                        ? "Saving..."
                        : editingRoomId
                          ? "Update Room"
                          : "Add Room"}
                    </button>
                    {editingRoomId && (
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={resetRoomForm}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {roomHostelId && selectedHostel && (
              <div className="owner-room-list">
                <h3>{selectedHostel.hostelName} — Rooms</h3>

                {!selectedHostel.rooms?.length ? (
                  <p className="owner-empty">
                    No rooms have been added to this hostel yet.
                  </p>
                ) : (
                  selectedHostel.rooms.map((room) => (
                    <article className="owner-room-card" key={room._id}>
                      <div className="owner-room-heading">
                        <div>
                          <h3>Room {room.roomNumber}</h3>
                          <p>
                            {room.roomType} · Capacity {room.capacity} · PKR{" "}
                            {Number(room.monthlyRent || 0).toLocaleString()} / month
                          </p>
                        </div>
                        <div className="owner-card-actions">
                          <button
                            className="secondary-btn"
                            onClick={() => startEditRoom(room)}
                          >
                            Edit
                          </button>
                          <button
                            className="delete-hostel-btn"
                            onClick={() => deleteRoom(roomHostelId, room)}
                            disabled={roomBusyId === room._id}
                          >
                            {roomBusyId === room._id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>

                      {room.description && <p>{room.description}</p>}

                      <div className="owner-bed-grid">
                        {(room.beds || []).map((bed) => (
                          <div className="owner-bed-card" key={bed._id}>
                            <div>
                              <strong>Bed {bed.bedNumber}</strong>
                              <span className={`bed-status bed-${bed.status}`}>
                                {bed.status}
                              </span>
                            </div>
                            {bed.occupantName && <small>{bed.occupantName}</small>}
                            {["available", "maintenance"].includes(bed.status) && (
                              <button
                                className="secondary-btn"
                                disabled={roomBusyId === bed._id}
                                onClick={() =>
                                  toggleBedMaintenance(roomHostelId, room._id, bed)
                                }
                              >
                                {bed.status === "maintenance"
                                  ? "Mark Available"
                                  : "Mark Maintenance"}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        {/* =====================================
            NORMAL BOOKING REQUESTS
        ===================================== */}
        {activeSection === "bookings" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>Student Booking Requests</h2>
                <p>Review and manage student accommodation requests.</p>
              </div>
            </div>

            <div className="owner-booking-filters">
              {[
                ["all", "All"],
                ["pending", "Pending"],
                ["approved", "Approved"],
                ["rejected", "Rejected"],
                ["cancelled", "Cancelled"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={bookingFilter === value ? "active" : ""}
                  onClick={() => setBookingFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {bookingMessage && (
              <div className="owner-alert error">{bookingMessage}</div>
            )}

            {bookingsLoading ? (
              <p className="owner-empty">Loading bookings...</p>
            ) : filteredBookings.length === 0 ? (
              <p className="owner-empty">
                No bookings found in this category.
              </p>
            ) : (
              <div className="owner-bookings-list">
                {filteredBookings.map((booking) => (
                  <article className="owner-booking-card" key={booking._id}>
                    <div className="owner-booking-heading">
                      <div>
                        <h3>{booking.hostel?.hostelName || "Hostel"}</h3>
                        <small>Booking ID: {booking._id}</small>
                      </div>
                      <span className={statusClass(booking.status)}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="owner-booking-details">
                      <p><strong>Student:</strong> {booking.studentName}</p>
                      <p><strong>Email:</strong> {booking.student?.email || "Not available"}</p>
                      <p><strong>Contact:</strong> {booking.contactNumber}</p>
                      <p><strong>Check-in:</strong> {formatDate(booking.checkInDate)}</p>
                      <p><strong>Requested Beds:</strong> {booking.requestedBeds}</p>
                      <p><strong>Booking Source:</strong> {booking.bookingSource || "online"}</p>
                      <p><strong>Estimated Rent:</strong> PKR {Number(booking.totalAmount || 0).toLocaleString()}</p>
                    </div>

                    {booking.status === "pending" && (
                      <div className="booking-action-buttons">
                        <button
                          className="approve-booking-btn"
                          disabled={processingBooking === booking._id}
                          onClick={() =>
                            handleBookingStatus(booking._id, "approved")
                          }
                        >
                          {processingBooking === booking._id
                            ? "Processing..."
                            : "Approve Booking"}
                        </button>
                        <button
                          className="reject-booking-btn"
                          disabled={processingBooking === booking._id}
                          onClick={() =>
                            handleBookingStatus(booking._id, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* =====================================
            BED SHARING REQUESTS
        ===================================== */}
        {activeSection === "bed-sharing" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>Bed Sharing Requests</h2>
                <p>
                  Review requests submitted by students who want to share or
                  transfer their booked beds.
                </p>
              </div>
              <button
                className="secondary-btn"
                onClick={fetchBedListingRequests}
                disabled={bedListingsLoading}
              >
                {bedListingsLoading ? "Refreshing..." : "Refresh Requests"}
              </button>
            </div>

            {bedListingMessage && (
              <div className="owner-alert error">{bedListingMessage}</div>
            )}

            {bedListingsLoading ? (
              <p className="owner-empty">Loading bed-sharing requests...</p>
            ) : bedListingRequests.length === 0 ? (
              <p className="owner-empty">
                No pending bed-sharing requests found.
              </p>
            ) : (
              <div className="owner-bookings-list">
                {bedListingRequests.map((listing) => (
                  <article className="owner-booking-card" key={listing._id}>
                    <div className="owner-booking-heading">
                      <div>
                        <h3>{listing.title}</h3>
                        <small>Request ID: {listing._id}</small>
                      </div>
                      <span className={statusClass("pending")}>
                        Owner Approval Pending
                      </span>
                    </div>

                    <div className="owner-booking-details">
                      <p>
                        <strong>Hostel:</strong>{" "}
                        {listing.hostel?.hostelName || "Not available"}
                      </p>
                      <p>
                        <strong>Student:</strong>{" "}
                        {listing.student?.fullName ||
                          listing.booking?.studentName ||
                          "Not available"}
                      </p>
                      <p>
                        <strong>Email:</strong>{" "}
                        {listing.student?.email || "Not available"}
                      </p>
                      <p>
                        <strong>Contact:</strong>{" "}
                        {listing.contactNumber || "Not available"}
                      </p>
                      <p>
                        <strong>Room:</strong>{" "}
                        {listing.roomNumber || "Not available"}
                      </p>
                      <p>
                        <strong>Bed:</strong>{" "}
                        {listing.bedNumber || "Not available"}
                      </p>
                      <p>
                        <strong>Monthly Rent:</strong> PKR{" "}
                        {Number(listing.monthlyRent || 0).toLocaleString()}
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
                        <strong>Listing Type:</strong>{" "}
                        {listing.listingType || "bed_transfer"}
                      </p>
                      <p>
                        <strong>Description:</strong>{" "}
                        {listing.description || "No description provided."}
                      </p>
                    </div>

                    <div className="booking-action-buttons">
                      <button
                        className="approve-booking-btn"
                        disabled={processingBedListing === listing._id}
                        onClick={() =>
                          handleBedListingApproval(listing._id, "approved")
                        }
                      >
                        {processingBedListing === listing._id
                          ? "Processing..."
                          : "Approve Request"}
                      </button>
                      <button
                        className="reject-booking-btn"
                        disabled={processingBedListing === listing._id}
                        onClick={() =>
                          handleBedListingApproval(listing._id, "rejected")
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* =====================================
            OFFLINE / WALK-IN BOOKING
        ===================================== */}
        {activeSection === "offline" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>Offline / Walk-in Booking</h2>
                <p>Record a student who books directly at your hostel.</p>
              </div>
            </div>

            <div className="owner-form-card">
              <form onSubmit={submitOfflineBooking}>
                <div className="owner-form-grid">
                  <div className="owner-field full-width">
                    <label>Hostel</label>
                    <select
                      value={offlineForm.hostelId}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          hostelId: event.target.value,
                          roomId: "",
                        })
                      }
                      required
                    >
                      <option value="">Select hostel</option>
                      {myHostels.map((hostel) => (
                        <option key={hostel._id} value={hostel._id}>
                          {hostel.hostelName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="owner-field full-width">
                    <label>Room</label>
                    <select
                      value={offlineForm.roomId}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          roomId: event.target.value,
                        })
                      }
                      required
                      disabled={!offlineHostel}
                    >
                      <option value="">Select room</option>
                      {(offlineHostel?.rooms || []).map((room) => (
                        <option key={room._id} value={room._id}>
                          Room {room.roomNumber} — {room.roomType} (
                          {(room.beds || []).filter(
                            (bed) => bed.status === "available"
                          ).length}{" "}
                          available beds)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="owner-field">
                    <label>Student Name</label>
                    <input
                      value={offlineForm.studentName}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          studentName: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Contact Number</label>
                    <input
                      type="tel"
                      value={offlineForm.contactNumber}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          contactNumber: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Check-in Date</label>
                    <input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={offlineForm.checkInDate}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          checkInDate: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Number of Beds</label>
                    <input
                      type="number"
                      min="1"
                      max={
                        offlineRoom
                          ? (offlineRoom.beds || []).filter(
                              (bed) => bed.status === "available"
                            ).length
                          : undefined
                      }
                      value={offlineForm.requestedBeds}
                      onChange={(event) =>
                        setOfflineForm({
                          ...offlineForm,
                          requestedBeds: event.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <p className="owner-form-note">
                  Only available beds in the selected room can be assigned. The
                  backend confirms availability when you submit.
                </p>
                <button className="owner-submit-btn" disabled={offlineSaving}>
                  {offlineSaving ? "Creating Booking..." : "Create Walk-in Booking"}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* =====================================
            ADD HOSTEL
        ===================================== */}
        {activeSection === "add" && (
          <section className="owner-section">
            <div className="owner-section-heading">
              <div>
                <h2>Add New Hostel</h2>
                <p>Provide accurate details so students can find your hostel.</p>
              </div>
            </div>

            <div className="owner-form-card">
              <form onSubmit={handleSubmitHostel}>
                <div className="owner-form-grid">
                  <div className="owner-field full-width">
                    <label>Hostel Name</label>
                    <input
                      name="hostelName"
                      value={formData.hostelName}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          hostelName: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field full-width">
                    <label>Description</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          description: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Location / Area</label>
                    <input
                      name="location"
                      value={formData.location}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          location: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>City</label>
                    <input
                      name="city"
                      value={formData.city}
                      onChange={(event) =>
                        setFormData({ ...formData, city: event.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Monthly Rent (PKR)</label>
                    <input
                      type="number"
                      min="1"
                      name="monthlyRent"
                      value={formData.monthlyRent}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          monthlyRent: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Security Deposit (PKR)</label>
                    <input
                      type="number"
                      min="0"
                      name="securityDeposit"
                      value={formData.securityDeposit}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          securityDeposit: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="owner-field">
                    <label>Gender</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          gender: event.target.value,
                        })
                      }
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="both">Both</option>
                    </select>
                  </div>

                  <div className="owner-field">
                    <label>Room Type</label>
                    <select
                      name="roomType"
                      value={formData.roomType}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          roomType: event.target.value,
                        })
                      }
                    >
                      <option value="single">Single</option>
                      <option value="double">Double</option>
                      <option value="triple">Triple</option>
                      <option value="shared">Shared</option>
                    </select>
                  </div>

                  <div className="owner-field full-width">
                    <label>Facilities</label>
                    <input
                      name="facilities"
                      value={formData.facilities}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          facilities: event.target.value,
                        })
                      }
                      placeholder="WiFi, Water, Electricity, Laundry"
                    />
                    <small>Separate facilities with commas.</small>
                  </div>

                  <div className="owner-field">
                    <label>Total Beds</label>
                    <input
                      type="number"
                      min="1"
                      name="totalBeds"
                      value={formData.totalBeds}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          totalBeds: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field">
                    <label>Available Beds</label>
                    <input
                      type="number"
                      min="0"
                      name="availableBeds"
                      value={formData.availableBeds}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          availableBeds: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="owner-field full-width">
                    <label>Contact Number</label>
                    <input
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          contactNumber: event.target.value,
                        })
                      }
                      placeholder="03XXXXXXXXX"
                      required
                    />
                  </div>

                  <div className="owner-field full-width">
                    <label>Hostel Images (Maximum 5)</label>
                    <input
                      id="hostel-images"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleHostelImages}
                    />
                    <small>
                      {images.length} image(s) selected. Maximum 5 MB per
                      image.
                    </small>
                  </div>
                </div>

                <button
                  type="submit"
                  className="owner-submit-btn"
                  disabled={loading}
                >
                  {loading ? "Submitting..." : "Submit Hostel for Approval"}
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default HostelOwnerDashboard;
