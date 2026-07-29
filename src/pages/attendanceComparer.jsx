import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/GH.css"; // Standalone styling bundle link
import { baseApi } from "../utils/shared";

export default function AttendanceComparer() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  // Clean state parsing sniffer intercepts raw textual names
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  // State configurations for comparisons inputs
  const [comparisonInputs, setComparisonInputs] = useState({
    dayOne: "",
    dayTwo: "",
    statusOne: "",
    statusTwo: "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Data matrix collection endpoints arrays
  const [absenteesList, setAbsenteesList] = useState([]);
  const [serverMessage, setServerMessage] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setComparisonInputs((prev) => ({ ...prev, [id]: value }));
  };

  // --- ASYNCHRONOUS CROSS-DATA COMPARE ENGINES ---
  const handleCompareAttendance = async () => {
    const { dayOne, dayTwo, statusOne, statusTwo } = comparisonInputs;

    if (!dayOne || !dayTwo || !statusOne || !statusTwo) {
      alert("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setAbsenteesList([]);
    setHasLoaded(true);

    try {
      const response = await fetch(
        `${baseApi}api/freq-absentees-present/${encodeURIComponent(statusOne)}/${encodeURIComponent(statusTwo)}?dayOnedate=${dayOne}&dayTwodate=${dayTwo}`,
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
        setErrorMessage(
          data.message || "Error fetching data from server pipeline.",
        );
        return;
      }

      setServerMessage(data.message || "Comparative Analysis Yield");
      setAbsenteesList(data.absentees || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      setErrorMessage(
        "Error establishing secure data stream to server connection channels.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Real-time search filtered array
  const filteredAbsentees = useMemo(() => {
    const cleanQuery = searchQuery.toLowerCase().trim();
    if (!cleanQuery) return absenteesList;

    return absenteesList.filter((person) => {
      return (person.name?.name || "").toLowerCase().includes(cleanQuery);
    });
  }, [searchQuery, absenteesList]);

  // --- CALCULATE SUMMARY METRICS ---
  const metrics = useMemo(() => {
    let males = 0;
    let females = 0;
    let other = 0;

    filteredAbsentees.forEach((person) => {
      const gender = (person.name?.gender || "").toUpperCase();
      if (gender === "M") {
        males += 1;
      } else if (gender === "F") {
        females += 1;
      } else {
        other += 1;
      }
    });

    return {
      total: filteredAbsentees.length,
      males,
      females,
      other,
    };
  }, [filteredAbsentees]);

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="comparer-layout-container">
          {/* Controls Input Cluster Card Grid */}
          <section className="controls-panel-card">
            <div className="comparer-inputs-grid">
              <div className="comparer-field-group">
                <label htmlFor="dayOne">Day One Date:</label>
                <input
                  type="date"
                  id="dayOne"
                  value={comparisonInputs.dayOne}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
              </div>

              <div className="comparer-field-group">
                <label htmlFor="dayTwo">Day Two Date:</label>
                <input
                  type="date"
                  id="dayTwo"
                  value={comparisonInputs.dayTwo}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
              </div>

              <div className="comparer-field-group">
                <label htmlFor="statusOne">Status One:</label>
                <input
                  type="text"
                  id="statusOne"
                  placeholder="e.g. P"
                  value={comparisonInputs.statusOne}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
              </div>

              <div className="comparer-field-group">
                <label htmlFor="statusTwo">Status Two:</label>
                <input
                  type="text"
                  id="statusTwo"
                  placeholder="e.g. A"
                  value={comparisonInputs.statusTwo}
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Action Row */}
            <div className="comparer-action-row">
              <button
                onClick={handleCompareAttendance}
                className="btn-primary-comparer"
                disabled={isLoading}
              >
                Compare Attendance Matrix
              </button>

              <input
                type="text"
                placeholder="🔍 Search filtered names results..."
                className="comparer-search-box"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </section>

          {/* Results Overlay */}
          <section id="attendanceContainer" className="comparer-results-card">
            <div className="attendance-wrapper">
              {isLoading && (
                <div className="comparer-loader-box">
                  <span className="comparer-spinner"></span>
                  <div className="loader-text">
                    PROCESSING TELEMETRY EQUATIONS...
                  </div>
                </div>
              )}

              {errorMessage && (
                <p className="comparer-error-text-display">{errorMessage}</p>
              )}

              {!isLoading && !errorMessage && hasLoaded && (
                <div className="table-responsive-scroller">
                  <h2 className="comparer-results-heading">{serverMessage}</h2>

                  {/* 📊 RESPONSIVE SPACED SUMMARY TAGS ROW */}
                  <div className="metrics-tags-container">
                    <div className="metric-tag tag-total">
                      <span>Total</span>
                      <strong>{metrics.total}</strong>
                    </div>
                    <div className="metric-tag tag-males">
                      <span>Males</span>
                      <strong>{metrics.males}</strong>
                    </div>
                    <div className="metric-tag tag-females">
                      <span>Females</span>
                      <strong>{metrics.females}</strong>
                    </div>
                    {metrics.other > 0 && (
                      <div className="metric-tag tag-other">
                        <span>Unspecified</span>
                        <strong>{metrics.other}</strong>
                      </div>
                    )}
                  </div>

                  {filteredAbsentees.length > 0 ? (
                    <>
                      <table className="modern-telemetry-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Gender</th>
                            <th>Status State</th>
                            <th>Phone / Contact Info</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAbsentees.map((person, idx) => (
                            <tr key={person._id || idx}>
                              <td
                                data-label="Name"
                                style={{ fontWeight: "600", color: "#ffffff" }}
                              >
                                {person.name?.name || "—"}
                              </td>
                              <td data-label="Gender">
                                {person.name?.gender === "M"
                                  ? "Male"
                                  : person.name?.gender === "F"
                                    ? "Female"
                                    : "—"}
                              </td>
                              <td data-label="Status State">
                                <span
                                  className={`comparer-badge ${String(
                                    person.status,
                                  ).toLowerCase()}`}
                                >
                                  {person.status || "—"}
                                </span>
                              </td>
                              <td
                                data-label="Phone"
                                style={{ fontFamily: "monospace" }}
                              >
                                {person.name?.contact || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="records-count-meta-tag">
                        Total records rendered inside stream query:{" "}
                        <span>{filteredAbsentees.length}</span>
                      </div>
                    </>
                  ) : (
                    <div className="comparer-empty-feedback">
                      No list member logs entries discovered for this comparison
                      criteria.
                    </div>
                  )}
                </div>
              )}

              {!isLoading && !hasLoaded && (
                <div className="comparer-empty-placeholder">
                  <p>
                    Please enter dual tracking timestamp dates and conditional
                    query states parameters above to cross-reference analytics
                    ledger lines.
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
