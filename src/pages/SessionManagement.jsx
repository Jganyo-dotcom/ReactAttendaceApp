import React, { useState, useEffect } from "react";
import Footer from "../components/footer";
import "../styles/SessionManagement.css"; // Import the separated stylesheet here
import { baseApi } from "../utils/shared";

// Helper to safely format API endpoints without double-slash issues
const getApiUrl = (endpoint) => {
  const cleanBase = API_BASE_URL.replace(/\/$/, "");
  const cleanEndpoint = endpoint.replace(/^\//, "");
  return `${cleanBase}/${cleanEndpoint}`;
};

export default function SessionManagementPage() {
  // --- STATE ---
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [sessionName, setSessionName] = useState("");
  const [accessCodeText, setAccessCodeText] = useState(
    "No code generated yet.",
  );

  // Loader State
  const [isLoading, setIsLoading] = useState(false);
  const [loaderText, setLoaderText] = useState("");

  // Get token on init
  const token = localStorage.getItem("token");

  // --- LIFECYCLE ---
  useEffect(() => {
    syncCurrentSessionState();
    displayAccessCode();
  }, []);

  // --- LOADER HELPER ---
  const triggerLoader = (show, message = "") => {
    setLoaderText(message);
    setIsLoading(show);
  };

  /**
   * 1. GET: Check if a session is currently live right now
   */
  const syncCurrentSessionState = async () => {
    triggerLoader(true, "Initializing local access points...");
    try {
      const response = await fetch(`${baseApi}api/admin/check-session-status`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();

      if (!response.ok)
        throw new Error(data.message || "Failed to sync status");
      if (data.isOpened) {
        const title = data.title;
        const author = data.author;
        const combined = `${title} by {author}`;
        alert(`🎉 Success: Session ${title} by ${author}.`);
        setIsSessionActive(true);
        setSessionId(data.id);
        setSessionName(combined || "");
      } else {
        setIsSessionActive(false);
        setSessionId(null);
        setSessionName("");
      }
    } catch (err) {
      console.error(err);
      alert(`❌ Network error: ${err.message}`);
    } finally {
      triggerLoader(false);
    }
  };

  /**
   * 2. Toggle Handler (Open vs Close)
   */
  const handleSessionToggle = async () => {
    if (!isSessionActive) {
      await createSession();
    } else {
      await closeSession();
    }
  };

  /**
   * 3. POST: Open/Create a new Session
   */
  const createSession = async () => {
    if (!sessionName.trim()) {
      alert("Please enter a session title or identifier before opening.");
      return;
    }
    const confirmed = window.confirm("Do you really want to open a session?");
    if (!confirmed) return;

    triggerLoader(true, "Opening Session...");
    try {
      const res = await fetch(`${baseApi}api/create-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: sessionName }),
      });

      const contentType = res.headers.get("Content-Type");

      // Handle raw Excel document download
      if (
        contentType &&
        contentType.includes(
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
      ) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;

        let filename = "attendance.xlsx";
        const disposition = res.headers.get("Content-Disposition");
        if (disposition && disposition.includes("filename=")) {
          filename = disposition.split("filename=")[1].replace(/['"]/g, "");
        }
        a.download = filename;

        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || data.error || "Failed to create session");
        return;
      }

      if (data.message) {
        alert(data.message);
      }
    } catch (err) {
      console.error("Network error creating session:", err);
      alert("Network error!");
    } finally {
      triggerLoader(false);
      await syncCurrentSessionState();
    }
  };

  /**
   * 4. GET: Close active session
   */
  const closeSession = async () => {
    const confirmed = window.confirm("Session will close when you click OK?");
    if (!confirmed) {
      alert("Session close cancelled");
      return;
    }

    triggerLoader(
      true,
      "Compiling attendance reports and finalizing records...",
    );
    try {
      const res = await fetch(`${baseApi}api/close-session/${sessionId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to close session");
        return;
      }

      if (data.message) {
        alert(data.message);
      }
    } catch (err) {
      console.error("Network error closing session:", err);
      alert("Network error!");
    } finally {
      triggerLoader(false);
      await syncCurrentSessionState();
    }
  };

  /**
   * 5. GET: Generate and displays a brand new access code
   */
  const generateAccessCode = async () => {
    triggerLoader(true, "Generating new code...");
    try {
      const response = await fetch(`${baseApi}api/admin/generate-code`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to generate code");

      const data = await response.json();
      setAccessCodeText(
        `New Code: ${data.code} (expires ${new Date(data.expiresAt).toLocaleString()})`,
      );
    } catch (err) {
      console.error("Error generating code:", err);
      setAccessCodeText("Error generating code.");
    } finally {
      triggerLoader(false);
    }
  };

  /**
   * 6. GET: Find any existing valid access code
   */
  const displayAccessCode = async () => {
    // triggerLoader(true, "Finding existing code...");
    try {
      const response = await fetch(`${baseApi}api/admin/get-existing-code`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setAccessCodeText(
          `❌ ${data.message || data.error || "Failed to get code"}`,
        );
        return;
      }

      setAccessCodeText(
        `Code: ${data.code} (expires ${new Date(data.expiresAt).toLocaleString()})`,
      );
    } catch (err) {
      console.error("Error finding code:", err);
      setAccessCodeText("Error finding code.");
    } finally {
      triggerLoader(false);
    }
  };

  return (
    <div className="session-management-wrapper">
      <main className="session-main">
        <div className="grid-layout">
          <div className="glass-card" id="sessionCard">
            <div className="card-header">
              <h2>Manage Attendance Session</h2>
              <span
                className={`status-badge ${isSessionActive ? "is-active" : "is-inactive"}`}
              >
                {isSessionActive ? "● Live Session Active" : "○ Standby Mode"}
              </span>
            </div>

            <div className="card-body">
              <div className="input-group">
                <label htmlFor="sessionName">Session Title / Identifier</label>
                <input
                  type="text"
                  id="sessionName"
                  placeholder="e.g., Morning Lecture, Staff Shift..."
                  autoComplete="off"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  disabled={isSessionActive}
                />
              </div>

              <button
                id="sessionActionBtn"
                className={`action-btn ${isSessionActive ? "state-close" : "state-create"}`}
                onClick={handleSessionToggle}
              >
                {isSessionActive ? "Close Active Session" : "Open Live Session"}
              </button>

              <div className="form-divider"></div>

              <div className="security-action-zone">
                <button
                  id="generateCodeBtn"
                  className="action-btn-secondary"
                  onClick={generateAccessCode}
                >
                  Generate Access Code
                </button>
                <div className="display-box">
                  <p className="code-display">{accessCodeText}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Global CSS iOS Overlay loader */}
      {isLoading && (
        <div className="loader-overlay-fixed active">
          <div className="loader-container">
            <div className="spinner-neon"></div>
            <p id="loaderText">{loaderText}</p>
          </div>
        </div>
      )}

      {/* Footer component */}
      <Footer />
    </div>
  );
}
