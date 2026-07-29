import React, { useState, useEffect, useRef } from "react";
import "../styles/PublicAttendancePortal.css";

const API_BASE_URI = "https://attandance-app-1.onrender.com/api/guest";

export default function PublicAttendancePortal() {
  // --- STATE SYSTEM ---
  const [selectedOrg, setSelectedOrg] = useState("");
  const [pinDigits, setPinDigits] = useState(["", "", "", "", "", ""]);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [personnel, setPersonnel] = useState([]);

  // Pagination & Layouts
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("../logo.png");

  // DOM Input references for tracking consecutive PIN focus shifts
  const pinRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];

  // --- LIFECYCLE EFFECT RUNNERS ---
  // Read and handle layout branding safely from localStorage
//   useEffect(() => {
//     const storedUser = localStorage.getItem("user");
//     if (storedUser) {
//       try {
//         const user = JSON.parse(storedUser);
//         if (user?.avatarUrl) {
//           setAvatarUrl(user.avatarUrl);
//         }
//       } catch (e) {
//         console.error("Error parsing user profile avatar data:", e);
//       }
//     }
//   }, []);

  // Debounce structural search inputs to minimize background noise
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); // Reset page balance point when searching
    }, 400);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Execute secondary updates when parameters shift or search clears out
  useEffect(() => {
    const combinedPin = pinDigits.join("");
    if (selectedOrg && combinedPin.length === 6) {
      fetchAttendanceRecords(currentPage, debouncedSearch);
    }
  }, [selectedOrg, currentPage, debouncedSearch]);

  // --- ACTIONS & API INTERACTION LAYERS ---
  const fetchAttendanceRecords = async (pageTarget = 1, searchString = "") => {
    const finalPin = pinDigits.join("");
    if (!selectedOrg || finalPin.length !== 6) return;

    setIsLoading(true);
    try {
      let endpoint = `${API_BASE_URI}/org/get-All/${selectedOrg}/${finalPin}?page=${pageTarget}&limit=10`;
      if (searchString.trim()) {
        endpoint += `&search=${encodeURIComponent(searchString.trim())}`;
      }

      const response = await fetch(endpoint);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unauthorized: Invalid or expired pin.",
        );
      }

      setPersonnel(data.staff || []);
      setTotalPages(data.totalPages || 1);
      setCurrentPage(data.page || 1);
      setIsSearchEnabled(true);
    } catch (err) {
      console.error("Pipeline Breakdown:", err);
      alert(err.message || "Error loading attendance records.");
      setPersonnel([]);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkPresent = async (personId) => {
    const finalPin = pinDigits.join("");
    if (finalPin.length !== 6 || !selectedOrg) {
      return alert(
        "Missing tracking parameters or authorization code context.",
      );
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URI}/org/attendance/request/${selectedOrg}/${finalPin}/${personId}`,
        { method: "GET", headers: { "Content-Type": "application/json" } },
      );
      const data = await response.json();

      if (response.ok) {
        alert(data.message || "Check-in request sent successfully!");
        fetchAttendanceRecords(currentPage, debouncedSearch);
      } else {
        alert(
          data.error || data.message || "Failed to submit check-in request.",
        );
      }
    } catch (error) {
      console.error("Submission error:", error);
      alert("Connection error executing check-in request.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- COMPONENT HANDLERS ---
  const handleOrgDropdownChange = (e) => {
    const val = e.target.value;
    setSelectedOrg(val);
    setPinDigits(["", "", "", "", "", ""]);
    setPersonnel([]);
    setIsSearchEnabled(false);
    setSearchTerm("");

    if (val) {
      setTimeout(() => pinRefs[0].current?.focus(), 50);
    }
  };

  const handlePinInput = (val, idx) => {
    const cleanDigit = val.replace(/\D/g, ""); // Accept whole numbers only
    const updatedDigits = [...pinDigits];
    updatedDigits[idx] = cleanDigit.charAt(cleanDigit.length - 1) || "";
    setPinDigits(updatedDigits);

    // Dynamic next input autofocus rule
    if (cleanDigit && idx < 5) {
      pinRefs[idx + 1].current?.focus();
    }
  };

  const handlePinKeyDown = (e, idx) => {
    if (e.key === "Backspace" && !pinDigits[idx] && idx > 0) {
      const updatedDigits = [...pinDigits];
      updatedDigits[idx - 1] = ""; // Clear out preceding block
      setPinDigits(updatedDigits);
      pinRefs[idx - 1].current?.focus();
    }
  };

  const handlePageShift = (direction) => {
    const destination = currentPage + direction;
    if (destination < 1 || destination > totalPages) return;
    setCurrentPage(destination);
    document
      .getElementById("attendanceGrid")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="portal-app-shell">
      {/* Structural Page Loader Overlay */}
      {isLoading && (
        <div className="loader-overlay active">
          <div className="spinner"></div>
        </div>
      )}

      <header className="global-header">
        <div className="header-left">
          <img src={avatarUrl} alt="Logo" className="logo" />
          <h1>Public Attendance Portal</h1>
        </div>
      </header>

      <main className="container">
        <div className="search-wrapper">
          <div className="controls-bar">
            <input
              type="text"
              className="search-input"
              placeholder="Search personnel by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={!isSearchEnabled}
            />

            <select
              id="orgSelect"
              className="org-select"
              value={selectedOrg}
              onChange={handleOrgDropdownChange}
            >
              <option value="">Select Organization</option>
              <option value="Visa">Visa</option>
              <option value="Teens">Teens</option>
              <option value="VisaUOE">VisaUOE</option>
            </select>

            <button
              className="btn-primary"
              disabled={selectedOrg === "" || pinDigits.join("").length !== 6}
              onClick={() => fetchAttendanceRecords(1, debouncedSearch)}
            >
              Load Attendance
            </button>
          </div>

          {/* Authorization PIN Drawer Control */}
          <div className={`auth-drawer ${selectedOrg ? "open" : ""}`}>
            <p className="auth-instruction">
              Enter 6-digit authorization pin to pull secure directory:
            </p>
            <div className="pin-digits-container">
              {pinDigits.map((digit, idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength="1"
                  className="pin-box"
                  value={digit}
                  ref={pinRefs[idx]}
                  onChange={(e) => handlePinInput(e.target.value, idx)}
                  onKeyDown={(e) => handlePinKeyDown(e, idx)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Personnel Grid Layout */}
        <div id="attendanceGrid" className="grid-container">
          {personnel.length === 0 ? (
            <p className="fallback-empty-msg">No personnel records found.</p>
          ) : (
            personnel.map((person) => (
              <div className="person-card" key={person._id}>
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
                      className={`gender-tag ${person.gender === "M" ? "male" : "female"}`}
                    >
                      {person.gender === "M" ? "♂ Male" : "♀ Female"}
                    </span>
                  </div>
                </div>
                <button
                  className="action-checkin-btn"
                  onClick={() => handleMarkPresent(person._id)}
                >
                  Mark Present
                </button>
              </div>
            ))
          )}
        </div>

        {/* Modular Footprint Pagination */}
        {totalPages > 1 && (
          <div className="pagination-container">
            <button
              className="btn-secondary"
              onClick={() => handlePageShift(-1)}
              disabled={currentPage === 1}
            >
              ← Previous
            </button>
            <span className="page-indicator">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="btn-secondary"
              onClick={() => handlePageShift(1)}
              disabled={currentPage === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </main>

      <footer className="portal-footer">
        <p>
          © 2026 Attendance App. Created by <strong>Elikem</strong>.
        </p>
        <p>
          <a href="mailto:elikemejay@gmail.com">📧 Email</a> |{" "}
          <a href="tel:0593320375"> 📞 Call</a>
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
