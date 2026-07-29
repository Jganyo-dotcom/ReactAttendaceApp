import React, { useState, useEffect, useRef } from "react";
import "../styles/VerificationPanel.css";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";

// ==========================================
// 🎴 SUB-COMPONENT: ProfileCard
// ==========================================
function ProfileCard({ person, onDismiss, onMarkPresent, onUndo }) {
  const timerRef = useRef(null);
  const isLongPress = useRef(false);

  const startPress = () => {
    isLongPress.current = false;
    timerRef.current = setTimeout(() => {
      isLongPress.current = true;
      alert(`Extended options menu for: ${person.name}`);
    }, 1200);
  };

  const endPress = (action) => {
    clearTimeout(timerRef.current);
    if (!isLongPress.current) {
      action();
    }
  };

  return (
    <div className="data-card" id={`card-${person._id}`}>
      <button
        className="card-close-btn"
        onClick={() => onDismiss(person._id)}
        aria-label="Dismiss"
      >
        &times;
      </button>

      <div className="card-info">
        <div className="card-header-row">
          <h3 className="card-title">{person.name || "Anonymous User"}</h3>
          <span className="badge">{person.org || "Global Tenant"}</span>
        </div>
        <div className="meta-field">
          <span className="meta-label">Department</span>
          <span className="meta-value">
            {person.department || "General Staff"}
          </span>
        </div>
        <div className="meta-field">
          <span className="meta-label">Contact Link</span>
          <span className="meta-value">{person.contact || "N/A"}</span>
        </div>
      </div>

      {person.status === "P" ? (
        <button
          className="btn-success undoPresent"
          onMouseDown={startPress}
          onMouseUp={() => endPress(() => onUndo(person._id))}
          onTouchStart={startPress}
          onTouchEnd={(e) => {
            e.preventDefault();
            endPress(() => onUndo(person._id));
          }}
        >
          Marked Verified ✓
        </button>
      ) : (
        <button
          className="btn-primary"
          onClick={() => onMarkPresent(person._id)}
        >
          <span>✅</span> Mark Present
        </button>
      )}
    </div>
  );
}

