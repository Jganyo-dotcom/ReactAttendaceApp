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

  // Telemetry Metric Stats State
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

  // Form States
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
    isNewMember: false,
    hasParentsInChurch: false,
  });
  const [reportForm, setReportForm] = useState({
    date: "",
    reportData: null,
    isSearching: false,
  });

  // --- Data Fetching ---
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

  // --- Operations ---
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

  // --- Modal Handlers ---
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
      isNewMember: person.isNewMember || false,
      hasParentsInChurch: person.isParentInChurch || false,
    });
    setActiveModal("sync");
  };

  const handleSyncSubmit = async (e) => {
    e.preventDefault();
    setIsFormSubmitting(true);
    try {
      const queryParams = new URLSearchParams({
        email: syncForm.email || "",
        dob: syncForm.dob || "",
        isNewMember: String(syncForm.isNewMember),
        isParentInChurch: String(syncForm.hasParentsInChurch),
      }).toString();

      const res = await fetch(
        `${baseApi}api/admin/update/${syncForm.id}/profile/dob?${queryParams}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email: syncForm.email,
            dob: syncForm.dob,
            isNewMember: syncForm.isNewMember,
            hasParentsInChurch: syncForm.hasParentsInChurch,
          }),
        },
      );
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

  const renderReportResults = () => {
    const data = reportForm.reportData;
    if (!data) return null;

    if (data.error) {
      return <div className="report-alert-card error">⚠️ {data.error}</div>;
    }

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
      <div className="dashboard-inner-scaffold">
        <main className="database-layout-panel">
          {/* Headline Stats Banner */}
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

          {/* Controls Bar */}
          <div className="attendance-controls-bar">
            <div className="search-input-container">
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

          {/* Registry Data Table */}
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
                      <th className="th-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((person) => (
                      <tr key={person._id}>
                        <td data-label="Name" className="cell-name">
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

                        <td data-label="Contact" className="cell-contact">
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

          {/* UPDATE PROFILE MODAL */}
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
                  <div className="modal-footer-action-row update-footer-actions">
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

          {/* SYNC MEMBER MODAL */}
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
                  Target Member ID: <strong>{syncForm.id}</strong>
                </p>
                <form onSubmit={handleSyncSubmit}>
                  <label>
                    Full Name
                    <input
                      type="text"
                      value={syncForm.name}
                      onChange={(e) =>
                        setSyncForm({ ...syncForm, name: e.target.value })
                      }
                      placeholder="Full Name"
                      required
                    />
                  </label>

                  <label>
                    Email Address
                    <input
                      type="email"
                      value={syncForm.email}
                      onChange={(e) =>
                        setSyncForm({ ...syncForm, email: e.target.value })
                      }
                      placeholder="Email Address"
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
                    />
                  </label>

                  <div className="toggle-row">
                    <span className="toggle-label-text">New Member Status</span>
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={syncForm.isNewMember}
                        onChange={(e) =>
                          setSyncForm({
                            ...syncForm,
                            isNewMember: e.target.checked,
                          })
                        }
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="toggle-row">
                    <span className="toggle-label-text">Parents in Church</span>
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={syncForm.hasParentsInChurch}
                        onChange={(e) =>
                          setSyncForm({
                            ...syncForm,
                            hasParentsInChurch: e.target.checked,
                          })
                        }
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="modal-footer-action-row sync-footer-actions">
                    <button
                      type="submit"
                      className="btn-action-emerald"
                      disabled={isFormSubmitting}
                    >
                      {isFormSubmitting ? "Syncing..." : "Execute Sync"}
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

          {/* ATTENDANCE REPORT MODAL */}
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

                <div className="modal-footer-action-row report-actions-top">
                  <button
                    type="button"
                    className="btn-action-amber"
                    onClick={() => handleCheckReport("single")}
                    disabled={reportForm.isSearching}
                  >
                    {reportForm.isSearching ? "Searching..." : "Check Date"}
                  </button>
                  <button
                    type="button"
                    className="btn-action-blue"
                    onClick={() => handleCheckReport("history")}
                    disabled={reportForm.isSearching}
                  >
                    {reportForm.isSearching ? "Searching..." : "Full History"}
                  </button>
                </div>

                {reportForm.isSearching && (
                  <p className="loading-ledger-text">
                    🔄 Loading attendance ledger...
                  </p>
                )}

                {renderReportResults()}

                <div className="modal-footer-action-row report-actions-bottom">
                  <button
                    type="button"
                    className="btn-action-slate"
                    onClick={() => setActiveModal(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* QR CODE MODAL */}
          {activeModal === "qr" && selectedPerson && (
            <div className="modal-backdrop-blur-overlay">
              <div className="modal-window-card qr-modal-card">
                <span
                  className="close-corner-btn"
                  onClick={() => setActiveModal(null)}
                >
                  ×
                </span>
                <h3>Member QR Code</h3>
                <p className="qr-member-label">
                  Member: <strong>{selectedPerson.name}</strong>
                </p>

                <div className="qr-code-wrapper">
                  <QRCodeSVG
                    value={JSON.stringify({
                      id: selectedPerson._id,
                      secureVerificationCode: "neural_sys_authenticated",
                    })}
                    size={220}
                    bgColor="#090d16"
                    fgColor="#22d3ee"
                    level="H"
                    includeMargin={true}
                  />
                </div>

                <div className="modal-footer-action-row qr-footer-actions">
                  <button
                    type="button"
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
