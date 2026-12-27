import { useState, useEffect } from "react";
import "./App.css";

import Home from "./Home";
import Register from "./Register";
import Login from "./Login";

import StudentDashboard from "./StudentDashboard";
import HostelOwnerDashboard from "./HostelOwnerDashboard";
import AdminDashboard from "./AdminDashboard";
import ServiceProviderDashboard from "./ServiceProviderDashboard";

const API_URL = "https://rihavo-api.vercel.app";

// =====================================
// PAYMENT RESULT PAGE
// =====================================

function PaymentResultPage({ onBack }) {
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const params = new URLSearchParams(window.location.search);

  const paymentId = params.get("paymentId");
  const checkoutStatus = params.get("status");

  // FETCH PAYMENT STATUS
  useEffect(() => {
    let active = true;
    let attempts = 0;
    let stopped = false;

    const loadPayment = async () => {
      if (!paymentId) {
        setError("Payment ID was not found.");
        setLoading(false);
        stopped = true;
        return;
      }

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login again to check your payment.");
        setLoading(false);
        stopped = true;
        return;
      }

      try {
        attempts++;
        setError("");

        const response = await fetch(
          `${API_URL}/api/payments/${paymentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to verify payment."
          );
        }

        if (!active) return;

        setPayment(data.payment);

        const status = data.payment.status;

        if (
          ["paid", "failed", "refunded"].includes(status)
        ) {
          stopped = true;
        }

        if (attempts >= 12) {
          stopped = true;
        }

      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPayment();

    const interval = setInterval(() => {
      if (!stopped) {
        loadPayment();
      }
    }, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };

  }, [paymentId]);

  // MANUAL REFRESH
  const refreshPayment = async () => {
    const token = localStorage.getItem("token");

    if (!token || !paymentId) return;

    try {
      setRefreshing(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/payments/${paymentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to refresh payment."
        );
      }

      setPayment(data.payment);

    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  // PAYMENT STATUS INFORMATION
  const getStatusInformation = () => {

    if (payment?.status === "paid") {
      return {
        icon: "✅",
        title: "Payment Successful!",
        description:
          "Your payment has been successfully verified.",
        color: "#15803d",
        background: "#dcfce7"
      };
    }

    if (payment?.status === "failed") {
      return {
        icon: "❌",
        title: "Payment Failed",
        description:
          "Your payment could not be completed.",
        color: "#dc2626",
        background: "#fee2e2"
      };
    }

    if (payment?.status === "refunded") {
      return {
        icon: "↩️",
        title: "Payment Refunded",
        description:
          "Your payment has been marked as refunded.",
        color: "#7c3aed",
        background: "#ede9fe"
      };
    }

    if (checkoutStatus === "cancelled") {
      return {
        icon: "⚠️",
        title: "Checkout Closed",
        description:
          "You left the payment checkout before confirmation. Please check the payment status before trying again.",
        color: "#b45309",
        background: "#fef3c7"
      };
    }

    return {
      icon: "⏳",
      title: "Payment Pending",
      description:
        "We are waiting for Safepay to confirm your payment. This page checks for updates automatically.",
      color: "#b45309",
      background: "#fef3c7"
    };
  };

  const statusInfo = getStatusInformation();

  return (
    <div className="payment-result-page">

      <style>{`

        .payment-result-page {
          min-height: 100vh;
          background:
            radial-gradient(circle at top, rgba(22,125,120,.12), transparent 45%),
            #f7f8f5;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 25px;
          font-family: Arial, sans-serif;
        }

        .payment-result-container {
          width: 100%;
          max-width: 550px;
          background: white;
          border: 1px solid #e4e9e2;
          border-radius: 20px;
          padding: 35px;
          text-align: center;
          box-shadow: 0 15px 45px rgba(18,59,54,.10);
          animation: paymentCardReveal .65s ease both;
        }

        @keyframes paymentCardReveal {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .payment-result-logo {
          font-size: 31px;
          font-weight: 900;
          letter-spacing: 2px;
          color: #123b36;
          margin-bottom: 25px;
        }

        .payment-result-logo span {
          color: #f2b95f;
        }

        .payment-result-icon {
          font-size: 65px;
          margin: 15px 0;
          animation: paymentIconReveal .7s ease both;
        }

        @keyframes paymentIconReveal {
          from {
            opacity: 0;
            transform: scale(.7);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .payment-result-container h1 {
          color: #123b36;
          font-size: 27px;
          margin-bottom: 12px;
        }

        .payment-result-description {
          color: #64786f;
          line-height: 1.6;
          margin-bottom: 25px;
        }

        .payment-status-box {
          padding: 16px;
          border-radius: 10px;
          font-weight: 700;
          margin: 20px 0;
        }

        .payment-details {
          margin-top: 25px;
          padding: 20px;
          background: #f7f8f5;
          border: 1px solid #e4e9e2;
          border-radius: 12px;
          text-align: left;
        }

        .payment-detail-row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 11px 0;
          border-bottom: 1px solid #e2e8e2;
          font-size: 14px;
        }

        .payment-detail-row:last-child {
          border-bottom: none;
        }

        .payment-detail-row strong {
          color: #123b36;
          overflow-wrap: anywhere;
          text-align: right;
        }

        .payment-result-button {
          width: 100%;
          padding: 14px;
          margin-top: 15px;
          background: linear-gradient(135deg, #123b36, #167d78);
          color: white;
          border: none;
          border-radius: 9px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: .25s ease;
        }

        .payment-result-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(18,59,54,.18);
        }

        .payment-result-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .payment-result-secondary {
          background: linear-gradient(135deg, #f2b95f, #dda347);
          color: #26352e;
        }

        .payment-result-secondary:hover {
          background: #ffe0a0;
        }

        .payment-result-error {
          padding: 13px;
          background: #fee2e2;
          color: #991b1b;
          border-radius: 9px;
          margin-top: 15px;
        }

        .payment-result-footer {
          margin-top: 25px;
          font-size: 12px;
          color: #94a3a0;
          line-height: 1.7;
        }

        @media(max-width: 500px) {
          .payment-result-container {
            padding: 22px;
          }

          .payment-result-container h1 {
            font-size: 23px;
          }
        }

      `}</style>

      <div className="payment-result-container">

        <div className="payment-result-logo">
          RIHAVO<span>.</span>
        </div>

        {loading ? (
          <>
            <div className="payment-result-icon">
              ⏳
            </div>

            <h1>Checking Payment...</h1>

            <p className="payment-result-description">
              Please wait while we verify your transaction.
            </p>
          </>
        ) : (
          <>
            <div className="payment-result-icon">
              {statusInfo.icon}
            </div>

            <h1>{statusInfo.title}</h1>

            <p className="payment-result-description">
              {statusInfo.description}
            </p>

            {payment && (
              <div
                className="payment-status-box"
                style={{
                  color: statusInfo.color,
                  background: statusInfo.background
                }}
              >
                Payment Status: {payment.status.toUpperCase()}
              </div>
            )}

            {payment && (
              <div className="payment-details">

                <div className="payment-detail-row">
                  <span>Order ID</span>
                  <strong>{payment.orderId}</strong>
                </div>

                <div className="payment-detail-row">
                  <span>Amount</span>
                  <strong>
                    {payment.currency || "PKR"}{" "}
                    {Number(payment.amount).toLocaleString()}
                  </strong>
                </div>

                <div className="payment-detail-row">
                  <span>Payment Gateway</span>
                  <strong>Safepay</strong>
                </div>

                <div className="payment-detail-row">
                  <span>Transaction Date</span>
                  <strong>
                    {new Date(
                      payment.createdAt
                    ).toLocaleString()}
                  </strong>
                </div>

                {payment.paidAt && (
                  <div className="payment-detail-row">
                    <span>Paid At</span>
                    <strong>
                      {new Date(
                        payment.paidAt
                      ).toLocaleString()}
                    </strong>
                  </div>
                )}

              </div>
            )}

            {error && (
              <div className="payment-result-error">
                {error}
              </div>
            )}

            <button
              className="payment-result-button payment-result-secondary"
              onClick={refreshPayment}
              disabled={refreshing}
            >
              {refreshing
                ? "Checking..."
                : "↻ Refresh Payment Status"}
            </button>
          </>
        )}

        <button
          className="payment-result-button"
          onClick={onBack}
        >
          Back to RIHAVO Dashboard
        </button>

        <div className="payment-result-footer">
          Secure Payment System powered by Safepay
          <br />
          © 2026 RIHAVO. All rights reserved.
        </div>

      </div>
    </div>
  );
}


// =====================================
// RIHAVO ANIMATED LOGO INTRO
// =====================================

function RihavoIntro() {

  const [visible, setVisible] = useState(() => {
    if (window.location.pathname === "/payment-result") {
      return false;
    }

    try {
      return sessionStorage.getItem("rihavoIntroSeen") !== "yes";
    } catch {
      return true;
    }
  });

  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!visible) return;

    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    let hideTimer;

    const exitTimer = setTimeout(() => {

      setLeaving(true);

      try {
        sessionStorage.setItem("rihavoIntroSeen", "yes");
      } catch {}

      hideTimer = setTimeout(() => {
        setVisible(false);
      }, 650);

    }, 3000);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);

      document.body.style.overflow = oldOverflow;
    };

  }, [visible]);

  const skipIntro = () => {

    try {
      sessionStorage.setItem("rihavoIntroSeen", "yes");
    } catch {}

    setLeaving(true);

    setTimeout(() => {
      setVisible(false);
    }, 650);
  };

  if (!visible) return null;

  return (
    <div
      className={`rihavo-intro ${leaving ? "rihavo-intro--exit" : ""}`}
      role="dialog"
      aria-label="RIHAVO brand introduction"
      aria-modal="true"
    >

      <style>{`

        .rihavo-intro {
          position: fixed;
          inset: 0;
          z-index: 999999;

          display: grid;
          place-items: center;

          overflow: hidden;
          min-height: 100vh;

          background:
            radial-gradient(
              circle at 50% 43%,
              rgba(22,125,120,.28),
              transparent 35%
            ),
            linear-gradient(
              135deg,
              #031c19,
              #082f29 55%,
              #031713
            );

          color: white;
          font-family: Arial, sans-serif;

          opacity: 1;

          transition:
            opacity .65s ease,
            transform .65s ease;
        }

        .rihavo-intro--exit {
          opacity: 0;
          transform: scale(1.035);
          pointer-events: none;
        }

        .rihavo-intro__glow {
          position: absolute;
          width: 420px;
          height: 420px;
          border-radius: 50%;

          background: rgba(242,185,95,.10);
          filter: blur(100px);

          animation: rihavoGlow 3s ease-in-out infinite alternate;
        }

        .rihavo-intro__orbit {
          position: absolute;
          width: 260px;
          height: 260px;

          border: 1px solid rgba(242,185,95,.42);
          border-left-color: transparent;
          border-right-color: rgba(242,185,95,.12);

          border-radius: 50%;

          animation: rihavoOrbit 5s linear infinite;
        }

        .rihavo-intro__orbit::after {
          content: "";
          position: absolute;
          top: 20%;
          right: 7%;

          width: 7px;
          height: 7px;

          background: #ffe2a0;
          border-radius: 50%;

          box-shadow: 0 0 15px #f2b95f;
        }

        .rihavo-intro__stage {
          position: relative;
          z-index: 2;

          display: flex;
          flex-direction: column;
          align-items: center;

          text-align: center;
          padding: 25px;
        }

        .rihavo-intro__logo {
          width: min(220px, 55vw);
          overflow: visible;

          animation:
            rihavoLogoEnter 1.1s cubic-bezier(.2,.8,.2,1) both;

          filter: drop-shadow(
            0 0 18px rgba(242,185,95,.2)
          );
        }

        .rihavo-intro__roof {
          fill: none;
          stroke: url(#rihavoGoldGradient);

          stroke-width: 7;
          stroke-linecap: round;
          stroke-linejoin: round;

          stroke-dasharray: 260;
          stroke-dashoffset: 260;

          animation: rihavoDraw 1.1s .25s ease forwards;
        }

        .rihavo-intro__walls {
          fill: none;
          stroke: rgba(242,185,95,.65);

          stroke-width: 3;
          stroke-linecap: round;

          stroke-dasharray: 160;
          stroke-dashoffset: 160;

          animation: rihavoDraw 1s .65s ease forwards;
        }

        .rihavo-intro__pin {
          fill: url(#rihavoGoldGradient);
          opacity: 0;

          transform-origin: center;

          animation:
            rihavoPinDrop .8s 1s cubic-bezier(.2,.8,.2,1) forwards;
        }

        .rihavo-intro__word {
          margin-top: 12px;

          color: #f6d38d;

          font-size: clamp(38px, 8vw, 62px);
          font-weight: 800;

          letter-spacing: .19em;
          padding-left: .19em;

          text-shadow:
            0 0 25px rgba(242,185,95,.23);

          opacity: 0;

          animation:
            rihavoTextReveal .8s 1.35s ease forwards;
        }

        .rihavo-intro__word span {
          color: #fff0c9;
        }

        .rihavo-intro__tagline {
          margin: 13px 0 0;

          color: rgba(255,255,255,.83);

          font-size: 13px;
          letter-spacing: 2.5px;

          opacity: 0;

          animation:
            rihavoTextReveal .8s 1.65s ease forwards;
        }

        .rihavo-intro__divider {
          width: 115px;
          height: 1px;

          margin-top: 23px;

          background: linear-gradient(
            90deg,
            transparent,
            #f2b95f,
            transparent
          );

          transform: scaleX(0);

          animation:
            rihavoDivider .7s 1.7s ease forwards;
        }

        .rihavo-intro__loading {
          margin-top: 21px;

          color: #e8ca8d;

          font-size: 10px;
          letter-spacing: 3px;

          opacity: 0;

          animation:
            rihavoTextReveal .5s 2s ease forwards;
        }

        .rihavo-intro__progress {
          width: 145px;
          height: 3px;

          margin-top: 12px;
          overflow: hidden;

          border-radius: 10px;
          background: rgba(255,255,255,.16);
        }

        .rihavo-intro__progress span {
          display: block;
          width: 100%;
          height: 100%;

          background: linear-gradient(
            90deg,
            #d59a38,
            #fff0b7
          );

          transform: scaleX(0);
          transform-origin: left;

          animation: rihavoProgress 3s linear forwards;
        }

        .rihavo-intro__skip {
          position: absolute;
          top: 24px;
          right: 25px;
          z-index: 5;

          padding: 10px 17px;

          border: 1px solid rgba(242,185,95,.4);
          border-radius: 30px;

          background: rgba(255,255,255,.05);
          color: #f6d38d;

          font-size: 12px;
          cursor: pointer;

          transition:
            background .2s ease,
            color .2s ease;
        }

        .rihavo-intro__skip:hover {
          background: #f2b95f;
          color: #092a24;
        }

        .rihavo-intro__bottom-glow {
          position: absolute;
          bottom: 0;

          width: 100%;
          height: 100px;

          background: linear-gradient(
            transparent,
            rgba(13,91,77,.15)
          );
        }

        @keyframes rihavoLogoEnter {
          from {
            opacity: 0;
            transform: translateY(25px) scale(.75);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes rihavoDraw {
          to {
            stroke-dashoffset: 0;
          }
        }

        @keyframes rihavoPinDrop {
          from {
            opacity: 0;
            transform: translateY(-12px) scale(.7);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes rihavoTextReveal {
          from {
            opacity: 0;
            transform: translateY(15px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes rihavoOrbit {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes rihavoGlow {
          from {
            opacity: .45;
            transform: scale(.85);
          }

          to {
            opacity: 1;
            transform: scale(1.1);
          }
        }

        @keyframes rihavoDivider {
          to {
            transform: scaleX(1);
          }
        }

        @keyframes rihavoProgress {
          to {
            transform: scaleX(1);
          }
        }

        @media(max-width: 500px) {

          .rihavo-intro__orbit {
            width: 210px;
            height: 210px;
          }

          .rihavo-intro__tagline {
            font-size: 10px;
            letter-spacing: 1.5px;
          }

          .rihavo-intro__skip {
            top: 15px;
            right: 15px;
          }
        }

        @media(prefers-reduced-motion: reduce) {

          .rihavo-intro *,
          .rihavo-intro *::before,
          .rihavo-intro *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }

      `}</style>

      <button
        type="button"
        className="rihavo-intro__skip"
        onClick={skipIntro}
      >
        Skip Intro →
      </button>

      <div className="rihavo-intro__glow" />
      <div className="rihavo-intro__orbit" />
      <div className="rihavo-intro__bottom-glow" />

      <div className="rihavo-intro__stage">

        <svg
          className="rihavo-intro__logo"
          viewBox="0 0 240 190"
          role="img"
          aria-label="RIHAVO house and location pin logo"
        >
          <defs>
            <linearGradient
              id="rihavoGoldGradient"
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop offset="0%" stopColor="#fff0b7" />
              <stop offset="45%" stopColor="#f2b95f" />
              <stop offset="100%" stopColor="#bb7827" />
            </linearGradient>
          </defs>

          <path
            className="rihavo-intro__roof"
            d="M48 83 L120 25 L192 83"
          />

          <path
            className="rihavo-intro__walls"
            d="M68 78 V145 H172 V78"
          />

          <rect
            x="91"
            y="83"
            width="11"
            height="11"
            rx="1"
            fill="#f2b95f"
          />

          <rect
            x="108"
            y="83"
            width="11"
            height="11"
            rx="1"
            fill="#f2b95f"
          />

          <rect
            x="91"
            y="100"
            width="11"
            height="11"
            rx="1"
            fill="#f2b95f"
          />

          <rect
            x="108"
            y="100"
            width="11"
            height="11"
            rx="1"
            fill="#f2b95f"
          />

          <path
            className="rihavo-intro__pin"
            d="M120 94 C101 94 90 108 90 125 C90 148 120 174 120 174 C120 174 150 148 150 125 C150 108 139 94 120 94 Z"
          />

          <circle
            cx="120"
            cy="124"
            r="10"
            fill="#16443a"
          />
        </svg>

        <div className="rihavo-intro__word">
          RIHAVO<span>.</span>
        </div>

        <p className="rihavo-intro__tagline">
          Find Your Place. Live Your Way.
        </p>

        <div className="rihavo-intro__divider" />

        <div className="rihavo-intro__loading">
          WELCOME TO RIHAVO
        </div>

        <div className="rihavo-intro__progress">
          <span />
        </div>

      </div>
    </div>
  );
}


// =====================================
// MAIN APP CONTENT
// =====================================

function AppContent() {

  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [showRegister, setShowRegister] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const [initialSearch, setInitialSearch] = useState("");

  // PAYMENT RESULT ROUTE
  const [isPaymentResultPage, setIsPaymentResultPage] = useState(
    () => window.location.pathname === "/payment-result"
  );

  // VERIFY LOGIN SESSION
  useEffect(() => {

    const verifySession = async () => {

      const token = localStorage.getItem("token");

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {

        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok || !data.user) {
          throw new Error(
            data.message || "Invalid session"
          );
        }

        setCurrentUser(data.user);

        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

      } catch (error) {

        console.error(
          "Session verification failed:",
          error
        );

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setCurrentUser(null);

      } finally {
        setAuthChecking(false);
      }
    };

    verifySession();

  }, []);

  // LOGIN SUCCESS
  const handleLoginSuccess = (user) => {

    setCurrentUser(user);

    localStorage.setItem(
      "user",
      JSON.stringify(user)
    );

    setShowLogin(false);
    setShowRegister(false);
  };

  // LOGOUT
  const handleLogout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setCurrentUser(null);

    setShowLogin(false);
    setShowRegister(false);

    setInitialSearch("");
  };

  // RETURN FROM PAYMENT RESULT PAGE
  const handleBackFromPayment = () => {

    window.history.replaceState(
      {},
      "",
      "/"
    );

    setIsPaymentResultPage(false);
  };

  // AUTHENTICATION LOADING
  if (authChecking) {
    return (
      <div
        className="auth-loading"
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#f7f8f5",
          color: "#123b36",
          gap: "12px"
        }}
      >
        <h2
          style={{
            fontSize: "32px",
            letterSpacing: "3px",
            fontWeight: 900
          }}
        >
          RIHAVO<span style={{ color: "#f2b95f" }}>.</span>
        </h2>

        <p>Checking your login session...</p>
      </div>
    );
  }

  // PAYMENT RESULT PAGE
  if (isPaymentResultPage) {
    return (
      <PaymentResultPage
        onBack={handleBackFromPayment}
      />
    );
  }

  // ADMIN DASHBOARD
  if (currentUser?.role === "admin") {
    return (
      <AdminDashboard
        onLogout={handleLogout}
      />
    );
  }

  // HOSTEL OWNER DASHBOARD
  if (currentUser?.role === "owner") {
    return (
      <HostelOwnerDashboard
        onLogout={handleLogout}
      />
    );
  }

  // STUDENT DASHBOARD
  if (currentUser?.role === "student") {
    return (
      <StudentDashboard
        onLogout={handleLogout}
        initialSearch={initialSearch}
      />
    );
  }

  // SERVICE PROVIDER DASHBOARD
  if (currentUser?.role === "service_provider") {
    return (
      <ServiceProviderDashboard
        user={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  // REGISTRATION PAGE
  if (showRegister) {
    return (
      <>
        <button
          onClick={() => setShowRegister(false)}
        >
          Back to Home
        </button>

        <Register />
      </>
    );
  }

  // LOGIN PAGE
  if (showLogin) {
    return (
      <>
        <button
          onClick={() => setShowLogin(false)}
        >
          Back to Home
        </button>

        <Login
          onLoginSuccess={handleLoginSuccess}
        />
      </>
    );
  }

  // HOME PAGE
  return (
    <Home
      onLogin={() => setShowLogin(true)}

      onRegister={() => setShowRegister(true)}

      onExplore={(location) => {
        setInitialSearch(location);
        setShowLogin(true);
      }}
    />
  );
}


// =====================================
// MAIN APP WRAPPER
// =====================================

function App() {
  return (
    <>
      <AppContent />
      <RihavoIntro />
    </>
  );
}

export default App;