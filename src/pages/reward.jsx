import React, { useState, useEffect, useRef } from "react";
import "../styles/reward.css";
import { baseApi } from "../utils/shared";

export default function RewardPage() {
  // Passkey & Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const inputRefs = useRef([]);

  // Read existing theme on mount
  useEffect(() => {
    const activeTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", activeTheme);
  }, []);

  // Dashboard Active Tab & Loading
  const [activeTab, setActiveTab] = useState("perfectTab");
  const [loading, setLoading] = useState(false);

  // Form States
  const [perfectFilters, setPerfectFilters] = useState({
    start: "",
    end: "",
    strict: true,
  });
  const [earlyFilters, setEarlyFilters] = useState({
    start: "",
    end: "",
    cutoff: "08:30 AM",
  });
  const [newbieFilters, setNewbieFilters] = useState({
    start: "",
    end: "",
  });

  // Table Data States
  const [perfectData, setPerfectData] = useState([]);
  const [earlyData, setEarlyData] = useState([]);
  const [newbieData, setNewbieData] = useState([]);

  // Handle Passkey Input logic
  const handlePinChange = async (index, value) => {
    if (isNaN(value)) return;

    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    setPinError("");

    // Auto-advance to next input field
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all 6 digits are entered
    const completedPin = newPin.join("");
    if (completedPin.length === 6) {
      const token = localStorage.getItem("token");
      try {
        const response = await fetch(`${baseApi}api/passkey/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ accessCode: completedPin }),
        });

        const data = await response.json();

        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setPinError(data.message || "Invalid Passkey. Please try again.");
          setPin(["", "", "", "", "", ""]);
          inputRefs.current[0]?.focus();
        }
      } catch (err) {
        console.error("Passkey verification error:", err);
        setPinError("Network error verifying passkey. Please try again.");
        setPin(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    }
  };

  const handlePinKeyDown = (index, e) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Helper fetch function
  const fetchData = async (url, setData) => {
    const token = localStorage.getItem("token");
    setLoading(true);
    try {
      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json();
      if (response.ok) {
        setData(result.top5 || []);
      } else {
        alert(result.message || "Failed fetching records.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error processing calculation query.");
    } finally {
      setLoading(false);
    }
  };

  // Form Submissions
  const handlePerfectSubmit = (e) => {
    e.preventDefault();
    const { start, end, strict } = perfectFilters;
    fetchData(
      `${baseApi}api/admin/rewards/perfect-attendance?startDate=${start}&endDate=${end}&strict=${strict}`,
      setPerfectData,
    );
  };

  const handleEarlySubmit = (e) => {
    e.preventDefault();
    const { start, end, cutoff } = earlyFilters;
    fetchData(
      `${baseApi}api/admin/rewards/early-birds?startDate=${start}&endDate=${end}&targetTime=${encodeURIComponent(cutoff)}`,
      setEarlyData,
    );
  };

  const handleNewbieSubmit = (e) => {
    e.preventDefault();
    const { start, end } = newbieFilters;
    fetchData(
      `${baseApi}api/admin/rewards/newbie-retention?startDate=${start}&endDate=${end}`,
      setNewbieData,
    );
  };

  return (
    <div className="dashboard-layout">
      {/* ==================== PASSKEY MODAL SECURITY GATE ==================== */}
      {!isAuthenticated && (
        <div className="passkey-overlay">
          <div className="passkey-card">
            <h2>Security Verification</h2>
            <p>Enter 6-digit access code to view rewards & leaderboards</p>
            <div className="passkey-inputs">
              {pin.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="password"
                  maxLength="1"
                  value={digit}
                  className="pin-digit"
                  onChange={(e) => handlePinChange(idx, e.target.value)}
                  onKeyDown={(e) => handlePinKeyDown(idx, e)}
                  autoFocus={idx === 0}
                />
              ))}
            </div>
            {pinError && <div className="passkey-error">{pinError}</div>}
          </div>
        </div>
      )}

      {/* ==================== MAIN CONTENT ==================== */}
      <main className="content-canvas">
        <header className="page-header">
          <div>
            <h1>Rewards & Leaderboards</h1>
            <p>Track attendance metrics, early arrivals, and new retention.</p>
          </div>
        </header>

        {/* Dynamic Navigation Tabs */}
        <nav className="tab-navigation-bar" role="tablist">
          <button
            className={`tab-trigger ${activeTab === "perfectTab" ? "active" : ""}`}
            onClick={() => setActiveTab("perfectTab")}
          >
            📋 Perfect Attendance
          </button>
          <button
            className={`tab-trigger ${activeTab === "earlyTab" ? "active" : ""}`}
            onClick={() => setActiveTab("earlyTab")}
          >
            🕒 Early Bird Track
          </button>
          <button
            className={`tab-trigger ${activeTab === "newbieTab" ? "active" : ""}`}
            onClick={() => setActiveTab("newbieTab")}
          >
            🌱 Newbie Retention
          </button>
        </nav>

        <div className="tab-panels-wrapper">
          {/* TAB 1: PERFECT ATTENDANCE */}
          {activeTab === "perfectTab" && (
            <section className="tab-panel active">
              <form onSubmit={handlePerfectSubmit} className="filter-form-grid">
                <div className="field-item">
                  <label>Start Date</label>
                  <input
                    type="date"
                    required
                    value={perfectFilters.start}
                    onChange={(e) =>
                      setPerfectFilters({
                        ...perfectFilters,
                        start: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field-item">
                  <label>End Date</label>
                  <input
                    type="date"
                    required
                    value={perfectFilters.end}
                    onChange={(e) =>
                      setPerfectFilters({
                        ...perfectFilters,
                        end: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field-item checkbox-field">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={perfectFilters.strict}
                      onChange={(e) =>
                        setPerfectFilters({
                          ...perfectFilters,
                          strict: e.target.checked,
                        })
                      }
                    />
                    <span className="switch-slider"></span>
                  </label>
                  <span className="field-label-text">
                    Strict Mode (100% Only)
                  </span>
                </div>
                <button type="submit" className="btn-execute">
                  Calculate Leaders
                </button>
              </form>

              <TableCard
                headers={["Rank", "Name", "Gender", "Phone", "Total Present"]}
                data={perfectData}
                keys={["rank", "name", "gender", "phone", "totalPresentCount"]}
              />
            </section>
          )}

          {/* TAB 2: EARLY BIRD TRACK */}
          {activeTab === "earlyTab" && (
            <section className="tab-panel active">
              <form onSubmit={handleEarlySubmit} className="filter-form-grid">
                <div className="field-item">
                  <label>Start Date</label>
                  <input
                    type="date"
                    required
                    value={earlyFilters.start}
                    onChange={(e) =>
                      setEarlyFilters({
                        ...earlyFilters,
                        start: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field-item">
                  <label>End Date</label>
                  <input
                    type="date"
                    required
                    value={earlyFilters.end}
                    onChange={(e) =>
                      setEarlyFilters({ ...earlyFilters, end: e.target.value })
                    }
                  />
                </div>
                <div className="field-item">
                  <label>Cutoff Time Target</label>
                  <input
                    type="text"
                    required
                    placeholder="08:30 AM"
                    value={earlyFilters.cutoff}
                    onChange={(e) =>
                      setEarlyFilters({
                        ...earlyFilters,
                        cutoff: e.target.value,
                      })
                    }
                  />
                </div>
                <button type="submit" className="btn-execute">
                  Evaluate Speed
                </button>
              </form>

              <TableCard
                headers={[
                  "Rank",
                  "Name",
                  "Gender",
                  "Phone",
                  "Early Days",
                  "Avg Margin",
                ]}
                data={earlyData}
                keys={[
                  "rank",
                  "name",
                  "gender",
                  "phone",
                  "earlyDaysCount",
                  "averageEarlyMinutes",
                ]}
              />
            </section>
          )}

          {/* TAB 3: NEWBIE RETENTION */}
          {activeTab === "newbieTab" && (
            <section className="tab-panel active">
              <form onSubmit={handleNewbieSubmit} className="filter-form-grid">
                <div className="field-item">
                  <label>Cohort Start Date</label>
                  <input
                    type="date"
                    required
                    value={newbieFilters.start}
                    onChange={(e) =>
                      setNewbieFilters({
                        ...newbieFilters,
                        start: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field-item">
                  <label>Cohort End Date</label>
                  <input
                    type="date"
                    required
                    value={newbieFilters.end}
                    onChange={(e) =>
                      setNewbieFilters({
                        ...newbieFilters,
                        end: e.target.value,
                      })
                    }
                  />
                </div>
                <button type="submit" className="btn-execute">
                  Process Retention
                </button>
              </form>

              <TableCard
                headers={["Rank", "Name", "Gender", "Phone", "Retention Score"]}
                data={newbieData}
                keys={["rank", "name", "gender", "phone", "retentionScore"]}
              />
            </section>
          )}
        </div>
      </main>

      {/* Dynamic Fullscreen Spinner */}
      {loading && (
        <div className="loader-overlay">
          <div className="loader-content-wrap">
            <div className="spinner"></div>
            <span className="loading-text">Analyzing Database metrics...</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Reusable Dynamic Table Sub-Component
function TableCard({ headers, data, keys }) {
  return (
    <div className="leaderboard-table-card">
      <table>
        <thead>
          <tr>
            {headers.map((head, idx) => (
              <th key={idx}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="empty-row-notice">
                No evaluation query run yet. Fill filters above.
              </td>
            </tr>
          ) : (
            data.map((row, rIdx) => (
              <tr key={rIdx}>
                {keys.map((k, cIdx) => (
                  <td key={cIdx}>{row[k] ?? "-"}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
