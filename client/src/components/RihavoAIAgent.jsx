import { useState, useRef, useEffect } from "react";

const API_URL = "https://rihavo-api.vercel.app";

const agentStyles = `
.rihavo-ai-widget {
  position: fixed;
  bottom: 24px;
  left: 24px;
  right: auto;
  z-index: 10000;
  font-family: inherit;
}

.rihavo-ai-toggle {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0d233a 0%, #0f766e 100%);
  color: #ffffff;
  border: 2px solid #5eead4;
  box-shadow: 0 10px 25px rgba(15, 118, 110, 0.35);
  cursor: pointer;
  display: grid;
  place-items: center;
  font-size: 26px;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.rihavo-ai-toggle:hover {
  transform: scale(1.08);
  box-shadow: 0 14px 30px rgba(15, 118, 110, 0.45);
}

.rihavo-ai-window {
  position: absolute;
  bottom: 76px;
  left: 0;
  right: auto;
  width: 360px;
  max-width: calc(100vw - 32px);
  height: 490px;
  background: #ffffff;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: slideUpFade 0.25s ease;
}

@keyframes slideUpFade {
  from { opacity: 0; transform: translateY(15px); }
  to { opacity: 1; transform: translateY(0); }
}

.rihavo-ai-header {
  background: linear-gradient(135deg, #0d233a 0%, #0f766e 100%);
  color: white;
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rihavo-ai-header-info h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rihavo-ai-header-info small {
  color: #99f6e4;
  font-size: 11px;
}

.rihavo-ai-close {
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: white;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  cursor: pointer;
}

.rihavo-ai-messages {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-msg {
  max-width: 82%;
  padding: 11px 14px;
  border-radius: 14px;
  font-size: 13.5px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.ai-msg.bot {
  align-self: flex-start;
  background: #ffffff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-bottom-left-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
}

.ai-msg.user {
  align-self: flex-end;
  background: #0f766e;
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.rihavo-ai-input-area {
  padding: 12px;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  display: flex;
  gap: 8px;
}

.rihavo-ai-input-area input {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 13.5px;
  outline: none;
}

.rihavo-ai-input-area input:focus {
  border-color: #0f766e;
}

.rihavo-ai-input-area button {
  padding: 0 16px;
  background: #0f766e;
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
}

.rihavo-ai-input-area button:hover:not(:disabled) {
  background: #115e59;
}

.rihavo-ai-input-area button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Mobile Responsive Design */
@media (max-width: 650px) {
  .rihavo-ai-widget {
    left: 12px;
    right: auto;
    bottom: 12px;
  }

  .rihavo-ai-toggle {
    width: 56px;
    height: 56px;
  }

  .rihavo-ai-window {
    width: calc(100vw - 24px);
    max-width: 360px;
    height: min(490px, calc(100dvh - 100px));
    bottom: 68px;
    left: 0;
    right: auto;
  }
}
`;

export default function RihavoAIAgent() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Assalam-o-Alaikum! Main RIHAVO AI Assistant hoon. Main aapke liye behtareen hostel dhoondne ya booking mein kya madad kar sakta hoon?"
    }
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();

    if (!input.trim() || isTyping) return;

    const userText = input.trim();

    setInput("");

    setMessages((prev) => [
      ...prev,
      { sender: "user", text: userText }
    ]);

    setIsTyping(true);

    try {
      const history = messages.slice(1).map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      }));

      const res = await fetch(`${API_URL}/api/ai-agent/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: userText,
          history
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error");
      }

      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: data.reply }
      ]);

    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Maaf kijiyega, abhi server se rabta nahi ho pa raha. Dobara koshish karein."
        }
      ]);

    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="rihavo-ai-widget">
      <style>{agentStyles}</style>

      {isOpen && (
        <div className="rihavo-ai-window">

          <div className="rihavo-ai-header">
            <div className="rihavo-ai-header-info">
              <h4>✨ RIHAVO AI Guide</h4>
              <small>Online • Hostel & Booking Helper</small>
            </div>

            <button
              type="button"
              className="rihavo-ai-close"
              onClick={() => setIsOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="rihavo-ai-messages">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`ai-msg ${msg.sender}`}
              >
                {msg.text}
              </div>
            ))}

            {isTyping && (
              <div className="ai-msg bot">
                Soch raha hoon... ⏳
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            className="rihavo-ai-input-area"
            onSubmit={handleSend}
          >
            <input
              type="text"
              placeholder="Hostel ya rent ke baray mein puchein..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />

            <button type="submit" disabled={isTyping}>
              Send
            </button>
          </form>

        </div>
      )}

      <button
        type="button"
        className="rihavo-ai-toggle"
        onClick={() => setIsOpen(!isOpen)}
        title="Ask RIHAVO AI Assistant"
        aria-label="Open RIHAVO AI Assistant"
      >
        {isOpen ? "✕" : "🤖"}
      </button>
    </div>
  );
}
