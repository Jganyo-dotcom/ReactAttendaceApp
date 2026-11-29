import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/Atten.css";
import { baseApi } from "../utils/shared";

function buildApiUrl(base, pathAndQuery) {
  const normalizedBase = (base || "").replace(/\/+$/, "");
  const normalizedPath = pathAndQuery.replace(/^\/+/, "");
  return normalizedBase
    ? `${normalizedBase}/${normalizedPath}`
    : `/${normalizedPath}`;
}

export default function AttendanceReport() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  // Session Selection State
  const [sessions, setSessions] = useState([]);
  const [isFetchingSessions, setIsFetchingSessions] = useState(false);
  const [sessionSearchQuery, setSessionSearchQuery] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState("");

  // Attendance Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [timeCutoff, setTimeCutoff] = useState(""); // e.g., "06:55"
  const [timeFilterMode, setTimeFilterMode] = useState("before"); // "before" | "after"
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Loaded Report State
  const [attendanceData, setAttendanceData] = useState([]);
  const [absenteesData, setAbsenteesData] = useState([]);
  const [reportFooter, setReportFooter] = useState("");
  const [loadedSession, setLoadedSession] = useState(null);

  // ==========================================================================
  // 1. FETCH ALL EXISTING SESSIONS ON MOUNT
  // ==========================================================================
  useEffect(() => {
    const fetchSessions = async () => {
      setIsFetchingSessions(true);
      try {
        const res = await fetch(
          buildApiUrl(baseApi, "api/admin/get-all-session"),
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const data = await res.json();

        if (res.ok && Array.isArray(data)) {
          setSessions(data);
        } else if (res.ok && Array.isArray(data.sessions)) {
          setSessions(data.sessions);
        } else {
          console.error("Failed to load sessions:", data);
        }
      } catch (err) {
        console.error("Error fetching sessions:", err);
      } finally {
        setIsFetchingSessions(false);
      }
    };

    if (token) {
      fetchSessions();
    }
  }, [token]);

  // Filter sessions dropdown by title or session date label
  const filteredSessions = useMemo(() => {
    const q = sessionSearchQuery.toLowerCase().trim();
    if (!q) return sessions;

    return sessions.filter((session) => {
      const title = session.title || "NAMELESS";
      const dateStr = session.date
        ? new Date(session.date).toISOString().split("T")[0]
        : "";
      const windowStr = `${session.start || ""} ${session.end || ""}`;
      const searchKey = `${title} ${dateStr} ${windowStr}`.toLowerCase();
      return searchKey.includes(q);
    });
  }, [sessions, sessionSearchQuery]);

  // ==========================================================================
  // 2. LOAD ATTENDANCE STRICTLY BY sessionId
  // ==========================================================================
  const handleLoadAttendance = async () => {
    if (!selectedSessionId) {
      setErrorMessage("Please select a session first.");
      return;
    }

    const activeSessionObj = sessions.find(
      (s) => (s._id || s.id) === selectedSessionId,
    );

    setIsLoading(true);
    setErrorMessage("");
    setAttendanceData([]);
    setAbsenteesData([]);
    setLoadedSession(null);

    try {
      const res = await fetch(
        buildApiUrl(
          baseApi,
          `api/export-Attendance-Html?sessionId=${encodeURIComponent(selectedSessionId)}`,
        ),
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();

      if (!res.ok || data.message) {
        setErrorMessage(data.message || "Failed to load session attendance.");
        setIsLoading(false);
        return;
      }

      // Optional flagged absentees lookup strictly by sessionId
      try {
        const resAbsentees = await fetch(
          buildApiUrl(
            baseApi,
            `api/flagged-absentees?sessionId=${encodeURIComponent(selectedSessionId)}`,
          ),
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
        console.warn("Absentee telemetry pipeline unreachable, skipping.", e);
      }

      setAttendanceData(data.attendance || []);
      setReportFooter(
        data.footer || "Thank you for choosing ELITech. Contact: 0593320375",
      );
      setLoadedSession(
        data.session ||
          activeSessionObj || {
            _id: selectedSessionId,
            title: "Selected Session",
          },
      );
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setErrorMessage("Failed to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================================
  // 3. TIME & SEARCH FILTERING
  // ==========================================================================
  const getMinutesFromDate = (dateObj) => {
    return dateObj.getHours() * 60 + dateObj.getMinutes();
  };

  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return null;
    const parts = timeStr.split(":");
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(minutes)) return null;
    return hours * 60 + minutes;
  };

  const filteredAttendance = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const cutoffMinutes = parseTimeToMinutes(timeCutoff);

    return attendanceData.filter((row) => {
      const nameMatch = (row.name?.name || "").toLowerCase().includes(query);
      const deptMatch = (row.name?.department || "")
        .toLowerCase()
        .includes(query);
      const statusMatch = (row.status || "").toLowerCase().includes(query);
      const markedMatch = (row.markedBy || "").toLowerCase().includes(query);

      const matchesText =
        !query || nameMatch || deptMatch || statusMatch || markedMatch;

      let matchesTime = true;
      if (cutoffMinutes !== null) {
        const timestamp = row.updatedAt || row.createdAt;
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

  const flaggedNamesMap = useMemo(() => {
    return absenteesData.map((a) => (a.personName || "").toLowerCase());
  }, [absenteesData]);

  // ==========================================================================
  // 4. EXPORT CURRENTLY FILTERED ATTENDANCE TO CSV
  // ==========================================================================
  const handleExportQueriedAttendance = () => {
    if (filteredAttendance.length === 0) return;

    const escapeCsv = (val) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      "Session",
      "Name",
      "Department",
      "Gender",
      "Status",
      "Arrived At",
      "Marked By",
    ];

    const sessionTitle = loadedSession?.title || "";

    const rows = filteredAttendance.map((row) => {
      const timestamp = row.updatedAt || row.createdAt;
      const rowSessionTitle = row.sessionId?.title || sessionTitle;
      const formattedTime = timestamp
        ? new Date(timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "";

      return [
        rowSessionTitle,
        row.name?.name || "",
        row.name?.department || "",
        row.name?.gender || row.gender || "",
        row.status || "",
        formattedTime,
        row.markedBy || "",
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const safeTitle = (loadedSession?.title || "attendance")
      .replace(/[^a-z0-9_-]/gi, "_")
      .toLowerCase();
    const timeSuffix = timeCutoff
      ? `_${timeFilterMode}_${timeCutoff.replace(":", "")}`
      : "";

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${safeTitle}${timeSuffix}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formattedSessionHeading = useMemo(() => {
    if (!loadedSession) return "";
    const title = loadedSession.title || "NAMELESS";
    const timeWindow =
      loadedSession.start && loadedSession.end
        ? ` (${loadedSession.start} - ${loadedSession.end})`
        : loadedSession.start
          ? ` (${loadedSession.start})`
          : "";
    return `${title}${timeWindow}`;
  }, [loadedSession]);

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="attendance-report-container">
          {/* Controls Panel */}
          <section className="controls-panel-card">
            <div
              className="controls-form-row"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "14px",
                alignItems: "end",
              }}
            >
              {/* 1. Filter & Pick Session */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <label htmlFor="sessionSelect">Select Session:</label>
                <input
                  type="text"
                  placeholder="Filter sessions by title..."
                  value={sessionSearchQuery}
                  onChange={(e) => setSessionSearchQuery(e.target.value)}
                  disabled={isFetchingSessions || isLoading}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "6px",
                    background: "rgba(15, 23, 42, 0.7)",
                    color: "#f8fafc",
                    border: "1px solid rgba(148, 163, 184, 0.3)",
                    fontSize: "0.85rem",
                  }}
                />
                <select
                  id="sessionSelect"
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  disabled={isFetchingSessions || isLoading}
                  style={{
                    padding: "9px 10px",
                    borderRadius: "6px",
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1px solid rgba(148, 163, 184, 0.35)",
                    fontSize: "0.9rem",
                  }}
                >
                  <option value="">
                    {isFetchingSessions
                      ? "Loading sessions..."
                      : `-- Choose Session (${filteredSessions.length}) --`}
                  </option>
                  {filteredSessions.map((session) => {
                    const id = session._id || session.id;
                    const title = session.title || "NAMELESS";
                    const dateStr = session.date
                      ? new Date(session.date).toISOString().split("T")[0]
                      : "";
                    const windowLabel =
                      session.start && session.end
                        ? ` [${session.start}–${session.end}]`
                        : session.start
                          ? ` [${session.start}]`
                          : "";
                    return (
                      <option key={id} value={id}>
                        {title}
                        {dateStr ? ` — ${dateStr}` : ""}
                        {windowLabel}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* 2. Arrival Time Filter */}
              <div
                className="time-picker-box"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <label htmlFor="timeCutoff">Arrival Time Filter:</label>
                <div
                  style={{
                    display: "flex",
                    gap: "6px",
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <select
                    value={timeFilterMode}
                    onChange={(e) => setTimeFilterMode(e.target.value)}
                    style={{
                      flex: "1 1 150px",
                      padding: "9px 10px",
                      borderRadius: "6px",
                      background: "#0f172a",
                      color: "#f8fafc",
                      border: "1px solid rgba(148, 163, 184, 0.35)",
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
                      flex: "0 1 130px",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: "#0f172a",
                      color: "#f8fafc",
                      border: "1px solid rgba(148, 163, 184, 0.35)",
                    }}
                  />
                  {timeCutoff && (
                    <button
                      type="button"
                      onClick={() => setTimeCutoff("")}
                      style={{
                        background: "rgba(239, 68, 68, 0.15)",
                        color: "#f87171",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        borderRadius: "6px",
                        padding: "8px 10px",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.82rem",
                      }}
                    >
                      ✕ Clear
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Action Buttons: Load & Export */}
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <button
                  type="button"
                  onClick={handleLoadAttendance}
                  className="btn-primary-report"
                  disabled={isLoading || !selectedSessionId}
                  style={{ flex: "1 1 140px" }}
                >
                  {isLoading ? "Loading..." : "Load Attendance"}
                </button>

                <button
                  type="button"
                  onClick={handleExportQueriedAttendance}
                  disabled={isLoading || filteredAttendance.length === 0}
                  style={{
                    flex: "1 1 140px",
                    padding: "10px 16px",
                    borderRadius: "6px",
                    border: "1px solid rgba(16, 185, 129, 0.45)",
                    background:
                      filteredAttendance.length === 0
                        ? "rgba(148, 163, 184, 0.12)"
                        : "linear-gradient(135deg, #10b981, #059669)",
                    color:
                      filteredAttendance.length === 0 ? "#94a3b8" : "#ffffff",
                    fontWeight: "600",
                    cursor:
                      filteredAttendance.length === 0
                        ? "not-allowed"
                        : "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  ⬇ Export CSV ({filteredAttendance.length})
                </button>
              </div>
            </div>

            {/* Live Search Engine Filter Field */}
            <div className="search-filter-box" style={{ marginTop: "14px" }}>
              <input
                type="text"
                id="searchInput"
                placeholder="🔍 Filter loaded logs by name, department, status, or marker..."
                className="report-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Telemetry Count Summary Bar */}
            {!isLoading && loadedSession && (
              <div
                className="summary-stats-bar"
                style={{
                  display: "flex",
                  gap: "10px",
                  marginTop: "16px",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "0.86rem",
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
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "0.86rem",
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
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "0.86rem",
                    fontWeight: "600",
                    color: "#f472b6",
                  }}
                >
                  Females: {genderStats.female}
                </span>
                {timeCutoff && (
                  <span
                    style={{
                      background: "rgba(245, 158, 11, 0.18)",
                      border: "1px solid rgba(245, 158, 11, 0.4)",
                      padding: "6px 14px",
                      borderRadius: "20px",
                      fontSize: "0.86rem",
                      fontWeight: "600",
                      color: "#fbbf24",
                    }}
                  >
                    Time Filter: {timeFilterMode === "before" ? "≤" : "≥"}{" "}
                    {timeCutoff}
                  </span>
                )}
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
                    FETCHING SESSION ATTENDANCE...
                  </div>
                </div>
              )}

              {/* STATE 2: API Operational Error Exception Text */}
              {errorMessage && (
                <p className="report-error-feedback-text">{errorMessage}</p>
              )}

              {/* STATE 3: Complete Render Matrix Table */}
              {!isLoading && !errorMessage && loadedSession && (
                <div className="table-responsive-scroller">
                  <h2 className="report-table-heading">
                    Attendance Report — {formattedSessionHeading}
                  </h2>

                  <table className="modern-telemetry-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Department</th>
                        <th>Gender</th>
                        <th>Status</th>
                        <th>Session</th>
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
                              <td data-label="Session">
                                {row.sessionId?.title ||
                                  loadedSession?.title ||
                                  "—"}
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
              {!isLoading && !errorMessage && !loadedSession && (
                <div className="report-empty-placeholder">
                  <p>
                    Select a session above and click{" "}
                    <strong>Load Attendance</strong> to view and export records.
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
