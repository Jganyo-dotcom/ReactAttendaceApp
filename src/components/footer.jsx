import React from "react";
import { Link } from "react-router-dom";
import "../styles/footer.css";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-layout-footer footer-blur-container">
      <div className="footer-max-bound">
        {/* Top Section: Multi-Column Sitemap Grid */}
        <div className="footer-sitemap-grid">
          {/* Column 01: Synchronized Brand Column */}
          <div className="footer-brand-column">
            <div className="footer-brand-header">
              <svg
                className="footer-brand-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="url(#footer-brand-gradient)"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="footer-brand-gradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  strokeDasharray="4 4"
                  className="footer-outer-ring"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="6"
                  className="footer-inner-ring"
                  strokeWidth="2"
                />
                <path d="M12 9v6M9 12h6" strokeLinecap="round" />
              </svg>
              <span className="footer-brand-name">NEURAL_SYS</span>
            </div>
            <p className="footer-brand-pitch">
              Automated metric tracking and telemetry analytics engines
              engineered for global decentralized networks.
            </p>
          </div>

          {/* Column 02: Core Navigation Pipeline */}
          <div className="footer-link-group">
            <h4 className="footer-column-heading">Navigation</h4>
            <ul className="footer-link-list">
              <li>
                <Link to="/landingPage" className="footer-link-hover">
                  🏠 Home Portal
                </Link>
              </li>
              <li>
                <Link to="/about" className="footer-link-hover">
                  ℹ️ About Platform
                </Link>
              </li>
              <li>
                <Link to="/me" className="footer-link-hover">
                  👤 Account Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 03: Management & Core Panels */}
          <div className="footer-link-group">
            <h4 className="footer-column-heading">Management</h4>
            <ul className="footer-link-list">
              <li>
                <Link to="/Admin_dashboard" className="footer-link-hover">
                  📊 Dashboard Console
                </Link>
              </li>
              <li>
                <Link to="/sessionManagent" className="footer-link-hover">
                  ⏳ Manage Sessions
                </Link>
              </li>
              <li>
                <Link to="/AbsentPeople" className="footer-link-hover">
                  🚫 Manage Absentees
                </Link>
              </li>
              <li>
                <Link to="/database" className="footer-link-hover">
                  🗄️ Database Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 04: Attendance Flow Modules */}
          <div className="footer-link-group">
            <h4 className="footer-column-heading">Attendance Core</h4>
            <ul className="footer-link-list">
              <li>
                <Link to="/MarkAttendance" className="footer-link-hover">
                  ✍️ Mark Attendance
                </Link>
              </li>
              <li>
                <Link to="/verifyAttendace" className="footer-link-hover">
                  ⏳ Pending Approvals
                </Link>
              </li>
              <li>
                <Link to="/attandanceScanner" className="footer-link-hover">
                  📷 QR Scanner Hub
                </Link>
              </li>
              <li>
                <Link to="/AttendanceComparer" className="footer-link-hover">
                  🔄 Double Pip Compare
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 05: Analytics & Logs Stream */}
          <div className="footer-link-group">
            <h4 className="footer-column-heading">Insights</h4>
            <ul className="footer-link-list">
              <li>
                <Link to="/attendaceReport" className="footer-link-hover">
                  📋 Attendance Logs
                </Link>
              </li>
              <li>
                <Link to="/StayedReport" className="footer-link-hover">
                  🔍 Retention Filter
                </Link>
              </li>
              <li>
                <Link to="/Analysis" className="footer-link-hover">
                  📈 Performance Metrics
                </Link>
              </li>
              <li>
                <Link to="/newbies" className="footer-link-hover">
                  🌱 New Additions Hub
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section: Telemetry Indicators & Signatures */}
        <div className="footer-meta-baseline">
          <div className="footer-telemetry-cluster">
            <div className="footer-status-indicator">
              <span className="telemetry-beacon">
                <span className="beacon-ping"></span>
                <span className="beacon-core"></span>
              </span>
              <span className="footer-status-badge">Operational</span>
            </div>
            <p className="footer-copyright">
              &copy; {currentYear} NEURAL_SYS Core. All rights reserved.
            </p>
          </div>

          <p className="footer-author-signature">
            Engineered by{" "}
            <span className="footer-signature-gradient">
              Elikem James Ganyo
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
