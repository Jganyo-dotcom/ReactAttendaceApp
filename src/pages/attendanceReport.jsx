import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/Atten.css"; // Your custom standalone component styles
import { baseApi } from "../utils/shared";

export default function AttendanceReport() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  // Safe parsing state Sniffer protects app environment from raw token string exceptions
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  const [dateInput, setDateInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [timeCutoff, setTimeCutoff] = useState(""); // e.g., "06:55"
  const [timeFilterMode, setTimeFilterMode] = useState("before"); // "before" or "after"
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Data telemetry logs context vectors
  const [attendanceData, setAttendanceData] = useState([]);
  const [absenteesData, setAbsenteesData] = useState([]);
  const [reportFooter, setReportFooter] = useState("");
  const [displayedDate, setDisplayedDate] = useState("");

  // --- ASYNCHRONOUS SERVER LOG LOAD TRANSMISSIONS ---
  const handleLoadAttendance = async () => {
    if (!dateInput) {
      alert("Please select a date first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setAttendanceData([]);

    try {
      // 🟢 FETCH 1: Primary Logs API Payload Endpoints
      const res = await fetch(
        `${baseApi}api/export-Attendance-Html?date=${dateInput}`,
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
        setErrorMessage(data.message);
        setIsLoading(false);
        return;
      }

      // 🟢 OPTIONAL FETCH 2: Flagged Absentee Sniffer Pipeline
      try {
        const resAbsentees = await fetch(
          `${baseApi}api/flagged-absentees?date=${dateInput}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (resAbsentees.ok) {
          const absData = await resAbsentees.json();
          setAbsenteesData(absData.absentees || []);
        }
      } catch (e) {
        console.warn(
          "Absentee telemetry pipeline unreachable, skipping flagging layers.",
          e,
        );
      }

      setAttendanceData(data.attendance || []);
      setReportFooter(
        data.footer || "Thank you for choosing ELITech. Contact: 0593320375",
      );
      setDisplayedDate(dateInput);
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setErrorMessage("Failed to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to extract total minutes from midnight out of a Date object
  const getMinutesFromDate = (dateObj) => {
    return dateObj.getHours() * 60 + dateObj.getMinutes();
  };

  // Helper to convert "HH:MM" string from input into total minutes from midnight
  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return null;
    const parts = timeStr.split(":");
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(minutes)) return null;
    return hours * 60 + minutes;
  };

  // ==========================================================================
  // REAL-TIME TIME-BASED & SEARCH COMPILATION FILTERING
  // ==========================================================================
  const filteredAttendance = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const cutoffMinutes = parseTimeToMinutes(timeCutoff);

    return attendanceData.filter((row) => {
      // 1. Text Search Filter
      const nameMatch = (row.name?.name || "").toLowerCase().includes(query);
      const deptMatch = (row.name?.department || "")
        .toLowerCase()
        .includes(query);
      const statusMatch = (row.status || "").toLowerCase().includes(query);
      const markedMatch = (row.markedBy || "").toLowerCase().includes(query);

      const matchesText =
        !query || nameMatch || deptMatch || statusMatch || markedMatch;

      // 2. Time Cutoff Filter
      let matchesTime = true;
      if (cutoffMinutes !== null) {
        // Fallback checks for timestamp field (updatedAt or createdAt)
        const timestamp = row.updatedAt || row.createdAt || row.date;
        if (timestamp) {
          const recordDate = new Date(timestamp);
          const recordMinutes = getMinutesFromDate(recordDate);

          if (timeFilterMode === "before") {
            matchesTime = recordMinutes <= cutoffMinutes;
          } else {
            matchesTime = recordMinutes >= cutoffMinutes;
          }
        }
      }

      return matchesText && matchesTime;
    });
  }, [searchQuery, timeCutoff, timeFilterMode, attendanceData]);

  // Compute gender telemetry for active filtered list
  const genderStats = useMemo(() => {
    let male = 0;
    let female = 0;
    let unspecified = 0;

    filteredAttendance.forEach((row) => {
      const g = (row.name?.gender || row.gender || "").toLowerCase().trim();
      if (g === "m" || g === "male") {
        male++;
      } else if (g === "f" || g === "female") {
        female++;
      } else {
        unspecified++;
      }
    });

    return { total: filteredAttendance.length, male, female, unspecified };
  }, [filteredAttendance]);

  // Compute clean lowercase name indexing map for instant flag row check execution
  const flaggedNamesMap = useMemo(() => {
    return absenteesData.map((a) => (a.personName || "").toLowerCase());
  }, [absenteesData]);

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="attendance-report-container">
          {/* Controls Bar Module Section Card */}
          <section className="controls-panel-card">
            <div
              className="controls-form-row"
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                alignItems: "flex-end",
              }}
            >
              <div className="date-picker-box">
                <label htmlFor="dateInput">Choose Date:</label>
                <input
                  type="date"
                  id="dateInput"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              {/* Time Cutoff Filter Box */}
              <div
                className="time-picker-box"
                style={{ display: "flex", flexDirection: "column" }}
              >
                <label htmlFor="timeCutoff">Arrival Time Filter:</label>
                <div style={{ display: "flex", gap: "6px" }}>
                  <select
                    value={timeFilterMode}
                    onChange={(e) => setTimeFilterMode(e.target.value)}
                    style={{
                      padding: "8px",
                      borderRadius: "4px",
                      background: "#1a1a2e",
                      color: "#fff",
                      border: "1px solid #333",
                    }}
                  >
                    <option value="before">Arrived On or Before</option>
                    <option value="after">Arrived On or After</option>
                  </select>
                  <input
                    type="time"
                    id="timeCutoff"
                    value={timeCutoff}
                    onChange={(e) => setTimeCutoff(e.target.value)}
                    disabled={isLoading}
                    style={{
                      padding: "8px",
                      borderRadius: "4px",
                      border: "1px solid #333",
                    }}
                  />
                  {timeCutoff && (
                    <button
                      type="button"
                      onClick={() => setTimeCutoff("")}
                      style={{
                        background: "transparent",
                        color: "#ff6b6b",
                        border: "none",
                        cursor: "pointer",
                        fontWeight: "bold",
                      }}
                    >
                      ✕ Clear
                    </button>
                  )}
                </div>
              </div>

              <button
                onClick={handleLoadAttendance}
                className="btn-primary-report"
                disabled={isLoading}
              >
                Load Attendance
              </button>
            </div>

            {/* Live Search Engine Filter Field */}
            <div className="search-filter-box" style={{ marginTop: "12px" }}>
              <input
                type="text"
                id="searchInput"
                placeholder="🔍 Search attendance logs dynamically..."
                className="report-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Telemetry Count Summary Bar */}
            {!isLoading && displayedDate && (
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
                  Matching Count: {genderStats.total}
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
              </div>
            )}
          </section>

          {/* DYNAMIC OUTPUT VISUALIZATION CONTAINER BLOCK */}
          <section id="attendanceContainer" className="attendance-table-card">
            <div className="attendance-wrapper" id="attendance-wrapper">
              {/* STATE 1: Processing Loader Overlay Panel */}
              {isLoading && (
                <div className="report-loader-container">
                  <span className="report-spinner"></span>
                  <div className="loader-text">
                    FETCHING ATTENDANCE TELEMETRY...
                  </div>
                </div>
              )}

              {/* STATE 2: API Operational Error Exception Text */}
              {errorMessage && (
                <p className="report-error-feedback-text">{errorMessage}</p>
              )}

              {/* STATE 3: Complete Render Matrix Table */}
              {!isLoading && !errorMessage && displayedDate && (
                <div className="table-responsive-scroller">
                  <h2 className="report-table-heading">
                    Attendance Report for {displayedDate}
                  </h2>

                  <table className="modern-telemetry-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Department</th>
                        <th>Gender</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Arrived At</th>
                        <th>Marked By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttendance.length > 0 ? (
                        filteredAttendance.map((row, idx) => {
                          const isFlagged = flaggedNamesMap.includes(
                            (row.name?.name || "").toLowerCase(),
                          );
                          const timestamp = row.updatedAt || row.createdAt;
                          return (
                            <tr
                              key={row._id || idx}
                              className={isFlagged ? "flagged-row" : ""}
                            >
                              <td data-label="Name">{row.name?.name || "—"}</td>
                              <td data-label="Department">
                                {row.name?.department || "—"}
                              </td>
                              <td data-label="Gender">
                                {row.name?.gender || row.gender || "—"}
                              </td>
                              <td data-label="Status">
                                <span
                                  className={`status-pill ${String(
                                    row.status,
                                  ).toLowerCase()}`}
                                >
                                  {row.status || "—"}
                                </span>
                              </td>
                              <td data-label="Date">
                                {row.date
                                  ? new Date(row.date).toLocaleDateString()
                                  : "—"}
                              </td>
                              <td data-label="Arrived At">
                                {timestamp
                                  ? new Date(timestamp).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                      second: "2-digit",
                                    })
                                  : "—"}
                              </td>
                              <td
                                data-label="Marked By"
                                className="marked-by-cell"
                              >
                                {row.markedBy || "—"}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="7" className="table-empty-row-text">
                            No attendance record listings match your filter
                            criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  <div className="report-footer-message-tag">
                    {reportFooter}
                  </div>
                </div>
              )}

              {/* Default Neutral Base state when screen mounts without data */}
              {!isLoading && !errorMessage && !displayedDate && (
                <div className="report-empty-placeholder">
                  <p>
                    Please dispatch a target timestamp log execution parameter
                    coordinate to compile table records sheets.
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
