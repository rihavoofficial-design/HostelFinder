import {
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";

import "./ChatWidget.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://rihavo-api.vercel.app";

function readSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
}

function ChatWidget({
  initialHostelId = "",
  onInitialHostelHandled
}) {
  const [currentUser] = useState(readSavedUser);

  const currentUserId = getId(
    currentUser?._id || currentUser?.id
  );

  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [error, setError] = useState("");

  const selectedIdRef = useRef("");
  const messagesEndRef = useRef(null);
  const handledCallbackRef = useRef(onInitialHostelHandled);

  useEffect(() => {
    handledCallbackRef.current = onInitialHostelHandled;
  }, [onInitialHostelHandled]);

  useEffect(() => {
    selectedIdRef.current = getId(selectedConversation?._id);
  }, [selectedConversation]);

  // =====================================
  // AUTHENTICATED API REQUEST
  // =====================================

  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please login again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(options.body ? {
          "Content-Type": "application/json"
        } : {}),
        ...options.headers,
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || "Something went wrong."
      );
    }

    return data;
  }, []);

  // =====================================
  // LOAD CONVERSATIONS
  // =====================================

  const loadConversations = useCallback(async () => {
    try {
      setLoadingConversations(true);

      const data = await apiRequest("/api/chat/conversations");

      setConversations(data.conversations || []);

    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoadingConversations(false);
    }
  }, [apiRequest]);

  // =====================================
  // LOAD MESSAGES
  // =====================================

  const loadMessages = useCallback(async (conversationId) => {
    const data = await apiRequest(
      `/api/chat/conversations/${conversationId}/messages`
    );

    setMessages(data.messages || []);

    return data.messages || [];
  }, [apiRequest]);

  // =====================================
  // MARK MESSAGES AS READ
  // =====================================

  const markMessagesRead = useCallback(async (conversationId) => {
    await apiRequest(
      `/api/chat/conversations/${conversationId}/read`,
      {
        method: "PATCH"
      }
    );

    setConversations((previous) =>
      previous.map((item) =>
        getId(item._id) === conversationId
          ? { ...item, unreadCount: 0 }
          : item
      )
    );
  }, [apiRequest]);

  // =====================================
  // OPEN CONVERSATION
  // =====================================

  const openConversation = useCallback(async (conversation) => {
    const conversationId = getId(conversation?._id);

    if (!conversationId) return;

    selectedIdRef.current = conversationId;

    setSelectedConversation(conversation);
    setMessages([]);
    setIsOpen(true);
    setError("");

    try {
      setLoadingMessages(true);

      await loadMessages(conversationId);
      await markMessagesRead(conversationId);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMessages(false);
    }
  }, [loadMessages, markMessagesRead]);

  // =====================================
  // VERCEL HTTP POLLING
  // =====================================

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token || !isOpen) return;

    let active = true;
    let refreshing = false;

    const refreshChat = async () => {
      if (refreshing) return;

      refreshing = true;

      try {
        await loadConversations();

        const conversationId = selectedIdRef.current;

        if (conversationId) {
          const data = await apiRequest(
            `/api/chat/conversations/${conversationId}/messages`
          );

          if (!active) return;

          setMessages(data.messages || []);

          await markMessagesRead(conversationId);
        }

        if (active) {
          setConnectionStatus("connected");
          setError("");
        }

      } catch (err) {
        if (active) {
          setConnectionStatus("offline");
          setError(err.message);
        }
      } finally {
        refreshing = false;
      }
    };

    refreshChat();

    const interval = setInterval(refreshChat, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };

  }, [isOpen, apiRequest, loadConversations, markMessagesRead]);

  // =====================================
  // START CHAT FROM HOSTEL DETAILS
  // =====================================

  const startHostelConversation = useCallback(async (hostelId) => {
    setIsOpen(true);
    setError("");

    try {
      const data = await apiRequest(
        "/api/chat/conversations",
        {
          method: "POST",
          body: JSON.stringify({ hostelId })
        }
      );

      await loadConversations();

      await openConversation(data.conversation);

    } catch (err) {
      setError(err.message);
      setIsOpen(true);
    }

  }, [apiRequest, loadConversations, openConversation]);

  useEffect(() => {
    if (!initialHostelId) return;

    let active = true;

    const start = async () => {
      try {
        await startHostelConversation(initialHostelId);
      } finally {
        if (active) {
          handledCallbackRef.current?.();
        }
      }
    };

    start();

    return () => {
      active = false;
    };

  }, [initialHostelId, startHostelConversation]);

  // =====================================
  // OPEN AND CLOSE CHAT
  // =====================================

  const handleOpen = async () => {
    setIsOpen(true);
    setError("");

    try {
      await loadConversations();
    } catch {
      // Error is displayed by loadConversations.
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  // =====================================
  // SEND MESSAGE THROUGH HTTP API
  // =====================================

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const text = messageText.trim();

    if (!text || !selectedConversation || sending) {
      return;
    }

    const conversationId = getId(selectedConversation._id);

    try {
      setSending(true);
      setError("");

      const result = await apiRequest(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text })
        }
      );

      if (result.data) {
        setMessages((previous) => {
          const exists = previous.some(
            (item) => item._id === result.data._id
          );

          return exists
            ? previous
            : [...previous, result.data];
        });
      }

      setMessageText("");

      await loadConversations();

    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  // =====================================
  // SELECT OTHER PARTICIPANT
  // =====================================

  const getOtherParticipant = (conversation) => {
    const participants = conversation?.participants || [];

    return (
      participants.find(
        (participant) =>
          getId(participant) !== currentUserId
      ) || participants[0]
    );
  };

  const otherParticipant = getOtherParticipant(
    selectedConversation
  );

  // =====================================
  // AUTO SCROLL
  // =====================================

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages]);

  // =====================================
  // FORMAT TIME
  // =====================================

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // =====================================
  // RETURN
  // =====================================

  return (
    <div className="rihavo-chat-root">

      {!isOpen && (
        <button
          type="button"
          className="rihavo-chat-launcher"
          onClick={handleOpen}
          aria-label="Open RIHAVO messages"
        >
          <span>✉</span>
          <strong>Messages</strong>
        </button>
      )}

      {isOpen && (
        <section className="rihavo-chat-panel">

          {/* HEADER */}

          <header className="rihavo-chat-header">
            <div>
              <span className="rihavo-chat-brand">RIHAVO</span>
              <h2>Messages</h2>

              <small>
                <span
                  className={`rihavo-connection-dot ${connectionStatus}`}
                />
                {connectionStatus === "connected"
                  ? "Online"
                  : "Connecting..."}
              </small>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close chat"
              className="rihavo-chat-close"
            >
              ×
            </button>
          </header>

          <div className="rihavo-chat-layout">

            {/* CONVERSATION LIST */}

            <aside className="rihavo-chat-sidebar">

              <div className="rihavo-chat-sidebar-title">
                <strong>Your Conversations</strong>

                <button
                  type="button"
                  onClick={loadConversations}
                  disabled={loadingConversations}
                  title="Refresh"
                >
                  ↻
                </button>
              </div>

              {loadingConversations && conversations.length === 0 ? (
                <p className="rihavo-chat-empty">
                  Loading conversations...
                </p>
              ) : conversations.length === 0 ? (
                <div className="rihavo-chat-empty">
                  <span>✉</span>
                  <strong>No conversations yet</strong>
                  <p>
                    Open a hostel's details and select Message Owner
                    to start a conversation.
                  </p>
                </div>
              ) : (
                <div className="rihavo-conversation-list">

                  {conversations.map((conversation) => {
                    const peer = getOtherParticipant(conversation);

                    return (
                      <button
                        type="button"
                        key={conversation._id}
                        className={`rihavo-conversation-item ${
                          getId(selectedConversation?._id) === getId(conversation._id)
                            ? "active"
                            : ""
                        }`}
                        onClick={() => openConversation(conversation)}
                      >
                        <span className="rihavo-chat-avatar">
                          {(peer?.fullName || "U").charAt(0).toUpperCase()}
                        </span>

                        <span className="rihavo-conversation-info">
                          <strong>
                            {peer?.fullName || "RIHAVO User"}
                          </strong>

                          <small>
                            {conversation.lastMessageText || "Start chatting"}
                          </small>

                          <em>
                            {peer?.role?.replaceAll("_", " ")}
                          </em>
                        </span>

                        {conversation.unreadCount > 0 && (
                          <span className="rihavo-unread-count">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}

                </div>
              )}

            </aside>

            {/* CHAT WINDOW */}

            <div className="rihavo-chat-main">

              {selectedConversation ? (
                <>
                  <div className="rihavo-chat-conversation-header">
                    <span className="rihavo-chat-avatar">
                      {(otherParticipant?.fullName || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </span>

                    <div>
                      <strong>
                        {otherParticipant?.fullName || "RIHAVO User"}
                      </strong>

                      <small>
                        {otherParticipant?.role?.replaceAll("_", " ")}
                      </small>
                    </div>
                  </div>

                  <div className="rihavo-chat-messages">

                    {loadingMessages ? (
                      <p className="rihavo-chat-empty">
                        Loading messages...
                      </p>
                    ) : messages.length === 0 ? (
                      <div className="rihavo-chat-empty">
                        <span>💬</span>
                        <strong>Start the conversation</strong>
                        <p>Send your first message.</p>
                      </div>
                    ) : (
                      messages.map((message) => {
                        const isMine =
                          getId(message.sender) === currentUserId;

                        const peerId = getId(otherParticipant);

                        const isSeen =
                          isMine &&
                          (message.readBy || []).some(
                            (id) => getId(id) === peerId
                          );

                        return (
                          <div
                            className={`rihavo-message-row ${
                              isMine ? "mine" : "theirs"
                            }`}
                            key={message._id}
                          >
                            <div className="rihavo-message-bubble">
                              {!isMine && (
                                <strong>
                                  {message.sender?.fullName || "User"}
                                </strong>
                              )}

                              <p>{message.text}</p>

                              <small>
                                {formatTime(message.createdAt)}

                                {isMine && (
                                  <span className="rihavo-message-read">
                                    {isSeen ? " · Seen" : " · Sent"}
                                  </span>
                                )}
                              </small>
                            </div>
                          </div>
                        );
                      })
                    )}

                    <div ref={messagesEndRef} />

                  </div>

                  {error && (
                    <div className="rihavo-chat-error">
                      {error}
                    </div>
                  )}

                  <form
                    className="rihavo-chat-composer"
                    onSubmit={handleSendMessage}
                  >
                    <textarea
                      value={messageText}
                      onChange={(event) =>
                        setMessageText(event.target.value)
                      }
                      placeholder="Write your message..."
                      maxLength={5000}
                      rows={1}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey
                        ) {
                          event.preventDefault();
                          handleSendMessage(event);
                        }
                      }}
                    />

                    <button
                      type="submit"
                      disabled={!messageText.trim() || sending}
                    >
                      {sending ? "..." : "➤"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="rihavo-chat-welcome">
                  <span>✦</span>
                  <h3>Your RIHAVO Inbox</h3>
                  <p>
                    Select a conversation to view messages, or start
                    by contacting a hostel owner.
                  </p>

                  {error && (
                    <div className="rihavo-chat-error">
                      {error}
                    </div>
                  )}
                </div>
              )}

            </div>

          </div>
        </section>
      )}

    </div>
  );
}

export default ChatWidget;