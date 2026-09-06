import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/t4.css";
import { baseApi } from "../utils/shared";
import toast from "react-hot-toast";

export default function MarkAttendance() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));
  const [sessionId] = useState(() => localStorage.getItem("sessionId"));

  // Safe authentication fallback
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  // Component state
  const [attendanceList, setAttendanceList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [systemMessage, setSystemMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Dynamic success flash overlays
  const [overlayFeedback, setOverlayFeedback] = useState({
    visible: false,
    success: true,
    text: "",
  });

  // References for multi-click engine and search debounce
  const clickTracker = useRef({});
  const searchDebounceTimer = useRef(null);

  // Helper function for full-screen feedback notifications
  const triggerStatusFeedback = (success, text) => {
    setOverlayFeedback({ visible: true, success, text });
    setTimeout(() => {
      setOverlayFeedback({ visible: false, success: true, text: "" });
    }, 2000);
  };

  // --- 1. DATA FETCHING ---
  const loadAttendance = useCallback(
    async (page = 1, search = "") => {
      setIsLoading(true);
      setSystemMessage("");
      try {
        const limit = 20;
        const res = await fetch(
          `${baseApi}api/get-all?page=${page}&limit=${limit}&search=${encodeURIComponent(
            search,
          )}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          },
        );
        const data = await res.json();

        if (data.message) {
          setSystemMessage(data.message);
        }

        setAttendanceList(data.staff || data || []);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page || 1);
      } catch (err) {
        console.error("Error loading attendance stream:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  // Authentication check on mount
  useEffect(() => {
    if (!token || !user) {
      alert("Not authorized!");
      navigate("/login");
      return;
    }
    loadAttendance(1, "");
  }, [token, user, navigate, loadAttendance]);

  // Debounced search handler
  const handleSearchInput = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    if (searchDebounceTimer.current) {
      clearTimeout(searchDebounceTimer.current);
    }

    searchDebounceTimer.current = setTimeout(() => {
      setCurrentPage(1);
      loadAttendance(1, value.trim());
    }, 300);
  };

  // --- 2. BACKEND API HANDLERS ---

  // ACTION 1: Single Click -> Mark Present
  const executeMarkPresent = async (personId, personName) => {
    if (
      !window.confirm(`Are you sure you want to mark ${personName} as PRESENT?`)
    ) {
      return;
    }

    try {
      const res = await fetch(
        `${baseApi}api/mark-present/${personId}/${sessionId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();

      if (res.ok && data.presentPerson && data.presentPerson.status === "P") {
        triggerStatusFeedback(true, data.message || "Marked present cleanly");
        loadAttendance(currentPage, searchQuery);
      } else {
        triggerStatusFeedback(
          false,
          data.message || "Failed to mark as present.",
        );
        toast.error(data.message);
      }
    } catch (e) {
      triggerStatusFeedback(false, "Network error updating attendance.");
    }
  };

  // ACTION 2: Double Click -> Mark Stayed
  const executeMarkStayed = async (personId, personName, currentStatus) => {
    if (currentStatus !== "P") {
      alert(
        `Cannot mark ${personName} as stayed because they are not marked Present.`,
      );
      return;
    }

    if (
      !window.confirm(`Are you sure you want to mark ${personName} as STAYING?`)
    ) {
      return;
    }

    try {
      const res = await fetch(`${baseApi}api/mark-stayed/${personId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();

      if (res.ok) {
        triggerStatusFeedback(true, "Marked as staying successfully!");
        loadAttendance(currentPage, searchQuery);
      } else {
        alert(data.message || "Server rejected staying update.");
      }
    } catch (e) {
      alert("Network error updating staying status.");
    }
  };

  const reverseexecuteMarkStayed = async (
    personId,
    personName,
    currentStatus,
    isStaying,
  ) => {
    if (currentStatus !== "P" || !isStaying) {
      alert(
        `Cannot mark ${personName} as not staying because they are not currently registered as staying.`,
      );
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to mark ${personName} as not staying?`,
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`${baseApi}api/mark-stayed/${personId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();

      if (res.ok) {
        triggerStatusFeedback(true, "Removed staying status successfully!");
        loadAttendance(currentPage, searchQuery);
      } else {
        alert(data.message || "Server rejected staying update.");
      }
    } catch (e) {
      alert("Network error updating staying status.");
    }
  };

  // ACTION 3: Triple Click -> Mark Absent
  const executeMarkAbsent = async (personId, personName) => {
    if (
      !window.confirm(
        `Are you sure you want to reset ${personName} back to ABSENT?`,
      )
    ) {
      return;
    }

    try {
      // Clear stayed status first
      await fetch(`${baseApi}api/mark-stayed/${personId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      // Mark as absent
      const res = await fetch(
        `${baseApi}api/mark-absent/${personId}/${sessionId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();

      if (res.ok) {
        triggerStatusFeedback(
          true,
          data.message || "Successfully marked absent.",
        );
        loadAttendance(currentPage, searchQuery);
      } else {
        alert(data.message || "Server declined absent action.");
      }
    } catch (e) {
      alert("Network error processing absent request.");
    }
  };

  // --- 3. CLICK VELOCITY COUNTER ENGINE ---
  const handleAttendanceClickEngine = (person) => {
    const id = person._id;
    const now = Date.now();

    if (!clickTracker.current[id]) {
      clickTracker.current[id] = { count: 0, lastClick: 0, timer: null };
    }

    const item = clickTracker.current[id];

    // Reset tap count if interval exceeds 400ms
    if (now - item.lastClick > 400) {
      item.count = 0;
    }

    item.count += 1;
    item.lastClick = now;

    if (item.timer) clearTimeout(item.timer);

    item.timer = setTimeout(() => {
      const totalClicks = item.count;
      item.count = 0; // Reset counter

      if (totalClicks === 1) {
        executeMarkPresent(id, person.name);
      } else if (totalClicks === 2) {
        executeMarkStayed(id, person.name, person.status);
      } else if (totalClicks === 3) {
        executeMarkAbsent(id, person.name);
      } else if (totalClicks === 4) {
        reverseexecuteMarkStayed(
          id,
          person.name,
          person.status,
          person.staying,
        );
      }
    }, 350);
  };

  // --- 4. PAGINATION HANDLERS ---
  const handlePrevPage = () => {
    if (currentPage > 1) {
      loadAttendance(currentPage - 1, searchQuery);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      loadAttendance(currentPage + 1, searchQuery);
    }
  };

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="attendance-marking-scaffold">
          <section className="marking-controls-card">
            <h2>👥 Active Attendance Gate</h2>

            <div className="marking-action-row">
              <input
                type="text"
                placeholder="🔍 Search registry database entries..."
                className="marking-search-box"
                value={searchQuery}
                onChange={handleSearchInput}
              />
              <button
                onClick={() => loadAttendance(currentPage, searchQuery)}
                className="btn-refresh-marking"
              >
                🔄 Refresh
              </button>
            </div>

            {systemMessage && (
              <p className="marking-system-footnote-tag">{systemMessage}</p>
            )}
          </section>

          {/* MAIN RENDER LIST */}
          <section className="marking-list-card">
            {isLoading ? (
              <div className="marking-inline-loader">
                <span className="marking-spinner"></span>
                <p>Syncing network ledger changes...</p>
              </div>
            ) : (
              <ul className="attendance-interactive-feed-list">
                {attendanceList.map((person) => {
                  let btnLabel = "Absent";
                  let stateClass = "state-absent";

                  if (person.status === "P" && !person.staying) {
                    btnLabel = "Marked Present";
                    stateClass = "state-present";
                  } else if (person.status === "P" && person.staying) {
                    btnLabel = "Staying Registered";
                    stateClass = "state-stayed";
                  }

                  return (
                    <li key={person._id} className="attendance-feed-item">
                      <span className="person-identity-name">
                        {person.name}
                      </span>
                      <button
                        className={`attendance-velocity-trigger-btn ${stateClass}`}
                        onClick={() => handleAttendanceClickEngine(person)}
                        title="1x Click: Present | 2x Click: Stayed | 3x Click: Absent"
                      >
                        {btnLabel}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* PREVIOUS / NEXT PAGINATION CONTROLS */}
            <div className="pagination-controls-row">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1 || isLoading}
                className="btn-pagination-nav"
              >
                ❮ Previous
              </button>
              <span className="pagination-page-label">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={handleNextPage}
                disabled={currentPage >= totalPages || isLoading}
                className="btn-pagination-nav"
              >
                Next ❯
              </button>
            </div>
          </section>

          {/* FLASH OVERLAY MODAL */}
          {overlayFeedback.visible && (
            <div className="modal-backdrop-blur-overlay">
              <div
                className={`action-flash-circle-node ${
                  overlayFeedback.success ? "node-win" : "node-fail"
                }`}
              >
                <div className="animated-icon-wrapper">
                  {overlayFeedback.success ? (
                    /* Animated Checkmark SVG */
                    <svg
                      className="animated-svg node-win"
                      viewBox="0 0 52 52"
                      style={{ background: "transparent" }}
                    >
                      <circle
                        className="svg-circle"
                        cx="26"
                        cy="26"
                        r="23"
                        fill="none"
                      />
                      <path
                        className="svg-check"
                        fill="none"
                        d="M14.1 27.2l7.1 7.2 16.7-16.8"
                      />
                    </svg>
                  ) : (
                    /* Animated Error X SVG */
                    <svg
                      className="animated-svg node-fail"
                      viewBox="0 0 52 52"
                      style={{ background: "transparent" }}
                    >
                      <circle
                        className="svg-circle"
                        cx="26"
                        cy="26"
                        r="23"
                        fill="none"
                      />
                      <path
                        className="svg-cross"
                        fill="none"
                        d="M16 16l20 20M36 16l-20 20"
                      />
                    </svg>
                  )}
                </div>

                <p className="feedback-status-text">{overlayFeedback.text}</p>
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
