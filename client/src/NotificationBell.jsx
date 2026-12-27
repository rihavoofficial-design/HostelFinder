import { useState, useEffect, useCallback } from "react";

const API_URL = "https://rihavo-api.vercel.app/api/notifications";

const styles = `
.notification-wrapper {
  position: relative;
  display: inline-block;
  z-index: 1000;
}

.notification-bell {
  position: relative;
  border: 1px solid #e2e8f0;
  background: white;
  color: #17345b;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  font-size: 22px;
  cursor: pointer;
}

.notification-badge {
  position: absolute;
  top: -7px;
  right: -7px;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  border-radius: 20px;
  background: #dc2626;
  color: white;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.notification-dropdown {
  position: absolute;
  top: 55px;
  right: 0;
  width: 350px;
  max-width: calc(100vw - 30px);
  max-height: 440px;
  overflow-y: auto;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,.15);
}

.notification-dropdown-header {
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e2e8f0;
  position: sticky;
  top: 0;
  background: white;
}

.notification-dropdown-header h3 {
  margin: 0;
  font-size: 16px;
  color: #17345b;
}

.notification-read-all {
  border: none;
  background: none;
  color: #2563eb;
  font-size: 12px;
  cursor: pointer;
}

.notification-item {
  padding: 14px 16px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  text-align: left;
}

.notification-item:hover {
  background: #f8fafc;
}

.notification-item.unread {
  background: #eff6ff;
}

.notification-item h4 {
  margin: 0 0 6px;
  color: #17345b;
  font-size: 14px;
}

.notification-item p {
  margin: 0 0 7px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.notification-item small {
  color: #94a3b8;
  font-size: 11px;
}

.notification-empty {
  padding: 30px 15px;
  text-align: center;
  color: #64748b;
  font-size: 13px;
}

.notification-error {
  padding: 12px;
  color: #b91c1c;
  font-size: 13px;
}

.notification-footer {
  padding: 12px;
  text-align: center;
  border-top: 1px solid #e2e8f0;
}

.notification-footer button {
  background: #f1f5f9;
  border: none;
  padding: 8px 15px;
  border-radius: 7px;
  color: #17345b;
  cursor: pointer;
}

@media(max-width: 450px) {
  .notification-dropdown {
    right: -50px;
  }
}
`;

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // LOAD NOTIFICATIONS
  const loadNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) return;

    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD ON MOUNT AND REFRESH EVERY 30 SECONDS
  useEffect(() => {
    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadNotifications]);

  // MARK ONE AS READ
  const markAsRead = async (notification) => {
    if (notification.isRead) return;

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(
        `${API_URL}/${notification._id}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notification.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));

    } catch (err) {
      setError(err.message);
    }
  };

  // MARK ALL AS READ
  const markAllAsRead = async () => {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/read-all`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notifications.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true
        }))
      );

      setUnreadCount(0);

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <style>{styles}</style>

      <div className="notification-wrapper">

        <button
          type="button"
          className="notification-bell"
          onClick={() => {
            setOpen((previous) => !previous);

            if (!open) {
              loadNotifications();
            }
          }}
          aria-label="Notifications"
          aria-expanded={open}
        >
          🔔

          {unreadCount > 0 && (
            <span className="notification-badge">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="notification-dropdown">

            <div className="notification-dropdown-header">
              <h3>Notifications</h3>

              {unreadCount > 0 && (
                <button
                  className="notification-read-all"
                  onClick={markAllAsRead}
                >
                  Mark all as read
                </button>
              )}
            </div>

            {error && (
              <div className="notification-error">
                {error}
              </div>
            )}

            {loading && notifications.length === 0 ? (
              <div className="notification-empty">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <h3>🔔</h3>
                <p>No notifications yet.</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${
                    notification.isRead ? "" : "unread"
                  }`}
                  onClick={() => markAsRead(notification)}
                >

                  <h4>
                    {!notification.isRead && "🔵 "}
                    {notification.title}
                  </h4>

                  <p>{notification.message}</p>

                  <small>
                    {new Date(
                      notification.createdAt
                    ).toLocaleString()}
                  </small>

                </div>
              ))
            )}

            <div className="notification-footer">
              <button onClick={loadNotifications}>
                ↻ Refresh Notifications
              </button>
            </div>

          </div>
        )}

      </div>
    </>
  );
}

export default NotificationBell;