import React, { useState } from "react";
import "../styles/NewMembersHub.css";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";

function buildApiUrl(base, pathAndQuery) {
  const normalizedBase = (base || "").replace(/\/+$/, "");
  const normalizedPath = pathAndQuery.replace(/^\/+/, "");
  return normalizedBase
    ? `${normalizedBase}/${normalizedPath}`
    : `/${normalizedPath}`;
}

export default function NewMembersHub() {
  // --- NEW MEMBERS QUERY STATE ---
  const [memberSearchType, setMemberSearchType] = useState("full"); // "full" | "month" | "year"
  const [memberQueryDate, setMemberQueryDate] = useState("");
  const [memberQueryMonth, setMemberQueryMonth] = useState("");
  const [memberQueryYear, setMemberQueryYear] = useState("");
  const [membersList, setMembersList] = useState([]);
  const [hasSearchedMembers, setHasSearchedMembers] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  // --- VISITORS QUERY STATE ---
  const [visitorSearchType, setVisitorSearchType] = useState("full"); // "full" | "month" | "year"
  const [visitorQueryDate, setVisitorQueryDate] = useState("");
  const [visitorQueryMonth, setVisitorQueryMonth] = useState("");
  const [visitorQueryYear, setVisitorQueryYear] = useState("");
  const [visitorsList, setVisitorsList] = useState([]);
  const [hasSearchedVisitors, setHasSearchedVisitors] = useState(false);
  const [visitorError, setVisitorError] = useState("");
  const [isLoadingVisitors, setIsLoadingVisitors] = useState(false);

  const isAnyLoading = isLoadingMembers || isLoadingVisitors;

  // --- LEAVE ROUTE HANDLER ---
  const handlePageNavigation = (e) => {
    const destinationPage = e.target.value;
    if (destinationPage) {
      window.location.href = `/${destinationPage}`;
    }
  };

  // --- NEW MEMBERS QUERY DISPATCHER ---
  const handleMemberSearchSubmit = async () => {
    setMemberError("");
    let valuePayload = "";

    if (memberSearchType === "full") {
      if (!memberQueryDate) {
        setMemberError("Please specify a calendar day.");
        return;
      }
      valuePayload = memberQueryDate;
    } else if (memberSearchType === "month") {
      if (!memberQueryMonth) {
        setMemberError("Please pick a calendar month target.");
        return;
      }
      valuePayload = memberQueryMonth;
    } else if (memberSearchType === "year") {
      if (!memberQueryYear) {
        setMemberError("Please specify a numeric search year.");
        return;
      }
      valuePayload = memberQueryYear;
    }

    const endpointUrl = buildApiUrl(
      baseApi,
      `api/admin/newbies?type=${encodeURIComponent(memberSearchType)}&value=${encodeURIComponent(valuePayload)}`,
    );

    setIsLoadingMembers(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(endpointUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setMemberError(data.message || "Failed running new members lookup.");
        return;
      }

      setMembersList(data.newMembers || []);
      setHasSearchedMembers(true);
    } catch (err) {
      console.error(err);
      setMemberError("Network error while fetching new members.");
    } finally {
      setIsLoadingMembers(false);
    }
  };

  // --- VISITORS QUERY DISPATCHER ---
  const handleVisitorSearchSubmit = async () => {
    setVisitorError("");
    let valuePayload = "";

    if (visitorSearchType === "full") {
      if (!visitorQueryDate) {
        setVisitorError("Please specify a calendar day for visitors.");
        return;
      }
      valuePayload = visitorQueryDate;
    } else if (visitorSearchType === "month") {
      if (!visitorQueryMonth) {
        setVisitorError("Please pick a calendar month for visitors.");
        return;
      }
      valuePayload = visitorQueryMonth;
    } else if (visitorSearchType === "year") {
      if (!visitorQueryYear) {
        setVisitorError("Please specify a numeric search year for visitors.");
        return;
      }
      valuePayload = visitorQueryYear;
    }

    const endpointUrl = buildApiUrl(
      baseApi,
      `api/admin/visitors?type=${encodeURIComponent(visitorSearchType)}&value=${encodeURIComponent(valuePayload)}`,
    );

    setIsLoadingVisitors(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(endpointUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setVisitorError(data.message || "Failed running visitors lookup.");
        return;
      }

      setVisitorsList(data.visitors || data.newVisitors || []);
      setHasSearchedVisitors(true);
    } catch (err) {
      console.error(err);
      setVisitorError("Network error while fetching visitors.");
    } finally {
      setIsLoadingVisitors(false);
    }
  };

  return (
    <>
      <div className="hub-page-root">
        <main className="grid">
          {/* Navigation Selector Row */}
          <section className="full-width-section">
            <div className="page-navigation-group">
              <label
                htmlFor="pageRotator"
                style={{ fontWeight: "bold", fontSize: "14px" }}
              >
                📄 Go to Page:
              </label>
              <select
                id="pageRotator"
                className="page-selector"
                value="newbies.html"
                onChange={handlePageNavigation}
              >
                <option value="landingPage.html">Dashboard Overview</option>
                <option value="newbies.html">
                  Page 1: New Member Analytics
                </option>
                <option value="attendance.html">
                  Page 2: Attendance Registry
                </option>
                <option value="departments.html">
                  Page 3: Department Management
                </option>
                <option value="users.html">Page 4: Admin Accounts</option>
                <option value="settings.html">Page 5: System Settings</option>
              </select>
            </div>
          </section>

          {/* =========================================================
              1. NEW MEMBERS SEARCH & RESULTS
          ========================================================= */}
          <section>
            <h2>🔍 Cross-Check New Members</h2>
            <div className="form-card">
              <div className="search-controls">
                <div className="radio-group">
                  <label
                    className={`radio-label ${
                      memberSearchType === "full" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="memberSearchType"
                      value="full"
                      checked={memberSearchType === "full"}
                      onChange={(e) => setMemberSearchType(e.target.value)}
                    />
                    Full Date
                  </label>
                  <label
                    className={`radio-label ${
                      memberSearchType === "month" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="memberSearchType"
                      value="month"
                      checked={memberSearchType === "month"}
                      onChange={(e) => setMemberSearchType(e.target.value)}
                    />
                    By Month
                  </label>
                  <label
                    className={`radio-label ${
                      memberSearchType === "year" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="memberSearchType"
                      value="year"
                      checked={memberSearchType === "year"}
                      onChange={(e) => setMemberSearchType(e.target.value)}
                    />
                    By Year
                  </label>
                </div>

                <div className="dynamic-input-container">
                  {memberSearchType === "full" && (
                    <div className="form-group">
                      <input
                        type="date"
                        value={memberQueryDate}
                        onChange={(e) => setMemberQueryDate(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {memberSearchType === "month" && (
                    <div className="form-group">
                      <input
                        type="month"
                        value={memberQueryMonth}
                        onChange={(e) => setMemberQueryMonth(e.target.value)}
                      />
                    </div>
                  )}

                  {memberSearchType === "year" && (
                    <div className="form-group">
                      <input
                        type="number"
                        placeholder="e.g., 2026"
                        min="2000"
                        max="2100"
                        value={memberQueryYear}
                        onChange={(e) => setMemberQueryYear(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleMemberSearchSubmit}
                  disabled={isLoadingMembers}
                >
                  {isLoadingMembers ? "Searching..." : "Run Member Query"}
                </button>
              </div>
              {memberError && (
                <p className="field-error-text" role="alert">
                  {memberError}
                </p>
              )}
            </div>
          </section>

          <section className="full-width-section">
            <h2>
              📊 New Members Summary (<span>{membersList.length}</span> found)
            </h2>
            <div className="results-table-card">
              <table>
                <thead>
                  <tr>
                    <th>Count</th>
                    <th>Full Name</th>
                    <th>Department</th>
                    <th>Gender</th>
                    <th>Level</th>
                    <th>Contact/Email</th>
                    <th>Date Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {membersList.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="empty-state-cell">
                        {hasSearchedMembers
                          ? "No matching member records located for this selection window."
                          : "No member records loaded. Select parameters and search above."}
                      </td>
                    </tr>
                  ) : (
                    membersList.map((person, index) => (
                      <tr key={person.id || index}>
                        <td data-label="Count">
                          <strong>{person.count || index + 1}</strong>
                        </td>
                        <td data-label="Full Name">{person.name || "-"}</td>
                        <td data-label="Department">
                          <span className="badge-dept">
                            {person.department || "Unassigned"}
                          </span>
                        </td>
                        <td data-label="Gender">{person.gender || "-"}</td>
                        <td data-label="Level">{person.level || "-"}</td>
                        <td data-label="Contact/Email">
                          {person.contact || "-"}
                        </td>
                        <td data-label="Date Joined">
                          {person.dateJoined
                            ? person.dateJoined.substring(0, 10)
                            : "N/A"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* =========================================================
              2. VISITORS SEARCH & RESULTS
          ========================================================= */}
          <section>
            <h2>🧳 Cross-Check Visitors</h2>
            <div className="form-card">
              <div className="search-controls">
                <div className="radio-group">
                  <label
                    className={`radio-label ${
                      visitorSearchType === "full" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitorSearchType"
                      value="full"
                      checked={visitorSearchType === "full"}
                      onChange={(e) => setVisitorSearchType(e.target.value)}
                    />
                    Full Date
                  </label>
                  <label
                    className={`radio-label ${
                      visitorSearchType === "month" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitorSearchType"
                      value="month"
                      checked={visitorSearchType === "month"}
                      onChange={(e) => setVisitorSearchType(e.target.value)}
                    />
                    By Month
                  </label>
                  <label
                    className={`radio-label ${
                      visitorSearchType === "year" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitorSearchType"
                      value="year"
                      checked={visitorSearchType === "year"}
                      onChange={(e) => setVisitorSearchType(e.target.value)}
                    />
                    By Year
                  </label>
                </div>

                <div className="dynamic-input-container">
                  {visitorSearchType === "full" && (
                    <div className="form-group">
                      <input
                        type="date"
                        value={visitorQueryDate}
                        onChange={(e) => setVisitorQueryDate(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {visitorSearchType === "month" && (
                    <div className="form-group">
                      <input
                        type="month"
                        value={visitorQueryMonth}
                        onChange={(e) => setVisitorQueryMonth(e.target.value)}
                      />
                    </div>
                  )}

                  {visitorSearchType === "year" && (
                    <div className="form-group">
                      <input
                        type="number"
                        placeholder="e.g., 2026"
                        min="2000"
                        max="2100"
                        value={visitorQueryYear}
                        onChange={(e) => setVisitorQueryYear(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleVisitorSearchSubmit}
                  disabled={isLoadingVisitors}
                >
                  {isLoadingVisitors ? "Searching..." : "Run Visitor Query"}
                </button>
              </div>
              {visitorError && (
                <p className="field-error-text" role="alert">
                  {visitorError}
                </p>
              )}
            </div>
          </section>

          <section className="full-width-section">
            <h2>
              📋 Visitors Summary (<span>{visitorsList.length}</span> found)
            </h2>
            <div className="results-table-card">
              <table>
                <thead>
                  <tr>
                    <th>Count</th>
                    <th>Full Name</th>
                    <th>Department / Purpose</th>
                    <th>Gender</th>
                    <th>Level</th>
                    <th>Contact/Email</th>
                    <th>Date Visited</th>
                  </tr>
                </thead>
                <tbody>
                  {visitorsList.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="empty-state-cell">
                        {hasSearchedVisitors
                          ? "No matching visitor records located for this selection window."
                          : "No visitor records loaded. Select parameters and search above."}
                      </td>
                    </tr>
                  ) : (
                    visitorsList.map((visitor, index) => (
                      <tr key={visitor.id || index}>
                        <td data-label="Count">
                          <strong>{visitor.count || index + 1}</strong>
                        </td>
                        <td data-label="Full Name">{visitor.name || "-"}</td>
                        <td data-label="Department / Purpose">
                          <span className="badge-dept">
                            {visitor.department || visitor.purpose || "General"}
                          </span>
                        </td>
                        <td data-label="Gender">{visitor.gender || "-"}</td>
                        <td data-label="Level">{visitor.level || "-"}</td>
                        <td data-label="Contact/Email">
                          {visitor.contact ||
                            visitor.email ||
                            visitor.phone ||
                            "-"}
                        </td>
                        <td data-label="Date Visited">
                          {visitor.dateVisited ||
                          visitor.dateJoined ||
                          visitor.createdAt
                            ? String(
                                visitor.dateVisited ||
                                  visitor.dateJoined ||
                                  visitor.createdAt,
                              ).substring(0, 10)
                            : "N/A"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        {/* Global CSS Loader Overlay */}
        {isAnyLoading && (
          <div className="loader-overlay-fixed active">
            <div className="loader-container">
              <div className="spinner-neon"></div>
              <p className="loading-text">Processing Request...</p>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}
