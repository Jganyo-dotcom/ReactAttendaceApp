import React, { useState, useEffect, useRef, useCallback } from "react";
import "../styles/PublicAttendance.css";

const API_BASE_URI = "https://attandance-app-1.onrender.com/api/guest";
const RECORDS_PER_PAGE = 10;

export default function PublicAttendance() {
  // Theme state
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "dark",
  );

  // App & Data states
  const [org, setOrg] = useState("");
  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [searchTerm, setSearchTerm] = useState("");
  const [staff, setStaff] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // UI Control states
  const [loading, setLoading] = useState(false);
  const [searchUnlocked, setSearchUnlocked] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("../logo.png");

  // Refs for focusing inputs
  const pinRefs = useRef([]);
  const gridRef = useRef(null);

  // Sync Theme attribute on wrapper or html root
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Sync Local Storage User Avatar safely
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user && user.avatarUrl) {
          setAvatarUrl(user.avatarUrl);
        }
      } catch (e) {
        console.error("Error parsing user profile avatar data:", e);
      }
    }
  }, []);

  // Fetch Attendance Pipeline
  const loadAttendance = useCallback(
    async (overridePage, overrideSearch, overridePin) => {
      const activeOrg = org;
      const activePin = overridePin !== undefined ? overridePin : pin.join("");
      const activePage =
        overridePage !== undefined ? overridePage : currentPage;
      const activeSearch =
        overrideSearch !== undefined ? overrideSearch : searchTerm;

      if (!activeOrg) return alert("Please select an organization first.");
      if (activePin.length !== 6)
        return alert("Please provide the 6-digit access pin.");

      setLoading(true);
      try {
        let url = `${API_BASE_URI}/org/get-All/${activeOrg}/${activePin}?page=${activePage}&limit=${RECORDS_PER_PAGE}`;

        if (activeSearch.trim()) {
          url += `&search=${encodeURIComponent(activeSearch.trim())}`;
        }

        const response = await fetch(url);
        if (!response.ok) {
          const errData = await response.json();
          throw new Error(
            errData.message || "Unauthorized: Invalid or expired pin.",
          );
        }

        const data = await response.json();
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page || 1);
        setStaff(data.staff || []);
        setSearchUnlocked(true);
      } catch (error) {
        console.error("Pipeline Breakdown:", error);
        alert(error.message || "Error loading attendance records.");
        setStaff([]);
        setSearchUnlocked(false);
      } finally {
        setLoading(false);
      }
    },
    [org, pin, currentPage, searchTerm],
  );

  // PIN Inputs Handler
  const handlePinChange = (index, value) => {
    const sanitized = value.replace(/\D/g, "");
    const newPin = [...pin];
    newPin[index] = sanitized.slice(-1);
    setPin(newPin);

    // Shift Focus Forward
    if (sanitized && index < 5) {
      pinRefs.current[index + 1]?.focus();
    }

    // Auto-Trigger when all 6 digits populated
    const enteredPin = newPin.join("");
    if (enteredPin.length === 6) {
      setCurrentPage(1);
      loadAttendance(1, searchTerm, enteredPin);
    }
  };

  const handlePinKeyDown = (index, e) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  // Debounced Search Handler
  useEffect(() => {
    if (!searchUnlocked) return;

    const timer = setTimeout(() => {
      loadAttendance(1, searchTerm);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm, searchUnlocked, loadAttendance]);

  const handleOrgChange = (e) => {
    const selectedOrg = e.target.value;
    setOrg(selectedOrg);
    setPin(["", "", "", "", "", ""]);
    setStaff([]);
    setSearchUnlocked(false);

    if (selectedOrg) {
      setTimeout(() => pinRefs.current[0]?.focus(), 100);
    }
  };

  const changePage = (direction) => {
    const targetPage = currentPage + direction;
    if (targetPage < 1 || targetPage > totalPages) return;

    setCurrentPage(targetPage);
    loadAttendance(targetPage);

    if (gridRef.current) {
      gridRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const requestCheckIn = async (personId) => {
    const activePin = pin.join("");
    if (activePin.length !== 6)
      return alert("Please provide the 6-digit access pin.");
    if (!org) return alert("Organization parameter context missing.");

    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URI}/org/attendance/request/${org}/${activePin}/${personId}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );
      const data = await response.json();

      if (response.ok) {
        alert(data.message || "Check-in request sent successfully!");
        loadAttendance();
      } else {
        alert(
          data.error || data.message || "Failed to submit check-in request.",
        );
      }
    } catch (error) {
      console.error("Submission error:", error);
      alert("Connection error executing check-in request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-root">
      {/* HEADER */}
      <header className="portal-header">
        <div className="header-left">
          <div className="header-brand">
            <img src={avatarUrl} alt="Logo" className="logo" />
            <h1>Public Attendance Portal</h1>
          </div>
          <button className="theme-toggle-btn" onClick={toggleTheme}>
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </header>

      {/* MAIN CONTENT CONTAINER */}
      <main className="container">
        <div className="search-wrapper">
          <div className="controls-bar">
            <input
              type="text"
              className="search-input"
              placeholder="Search personnel by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={!searchUnlocked}
            />

            <select
              className="org-select"
              value={org}
              onChange={handleOrgChange}
            >
              <option value="">Select Organization</option>
              <option value="Visa">Visa</option>
              <option value="Teens">Teens</option>
              <option value="VisaUOE">VisaUOE</option>
            </select>

            <button
              className="btn-primary"
              onClick={() => loadAttendance(1)}
              disabled={pin.join("").length !== 6 || !org}
            >
              Load Attendance
            </button>
          </div>

          {/* AUTH PIN DRAWER */}
          <div className={`auth-drawer ${org ? "open" : ""}`}>
            <p className="auth-instruction">
              Enter 6-digit authorization pin to pull secure directory:
            </p>
            <div className="pin-digits-container">
              {pin.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (pinRefs.current[idx] = el)}
                  type="text"
                  maxLength={1}
                  className="pin-box"
                  value={digit}
                  onChange={(e) => handlePinChange(idx, e.target.value)}
                  onKeyDown={(e) => handlePinKeyDown(idx, e)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ATTENDANCE CARDS GRID */}
        <div id="attendanceGrid" ref={gridRef} className="grid-container">
          {staff.length > 0 ? (
            staff.map((person) => (
              <div key={person._id} className="person-card">
                <div className="card-layout-split">
                  <div className="identity-block">
                    <div className="avatar-placeholder">
                      {person.name ? person.name.charAt(0).toUpperCase() : "?"}
                    </div>
                    <div>
                      <h3>{person.name || "Unknown"}</h3>
                      <p className="dept-text">
                        Department: <span>{person.department || "N/A"}</span>
                      </p>
                    </div>
                  </div>
                  <div className="meta-tag-row">
                    <span
                      className={`gender-tag ${
                        person.gender === "M" ? "male" : "female"
                      }`}
                    >
                      {person.gender === "M" ? "♂ Male" : "♀ Female"}
                    </span>
                  </div>
                </div>
                <button
                  className="action-checkin-btn"
                  onClick={() => requestCheckIn(person._id)}
                >
                  Mark Present
                </button>
              </div>
            ))
          ) : (
            <p
              style={{
                color: "var(--text-muted)",
                gridColumn: "1/-1",
                textAlign: "center",
                padding: "20px",
              }}
            >
              No personnel records found. Select an organization and enter the
              access pin.
            </p>
          )}
        </div>

        {/* PAGINATION CONTROLS */}
        {totalPages > 1 && (
          <div className="pagination-container">
            <button
              className="btn-secondary"
              onClick={() => changePage(-1)}
              disabled={currentPage === 1}
            >
              ← Previous
            </button>
            <span className="page-indicator">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="btn-secondary"
              onClick={() => changePage(1)}
              disabled={currentPage === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* LOADER OVERLAY */}
      {loading && (
        <div className="loader-overlay">
          <div className="spinner"></div>
        </div>
      )}

      {/* FOOTER */}
      <footer>
        <p>
          © 2026 Attendance App. Created by <strong>Elikem</strong>.
        </p>
        <p>
          <a href="mailto:elikemejay@gmail.com">📧 Email</a> |{" "}
          <a href="tel:0593320375">📞 Call</a>
        </p>
        <div className="social-links">
          <a
            href="https://www.linkedin.com/in/james-ganyo-aa0593360"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            href="https://wa.me/233503841074"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <a
            href="https://github.com/Jganyo-dotcom/"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
