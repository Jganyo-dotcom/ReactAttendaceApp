import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import Footer from "../components/footer";
import "../styles/database.css";
import { baseApi } from "../utils/shared";

const DEPARTMENTS = [
  { value: "Counselling", label: "Counselling" },
  { value: "Prayer", label: "Prayer" },
  { value: "Divine Ex", label: "Divine Ex" },
  { value: "Ushering", label: "Ushering" },
  { value: "Technical", label: "Technical" },
  { value: "Welfare", label: "Welfare" },
  { value: "Media", label: "Media" },
  { value: "Music", label: "Music" },
  { value: "Outreach", label: "Outreach" },
  { value: "School of the word", label: "School of The Word" },
  { value: "Protocol", label: "Protocol" },
  { value: "Instrumentalist", label: "Instrumentalist" },
  { value: "DODept", label: "Digital Operations Department" },
];

const LEVELS = [
  { value: "L 100", label: "L 100" },
  { value: "L 200", label: "L 200" },
  { value: "L 300", label: "L 300" },
  { value: "L 400", label: "L 400" },
  { value: "5th year", label: "5th year" },
  { value: "6th year", label: "6th year" },
  { value: "Masters", label: "Masters" },
];

export default function DatabasePage() {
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

  // Telemetry Metric Stats State Stores
  const [stats, setStats] = useState({ total: 0, females: 0, males: 0 });
  const [staffList, setStaffList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  // Active Modal Tracker & Selected Person
  const [activeModal, setActiveModal] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);

  // Modal Form States
  const [updateForm, setUpdateForm] = useState({
    id: "",
    name: "",
    department: "",
    level: "",
    contact: "",
    gender: "",
  });
  const [syncForm, setSyncForm] = useState({
    id: "",
    name: "",
    email: "",
    dob: "",
  });
  const [reportForm, setReportForm] = useState({
    date: "",
    reportData: null,
    isSearching: false,
  });

  // --- 1. CORE DATA FETCH PIPELINE ---
  const loadAttendance = useCallback(
    async (page = 1, search = "") => {
      setIsLoading(true);
      try {
        const limit = 60;
        const queryParam = search
          ? `&search=${encodeURIComponent(search)}`
          : "";
        const res = await fetch(
          `${baseApi}api/get-all?page=${page}&limit=${limit}${queryParam}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!res.ok) {
          throw new Error(`Server status: ${res.status}`);
        }

        const data = await res.json();

        setStats({
          total: data.total || 0,
          females: data.females || 0,
          males: data.males || 0,
        });

        setStaffList(data.staff || (Array.isArray(data) ? data : []));
        setCurrentPage(data.page || page);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error("Error loading attendance records:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  // --- LIVE SEARCH DEBOUNCE EFFECT ---
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadAttendance(currentPage, searchQuery.trim());
    }, 350);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, currentPage, loadAttendance]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setSearchQuery("");
    setCurrentPage(1);
  };

  // --- 2. DELETE RECORD INTERACTION MECHANICS ---
  const handleDeleteUser = async (id, name) => {
    if (!token) return;
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${name}?`,
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${baseApi}api/admin/delete/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to delete user record.");
        return;
      }
      alert(data.message || "Profile record deleted successfully.");
      loadAttendance(currentPage, searchQuery);
    } catch (err) {
      console.error("Delete user error:", err);
      alert("Network communication error occurred!");
    }
  };

  // --- 3. MODAL DISPATCHERS & FORM CAPTURING PIPELINES ---
  const openUpdateModal = (person) => {
    setUpdateForm({
      id: person._id,
      name: person.name || "",
      department: person.department || "",
      level: person.level || "",
      contact: person.contact || "",
      gender: person.gender || "",
    });
    setActiveModal("update");
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setIsFormSubmitting(true);

    const updatedUser = {
      name: updateForm.name,
      department: updateForm.department,
      gender: updateForm.gender,
    };

    if (updateForm.contact.trim().length > 0) {
      updatedUser.contact = updateForm.contact.trim();
    }

    if (user?.org !== "Teens") {
      updatedUser.level = updateForm.level;
    }

    try {
      const res = await fetch(`${baseApi}api/admin/update/${updateForm.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedUser),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to modify person profile values.");
      } else {
        alert(data.message || "User profile updated successfully!");
        setActiveModal(null);
        loadAttendance(currentPage, searchQuery);
      }
    } catch (err) {
      console.error("Update error:", err);
      alert("Network error updating records!");
    } finally {
      setIsFormSubmitting(false);
    }
  };

  const openSyncModal = (person) => {
    setSyncForm({
      id: person._id,
      name: person.name || "",
      email: person.email || "",
      dob: person.dob ? person.dob.split("T")[0] : "",
    });
    setActiveModal("sync");
  };

  const handleSyncSubmit = async (e) => {
    e.preventDefault();
    setIsFormSubmitting(true);
    try {
      const res = await fetch(`${baseApi}api/admin/sync/${syncForm.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: syncForm.email, dob: syncForm.dob }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Data synchronized successfully!");
        setActiveModal(null);
        loadAttendance(currentPage, searchQuery);
      } else {
        alert(data.message || "Sync rejected.");
      }
    } catch (err) {
      alert("Network error synchronizing components.");
    } finally {
      setIsFormSubmitting(false);
    }
  };

  const openReportModalInstance = (person) => {
    setSelectedPerson(person);
    setReportForm({ date: "", reportData: null, isSearching: false });
    setActiveModal("report");
  };

  const handleCheckReport = async (endpointType) => {
    if (!reportForm.date && endpointType === "single") {
      alert("Please select a target date first.");
      return;
    }
    setReportForm((prev) => ({ ...prev, isSearching: true, reportData: null }));
    try {
      const endpoint =
        endpointType === "single"
          ? `api/personal-report/${selectedPerson._id}?date=${reportForm.date}`
          : `api/personal-report-history/${selectedPerson._id}?date=${reportForm.date}`;

      const res = await fetch(`${baseApi}${endpoint}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setReportForm((prev) => ({
        ...prev,
        reportData: data,
      }));
    } catch (e) {
      setReportForm((prev) => ({
        ...prev,
        reportData: { error: "Failed to gather attendance records." },
      }));
    } finally {
      setReportForm((prev) => ({ ...prev, isSearching: false }));
    }
  };

  const openQrModalInstance = (person) => {
    setSelectedPerson(person);
    setActiveModal("qr");
  };

  // Helper function to render formatted attendance results
  const renderReportResults = () => {
    const data = reportForm.reportData;

    if (!data) return null;

    if (data.error) {
      return <div className="report-alert-card error">⚠️ {data.error}</div>;
    }

    // Handles Full History array output
    if (Array.isArray(data.records)) {
      if (data.records.length === 0) {
        return (
          <div className="report-alert-card info">
            No attendance records found for this period.
          </div>
        );
      }

      return (
        <div className="report-history-container">
          <h4 className="report-subtitle">
            Attendance Log ({data.records.length} Entries)
          </h4>
          <div className="report-list-scroll">
            {data.records.map((rec) => {
              const isPresent = rec.status === "P";
              const formattedDate = rec.date
                ? new Date(rec.date).toLocaleDateString("en-US", {
                    weekday: "short",
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "N/A";

              return (
                <div key={rec._id} className="report-item-card">
                  <div className="report-item-date">
                    <span>📅</span> {formattedDate}
                  </div>
                  <div className="report-item-status-wrapper">
                    {isPresent ? (
                      <span className="status-badge present-badge">
                        <span className="animated-icon check-icon">✓</span>{" "}
                        Present
                      </span>
                    ) : (
                      <span className="status-badge absent-badge">
                        <span className="animated-icon cross-icon">✕</span>{" "}
                        Absent
                      </span>
                    )}
                  </div>
                  {rec.isNewMember && (
                    <span className="meta-badge new-member">New Member</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Handles Single Day summary object response
    return (
      <div className="report-single-summary">
        {data.summary || data.message ? (
          <div className="report-alert-card success">
            📌 {data.summary || data.message}
          </div>
        ) : (
          <div className="report-alert-card info">{JSON.stringify(data)}</div>
        )}
      </div>
    );
  };

  return (
    <div className="dashboard-view-wrapper">
      {/* Inline styles for modal animation badges & report elements */}
      <style>{`
        .report-history-container {
          margin-top: 15px;
          text-align: left;
        }
        .report-subtitle {
          color: #94a3b8;
          font-size: 0.85rem;
          margin-bottom: 10px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .report-list-scroll {
          max-height: 220px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-right: 4px;
        }
        .report-item-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #090d16;
          padding: 10px 14px;
          border-radius: 6px;
          border: 1px solid #1e293b;
        }
        .report-item-date {
          font-size: 0.9rem;
          color: #e2e8f0;
          font-weight: 500;
        }
        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.82rem;
          font-weight: 600;
        }
        .present-badge {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
          border: 1px solid rgba(16, 185, 129, 0.4);
        }
        .absent-badge {
          background: rgba(244, 63, 94, 0.15);
          color: #f43f5e;
          border: 1px solid rgba(244, 63, 94, 0.4);
        }
        .animated-icon {
          display: inline-block;
          font-weight: 900;
          animation: badgePop 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .meta-badge {
          font-size: 0.72rem;
          background: #3b82f6;
          color: #ffffff;
          padding: 2px 6px;
          border-radius: 4px;
        }
        .report-alert-card {
          padding: 12px;
          border-radius: 6px;
          font-size: 0.9rem;
          margin-top: 10px;
          text-align: left;
        }
        .report-alert-card.error { background: rgba(244, 63, 94, 0.15); color: #f43f5e; }
        .report-alert-card.info { background: rgba(59, 130, 246, 0.15); color: #60a5fa; }
        .report-alert-card.success { background: rgba(16, 185, 129, 0.15); color: #34d399; }
        
        @keyframes badgePop {
          0% { transform: scale(0); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      <div className="dashboard-inner-scaffold">
        <main className="database-layout-panel">
          {/* Header Title Section Grid Block Metrics */}
          <div className="database-headline-banner">
            <h2 className="database-main-title">🗄️📊 Database</h2>

            <div className="stats-indicator-capsules">
              <div className="telemetry-card total-pill">
                <span className="card-label">Global Registry</span>
                <span className="card-count">{stats.total}</span>
              </div>
              <div className="telemetry-card female-pill">
                <span className="card-label">Females</span>
                <span className="card-count">{stats.females}</span>
              </div>
              <div className="telemetry-card male-pill">
                <span className="card-label">Males</span>
                <span className="card-count">{stats.males}</span>
              </div>
            </div>
          </div>

          {/* Action Filter Inputs */}
          <div className="attendance-controls-bar">
            <div style={{ display: "flex", flex: 1, gap: "12px" }}>
              <input
                type="text"
                id="searchInput"
                placeholder="Type to search registry live..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
            </div>
            <button
              type="button"
              className="btn-action-slate"
              onClick={handleRefresh}
            >
              Reset Search
            </button>
          </div>

          {/* Core Table */}
          {isLoading ? (
            <div className="loading-fallback">
              Searching database records...
            </div>
          ) : (
            <div className="table-responsive-viewport">
              {staffList.length > 0 ? (
                <table className="attendance-telemetry-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Gender</th>
                      <th>Department</th>
                      {user?.org !== "Teens" && <th>Level</th>}
                      <th>Contact</th>
                      <th style={{ textAlign: "center" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((person) => (
                      <tr key={person._id}>
                        <td
                          data-label="Name"
                          style={{ fontWeight: "600", color: "#ffffff" }}
                        >
                          {person.name || "—"}
                        </td>
                        <td data-label="Gender">
                          <span
                            className={`gender-badge ${String(
                              person.gender,
                            ).toLowerCase()}`}
                          >
                            {person.gender || "—"}
                          </span>
                        </td>
                        <td data-label="Department">
                          {person.department || "—"}
                        </td>

                        {user?.org !== "Teens" && (
                          <td data-label="Level">{person.level || "—"}</td>
                        )}

                        <td
                          data-label="Contact"
                          style={{ fontFamily: "monospace" }}
                        >
                          {person.contact || "—"}
                        </td>

                        <td data-label="Actions">
                          <div className="action-buttons-cluster">
                            <button
                              className="btn-action-blue"
                              onClick={() => openUpdateModal(person)}
                              title="Edit Member Profile"
                            >
                              📝 Update
                            </button>
                            <button
                              className="btn-action-amber"
                              onClick={() => openReportModalInstance(person)}
                              title="Check Attendance History"
                            >
                              📊 Report
                            </button>
                            <button
                              className="btn-action-emerald"
                              onClick={() => openSyncModal(person)}
                              title="Synchronize Account"
                            >
                              🔄 Sync
                            </button>
                            <button
                              className="btn-action-purple"
                              onClick={() => openQrModalInstance(person)}
                              title="Generate QR Code"
                            >
                              📷 QR
                            </button>
                            <button
                              className="btn-action-rose"
                              onClick={() =>
                                handleDeleteUser(person._id, person.name)
                              }
                              title="Delete Record"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="database-empty-prompt-text">
                  No records match your search criteria.
                </div>
              )}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination-controls-row">
              <button
                className="btn-pagination"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                ← Previous
              </button>

              <span className="pagination-status">
                Page {currentPage} of {totalPages}
              </span>

              <button
                className="btn-pagination"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                Next →
              </button>
            </div>
          )}

          {/* WINDOW A: Update Profile Modal */}
          {activeModal === "update" && (
            <div className="modal-backdrop-blur-overlay">
              <div className="modal-window-card">
                <span
                  className="close-corner-btn"
                  onClick={() => setActiveModal(null)}
                >
                  ×
                </span>
                <h3>Update Member Profile</h3>
                <form onSubmit={handleUpdateSubmit}>
                  <label>
                    Member ID
                    <input type="text" value={updateForm.id} disabled />
                  </label>
                  <label>
                    Full Name
                    <input
                      type="text"
                      value={updateForm.name}
                      onChange={(e) =>
                        setUpdateForm({ ...updateForm, name: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    Department
                    <select
                      value={updateForm.department}
                      onChange={(e) =>
                        setUpdateForm({
                          ...updateForm,
                          department: e.target.value,
                        })
                      }
                      required
                    >
                      <option value="">-- Choose Department --</option>
                      {DEPARTMENTS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {user?.org !== "Teens" && (
                    <label>
                      Level
                      <select
                        value={updateForm.level}
                        onChange={(e) =>
                          setUpdateForm({
                            ...updateForm,
                            level: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">-- Choose Level --</option>
                        {LEVELS.map((l) => (
                          <option key={l.value} value={l.value}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label>
                    Gender
                    <select
                      value={updateForm.gender}
                      onChange={(e) =>
                        setUpdateForm({ ...updateForm, gender: e.target.value })
                      }
                      required
                    >
                      <option value="">-- Select Gender --</option>
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                    </select>
                  </label>
                  <label>
                    Contact Number
                    <input
                      type="text"
                      value={updateForm.contact}
                      onChange={(e) =>
                        setUpdateForm({
                          ...updateForm,
                          contact: e.target.value,
                        })
                      }
                    />
                  </label>
                  <div className="modal-footer-action-row">
                    <button
                      type="submit"
                      className="btn-action-blue"
                      disabled={isFormSubmitting}
                    >
                      {isFormSubmitting ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* WINDOW B: Sync Modal */}
          {activeModal === "sync" && (
            <div className="modal-backdrop-blur-overlay">
              <div className="modal-window-card">
                <span
                  className="close-corner-btn"
                  onClick={() => setActiveModal(null)}
                >
                  ×
                </span>
                <h3>Synchronize Member Data</h3>
                <p>
                  Target Member: <strong>{syncForm.name}</strong>
                </p>
                <form onSubmit={handleSyncSubmit}>
                  <label>
                    Email Address
                    <input
                      type="email"
                      value={syncForm.email}
                      onChange={(e) =>
                        setSyncForm({ ...syncForm, email: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    Date of Birth
                    <input
                      type="date"
                      value={syncForm.dob}
                      onChange={(e) =>
                        setSyncForm({ ...syncForm, dob: e.target.value })
                      }
                      required
                    />
                  </label>
                  <div className="modal-footer-action-row">
                    <button
                      type="submit"
                      className="btn-action-emerald"
                      disabled={isFormSubmitting}
                    >
                      Execute Sync
                    </button>
                    <button
                      type="button"
                      className="btn-action-slate"
                      onClick={() => setActiveModal(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* WINDOW C: History Report Modal */}
          {activeModal === "report" && (
            <div className="modal-backdrop-blur-overlay">
              <div className="modal-window-card">
                <span
                  className="close-corner-btn"
                  onClick={() => setActiveModal(null)}
                >
                  ×
                </span>
                <h3>Attendance History</h3>
                <p>
                  Member: <strong>{selectedPerson?.name}</strong>
                </p>
                <label>
                  Filter Date (Optional for full history)
                  <input
                    type="date"
                    value={reportForm.date}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, date: e.target.value })
                    }
                  />
                </label>
                <div
                  className="modal-footer-action-row"
                  style={{ marginBottom: "15px" }}
                >
                  <button
                    className="btn-action-blue"
                    onClick={() => handleCheckReport("single")}
                  >
                    Check Single Date
                  </button>
                  <button
                    className="btn-action-slate"
                    onClick={() => handleCheckReport("full")}
                  >
                    View Full History
                  </button>
                </div>
                {reportForm.isSearching && (
                  <p>🔄 Loading attendance ledger...</p>
                )}

                {/* Structured UI rendering instead of raw JSON */}
                {renderReportResults()}

                <div
                  className="modal-footer-action-row"
                  style={{ marginTop: "15px" }}
                >
                  <button
                    className="btn-action-slate"
                    onClick={() => setActiveModal(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WINDOW D: QR Generator Modal */}
          {activeModal === "qr" && (
            <div className="modal-backdrop-blur-overlay">
              <div
                className="modal-window-card"
                style={{ textAlign: "center" }}
              >
                <span
                  className="close-corner-btn"
                  onClick={() => setActiveModal(null)}
                >
                  ×
                </span>
                <h3>Member QR Code</h3>
                <p style={{ marginBottom: "20px" }}>
                  Member: <strong>{selectedPerson?.name}</strong>
                </p>
                <div
                  style={{
                    display: "inline-block",
                    padding: "10px",
                    background: "#090d16",
                    borderRadius: "8px",
                  }}
                >
                  <QRCodeSVG
                    value={JSON.stringify({
                      id: selectedPerson?._id,
                      secureVerificationCode: "neural_sys_authenticated",
                    })}
                    size={220}
                    bgColor="#090d16"
                    fgColor="#22d3ee"
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <div
                  className="modal-footer-action-row"
                  style={{ marginTop: "20px" }}
                >
                  <button
                    className="btn-action-slate wide-btn"
                    onClick={() => setActiveModal(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
