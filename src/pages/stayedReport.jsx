import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/DD.css";
import { baseApi } from "../utils/shared";
import toast from "react-hot-toast";

export default function StayedReport() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  // Safe user parsing guard
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  const [reportDate, setReportDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [recordsList, setRecordsList] = useState([]);
  const [hasQueried, setHasQueried] = useState(false);

  // --- ASYNCHRONOUS SERVER RECORD RETRIEVAL ENGINE ---
  const handleLoadRecords = async () => {
    if (!reportDate) {
      toast.error("Please select a date first");
      return;
    }

    setIsLoading(true);
    setHasQueried(true);

    try {
      const res = await fetch(
        `${baseApi}api/stayed-report/?date=${reportDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();

      if (res.ok) {
        setRecordsList(data.list || []);
      } else {
        toast.error(data.message || "Failed to load stayed records");
      }
    } catch (err) {
      console.error("Error loading stayed records:", err);
      toast.error("Network error loading stayed records");
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to map backend status codes to human-readable strings
  const getStatusLabel = (status) => {
    switch (status) {
      case "P":
        return "Present";
      case "A":
        return "Absent";
      default:
        return status || "—";
    }
  };

  // --- FILTER RECORDS ---
  const filteredRecords = useMemo(() => {
    const cleanQuery = searchQuery.toLowerCase().trim();
    if (!cleanQuery) return recordsList;

    return recordsList.filter((record) => {
      const memberObj = record.name || {};

      const nameString = (memberObj.name || "").toLowerCase();
      const contactString = (memberObj.contact || "").toLowerCase();
      const deptString = (memberObj.department || "").toLowerCase();
      const orgString = (memberObj.org || "").toLowerCase();
      const statusString = (record.status || "").toLowerCase();
      const readableStatus = getStatusLabel(record.status).toLowerCase();

      return (
        nameString.includes(cleanQuery) ||
        contactString.includes(cleanQuery) ||
        deptString.includes(cleanQuery) ||
        orgString.includes(cleanQuery) ||
        statusString.includes(cleanQuery) ||
        readableStatus.includes(cleanQuery)
      );
    });
  }, [searchQuery, recordsList]);

  // --- DYNAMIC DEMOGRAPHIC COUNTS ---
  const genderStats = useMemo(() => {
    let male = 0;
    let female = 0;
    let unspecified = 0;

    filteredRecords.forEach((record) => {
      const g = (record.name?.gender || record.gender || "")
        .toLowerCase()
        .trim();
      if (g === "male" || g === "m") {
        male++;
      } else if (g === "female" || g === "f") {
        female++;
      } else {
        unspecified++;
      }
    });

    return { total: filteredRecords.length, male, female, unspecified };
  }, [filteredRecords]);

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="stayed-report-container">
          {/* Controls Utility Configuration Bar Card */}
          <section className="controls-panel-card">
            <div className="controls-form-row">
              <div className="date-picker-box">
                <label htmlFor="reportDate">Select Operational Date:</label>
                <input
                  type="date"
                  id="reportDate"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <button
                onClick={handleLoadRecords}
                className="btn-primary-stayed"
                disabled={isLoading}
              >
                {isLoading ? "Querying Engine..." : "Load Stayed Records"}
              </button>
            </div>

            {/* Instant Filter input Well */}
            <div className="search-filter-box">
              <input
                type="text"
                placeholder="🔍 Filter matching records dynamically (name, contact, department, org)..."
                className="stayed-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* --- SUMMARY TELEMETRY STATS TAGS --- */}
            {!isLoading && hasQueried && (
              <div
                className="summary-stats-bar"
                style={{
                  display: "flex",
                  gap: "12px",
                  marginTop: "16px",
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "0.88rem",
                    fontWeight: "600",
                    color: "#fff",
                  }}
                >
                  Total Displayed: {genderStats.total}
                </span>
                <span
                  style={{
                    background: "rgba(59, 130, 246, 0.2)",
                    border: "1px solid rgba(59, 130, 246, 0.4)",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "0.88rem",
                    fontWeight: "600",
                    color: "#60a5fa",
                  }}
                >
                  Males: {genderStats.male}
                </span>
                <span
                  style={{
                    background: "rgba(236, 72, 153, 0.2)",
                    border: "1px solid rgba(236, 72, 153, 0.4)",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "0.88rem",
                    fontWeight: "600",
                    color: "#f472b6",
                  }}
                >
                  Females: {genderStats.female}
                </span>
                {genderStats.unspecified > 0 && (
                  <span
                    style={{
                      background: "rgba(156, 163, 175, 0.2)",
                      border: "1px solid rgba(156, 163, 175, 0.4)",
                      padding: "6px 12px",
                      borderRadius: "20px",
                      fontSize: "0.88rem",
                      fontWeight: "600",
                      color: "#9ca3af",
                    }}
                  >
                    Unspecified: {genderStats.unspecified}
                  </span>
                )}
              </div>
            )}
          </section>

          {/* TELEMETRY RENDERING PIPELINE DATA GRID */}
          <section id="reportContainer" className="stayed-table-card">
            <div className="report-wrapper">
              {/* STATE 1: System processing spinner loading element */}
              {isLoading && (
                <div className="stayed-loader-container">
                  <span className="stayed-spinner"></span>
                  <div className="loader-text">
                    COMPILING TELEMETRY LEDGERS...
                  </div>
                </div>
              )}

              {/* STATE 2: Completed records list matrix display */}
              {!isLoading && hasQueried && (
                <div className="table-responsive-scroller">
                  {filteredRecords.length > 0 ? (
                    <table className="modern-telemetry-table">
                      <thead>
                        <tr>
                          <th>Member Name</th>
                          <th>Department</th>
                          <th>Org</th>
                          <th>Contact Info</th>
                          <th>Gender</th>
                          <th>Attendance Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRecords.map((record, index) => {
                          const member = record.name || {};
                          const rawStatus = record.status || "";

                          return (
                            <tr key={record._id || index}>
                              <td
                                data-label="Member Name"
                                style={{ fontWeight: "600", color: "#ffffff" }}
                              >
                                {member.name || "—"}
                              </td>
                              <td data-label="Department">
                                {member.department || "—"}
                              </td>
                              <td data-label="Org">
                                <span className="org-badge">
                                  {member.org || "—"}
                                </span>
                              </td>
                              <td
                                data-label="Contact Info"
                                style={{ fontFamily: "monospace" }}
                              >
                                {member.contact || "—"}
                              </td>
                              <td data-label="Gender">
                                {member.gender || record.gender || "—"}
                              </td>
                              <td data-label="Attendance Status">
                                <span
                                  className={`status-state-pill pill-${rawStatus.toLowerCase()}`}
                                >
                                  {getStatusLabel(rawStatus)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="stayed-empty-prompt-text">
                      No stayed ledger records discovered for your active search
                      parameter dimensions.
                    </div>
                  )}
                </div>
              )}

              {/* STATE 3: Base neutral dashboard mount landing display screen */}
              {!isLoading && !hasQueried && (
                <div className="stayed-empty-placeholder">
                  <p>
                    Please supply a date parameter coordinate above to calculate
                    entries log sheets.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
      <Footer />
    </div>
  );
}
