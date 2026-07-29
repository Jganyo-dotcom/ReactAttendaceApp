import React, { useState } from "react";
import "../styles/ResponsiveMenu.css";

export default function ResponsiveMenu({
  isOpen,
  onClose,
  onNavigate,
  onSignOut,
  onDeleteAccount,
  isDarkMode /* Accepted from parent layout hook */,
  setIsDarkMode /* Accepted from parent layout hook */,
}) {
  const [activeGroup, setActiveGroup] = useState(null);

  const toggleGroup = (groupName) => {
    setActiveGroup((prevGroup) => (prevGroup === groupName ? null : groupName));
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="menu-backdrop" onClick={onClose} aria-hidden="true" />

      <div
        className="side-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
      >
        <div className="menu-header-actions">
          <div className="theme-switch-container">
            <span className="theme-label">
              {isDarkMode ? "🌙 Dark" : "☀️ Light"}
            </span>
            <label className="theme-toggle-switch">
              <input
                type="checkbox"
                checked={isDarkMode}
                onChange={() => setIsDarkMode(!isDarkMode)}
              />
              <span className="theme-slider"></span>
            </label>
          </div>

          <button
            onClick={onClose}
            className="close-btn"
            aria-label="Close Navigation"
          >
            &times;
          </button>
        </div>

        <div className="menu-links-grid">
          <button
            onClick={() => onNavigate("HomePage")}
            className="btn-secondary standalone-home"
          >
            🏠 Home
          </button>

          {/* Group 1: Management Panel */}
          <div
            className={`menu-group ${activeGroup === "management" ? "is-active" : ""}`}
          >
            <button
              className="group-trigger"
              onClick={() => toggleGroup("management")}
            >
              🛠️ Management Panel <span className="arrow-icon">❯</span>
            </button>
            <div className="group-content">
              <button
                onClick={() => onNavigate("mainPage")}
                className="btn-secondary"
              >
                📊 Dashboard
              </button>
              <button
                onClick={() => onNavigate("sessionM")}
                className="btn-secondary"
              >
                ⏳ Manage Sessions
              </button>
              <button
                onClick={() => onNavigate("peoplePage")}
                className="btn-secondary"
              >
                🚫 Manage Absentees
              </button>
            </div>
          </div>

          {/* Group 2: Attendance Core */}
          <div
            className={`menu-group ${activeGroup === "attendance" ? "is-active" : ""}`}
          >
            <button
              className="group-trigger"
              onClick={() => toggleGroup("attendance")}
            >
              📝 Attendance Core <span className="arrow-icon">❯</span>
            </button>
            <div className="group-content">
              <button
                onClick={() => onNavigate("MA")}
                className="btn-secondary"
              >
                ✍️ Mark Attendance
              </button>
              <button
                onClick={() => onNavigate("approveAttendance")}
                className="btn-secondary"
              >
                ⏳ Pending Approvals
              </button>
              <button
                onClick={() => onNavigate("qrCodePage")}
                className="btn-secondary"
              >
                📷 Generate QR Code
              </button>
              <button
                onClick={() => onNavigate("DoubleServicePage")}
                className="btn-secondary"
              >
                🔄 Double Pip
              </button>
            </div>
          </div>

          {/* Group 3: Records & Insights */}
          <div
            className={`menu-group ${activeGroup === "insights" ? "is-active" : ""}`}
          >
            <button
              className="group-trigger"
              onClick={() => toggleGroup("insights")}
            >
              📈 Records & Insights <span className="arrow-icon">❯</span>
            </button>
            <div className="group-content">
              <button
                onClick={() => onNavigate("tend")}
                className="btn-secondary"
              >
                ℹ️ Attendance Info
              </button>
              <button
                onClick={() => onNavigate("followPage")}
                className="btn-secondary"
              >
                🔍 Filter Logs
              </button>
              <button
                onClick={() => onNavigate("analysisPage")}
                className="btn-secondary"
              >
                📊 Performance Analysis
              </button>
              <button
                onClick={() => onNavigate("newbee")}
                className="btn-secondary"
              >
                🗄️ New Additions
              </button>
              <button
                onClick={() => onNavigate("database")}
                className="btn-secondary"
              >
                🗄️ Database Archive
              </button>
              <button
                onClick={() => onNavigate("rewardPage")}
                className="btn-secondary"
              >
                🗄️ Reward Record
              </button>
              
            </div>
          </div>

          {/* Group 4: Settings Matrix */}
          <div
            className={`menu-group ${activeGroup === "settings" ? "is-active" : ""}`}
          >
            <button
              className="group-trigger"
              onClick={() => toggleGroup("settings")}
            >
              ⚙️ Settings Matrix <span className="arrow-icon">❯</span>
            </button>
            <div className="group-content">
              <button
                onClick={() => onNavigate("profilePage")}
                className="btn-secondary"
              >
                👤 Account Profile
              </button>
              <button
                onClick={() => onNavigate("passkey")}
                className="btn-secondary"
              >
                ℹ️ code Manager
              </button>
            </div>
          </div>
        </div>

        <div className="menu-footer-actions">
          <button onClick={onSignOut} className="btn-signout">
            🚪 Sign Out
          </button>
          <button onClick={onDeleteAccount} className="btn-danger">
            ⚠️ Delete Account
          </button>
        </div>
      </div>
    </>
  );
}