// ==========================================
// 🖥️ MAIN COMPONENT: VerificationPanel
// ==========================================
export default function VerificationPanel() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  });
  const [overlay, setOverlay] = useState({
    show: false,
    success: true,
    message: "",
  });

  const getToken = () => localStorage.getItem("token") || "";
  const getSessionId = () => localStorage.getItem("sessionId") || "";

  // 1️⃣ Fetch Pending Data from Backend
  const fetchDashboardData = async (page = 1, searchTerm = "") => {
    setLoading(true);
    try {
      const token = getToken();
      const response = await fetch(
        `${baseApi}api/admin/get-pending-approval?page=${page}&limit=10&search=${encodeURIComponent(searchTerm)}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message || "Error: Unable to fetch pending approval parameters.",
        );
        return;
      }

      const pendingList =
        data.pending || data.staff || (Array.isArray(data) ? data : []);

      setProfiles(pendingList);
      setCurrentPage(data.page || page);
      setPagination({
        totalPages: data.totalPages || 1,
        hasPrevPage: !!data.hasPrevPage,
        hasNextPage: !!data.hasNextPage,
      });
    } catch (error) {
      console.error("Admin dashboard processing problem:", error);
      alert(
        "Critical network failure. Could not connect to authorization services.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => fetchDashboardData(1, search), 300);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchDashboardData(currentPage, search);
  }, [currentPage]);

  // Overlay Trigger Utility
  const triggerOverlay = (success, message) => {
    setOverlay({ show: true, success, message });
    setTimeout(() => {
      setOverlay({ show: false, success: true, message: "" });
    }, 2000);
  };

  // 2️⃣ Mark Present API Call (/mark-present/:id/:session)
  const handleMarkPresent = async (id) => {
    const session = localStorage.getItem("sessionId");
    const token = getToken();
    try {
      const res = await fetch(`${baseApi}api/mark-present/${id}/${session}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok && data.presentPerson && data.presentPerson.status === "P") {
        setProfiles((prev) =>
          prev.map((p) => (p._id === id ? { ...p, status: "P" } : p)),
        );
        triggerOverlay(true, data.message || "Marked present");
      } else {
        triggerOverlay(false, data.message || "Failed to mark attendance");
      }
    } catch (err) {
      console.error("Network error marking present:", err);
      triggerOverlay(false, "Network error marking attendance");
    }
  };

  // 3️⃣ Undo Present / Mark Absent API Call (/mark-absent/:id/:session)
  const handleUndoPresent = async (id) => {
    const session = getSessionId();
    const token = getToken();
    try {
      const res = await fetch(`${baseApi}api/mark-absent/${id}/${session}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        setProfiles((prev) =>
          prev.map((p) => (p._id === id ? { ...p, status: undefined } : p)),
        );
        triggerOverlay(true, data.message || "Reverted back to unverified");
      } else {
        triggerOverlay(false, data.message || "Failed to undo attendance");
      }
    } catch (err) {
      console.error("Network error undoing attendance:", err);
      triggerOverlay(false, "Failed to undo attendance");
    }
  };

  // 4️⃣ Dismiss Card API Call (api/admin/dismiss/:id)
  const handleCardDismiss = async (id) => {
    const token = getToken();
    try {
      const res = await fetch(`${baseApi}api/admin/dismiss/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        setProfiles((prev) => prev.filter((p) => p._id !== id));
        triggerOverlay(true, data.message || "Dismissed from queue");
        fetchDashboardData(currentPage, search);
      } else {
        triggerOverlay(false, data.message || "Failed to dismiss");
      }
    } catch (err) {
      console.error("Network error dismissing card:", err);
      triggerOverlay(false, "Network error dismissing card");
    }
  };

  return (
    <>
      <main className="container panel-container">
        <div className="search-wrapper">
          <h2 className="section-title">Pending Check-In Verifications</h2>
          <p className="section-subtitle">
            Verify user attendance states below to register authentication
            timestamps.
          </p>
          <div className="search-input-container">
            <input
              type="text"
              id="searchInput"
              className="search-bar"
              placeholder="🔍 Search by name, department, or contact..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div id="adminGrid" className="grid-container">
          {profiles.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>
                All Caught Up! 🎉
              </p>
              <p style={{ marginTop: "6px", fontSize: "0.85rem" }}>
                No pending check-in verifications remaining inside the pool
                queue.
              </p>
            </div>
          ) : (
            profiles.map((person) => (
              <ProfileCard
                key={person._id}
                person={person}
                onDismiss={handleCardDismiss}
                onMarkPresent={handleMarkPresent}
                onUndo={handleUndoPresent}
              />
            ))
          )}
        </div>

        <div id="paginationControls" className="pagination-controls">
          <button
            id="prevBtn"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            className="pag-btn"
          >
            ⬅ Prev
          </button>
          <span id="pageInfo" className="page-info">
            Page {currentPage} of {pagination.totalPages}
          </span>
          <button
            id="nextBtn"
            disabled={!pagination.hasNextPage}
            onClick={() => setCurrentPage((p) => p + 1)}
            className="pag-btn"
          >
            Next ➡
          </button>
        </div>

        {/* Loader Overlay */}
        {loading && (
          <div id="loaderOverlay" className="loader-overlay active">
            <div className="spinner"></div>
          </div>
        )}

        {/* Animated Checkmark / Cross Flash Overlay */}
        {overlay.show && (
          <div className="modal-backdrop-blur-overlay">
            <div
              className={`action-flash-circle-node ${
                overlay.success ? "node-win" : "node-fail"
              }`}
            >
              <div className="animated-icon-wrapper">
                {overlay.success ? (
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
              <p className="feedback-status-text">{overlay.message}</p>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
