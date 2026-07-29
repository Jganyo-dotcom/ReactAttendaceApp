import React, { useState, useEffect } from "react";
import "../styles/NewMembersHub.css";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";

export default function NewMembersHub() {
  // --- STATE ---
  const [searchType, setSearchType] = useState("full"); // "full" | "month" | "year"
  const [queryDate, setQueryDate] = useState("");
  const [queryMonth, setQueryMonth] = useState("");
  const [queryYear, setQueryYear] = useState("");

  const [membersList, setMembersList] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // --- LEAVE ROUTE HANDLER ---
  const handlePageNavigation = (e) => {
    const destinationPage = e.target.value;
    if (destinationPage) {
      window.location.href = `/${destinationPage}`;
    }
  };

  // --- CORE DATABASE QUERY DISPATCHER ---
  const handleSearchSubmit = async () => {
    let valuePayload = "";

    if (searchType === "full") {
      if (!queryDate) return alert("Please specify a calendar day.");
      valuePayload = queryDate;
    } else if (searchType === "month") {
      if (!queryMonth) return alert("Please pick a calendar month target.");
      valuePayload = queryMonth;
    } else if (searchType === "year") {
      if (!queryYear) return alert("Please specify a numeric search year.");
      valuePayload = queryYear;
    }

    const endpointUrl = `${baseApi}api/admin/newbies?type=${searchType}&value=${valuePayload}`;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(endpointUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      setIsLoading(false);

      if (!res.ok) {
        alert(data.message || "Failed running database lookup routing matrix.");
        return;
      }

      setMembersList(data.newMembers || []);
      setHasSearched(true);
    } catch (err) {
      setIsLoading(false);
      console.error(err);
      alert("Network exception error checking data strings.");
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

          {/* Search Parameter Card Block */}
          <section>
            <h2>🔍 Cross-Check Records</h2>
            <div className="form-card">
              <div className="search-controls">
                <div className="radio-group">
                  <label
                    className={`radio-label ${
                      searchType === "full" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="searchType"
                      value="full"
                      checked={searchType === "full"}
                      onChange={(e) => setSearchType(e.target.value)}
                    />
                    Full Date
                  </label>
                  <label
                    className={`radio-label ${
                      searchType === "month" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="searchType"
                      value="month"
                      checked={searchType === "month"}
                      onChange={(e) => setSearchType(e.target.value)}
                    />
                    By Month
                  </label>
                  <label
                    className={`radio-label ${
                      searchType === "year" ? "is-selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="searchType"
                      value="year"
                      checked={searchType === "year"}
                      onChange={(e) => setSearchType(e.target.value)}
                    />
                    By Year
                  </label>
                </div>

                {/* Context-Swapping Search Inputs Block */}
                <div className="dynamic-input-container">
                  {searchType === "full" && (
                    <div className="form-group">
                      <input
                        type="date"
                        value={queryDate}
                        onChange={(e) => setQueryDate(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {searchType === "month" && (
                    <div className="form-group">
                      <input
                        type="month"
                        value={queryMonth}
                        onChange={(e) => setQueryMonth(e.target.value)}
                      />
                    </div>
                  )}

                  {searchType === "year" && (
                    <div className="form-group">
                      <input
                        type="number"
                        placeholder="e.g., 2026"
                        min="2000"
                        max="2100"
                        value={queryYear}
                        onChange={(e) => setQueryYear(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSearchSubmit}
                >
                  Run Query Search
                </button>
              </div>
            </div>
          </section>

          {/* Data Presentation Table Section */}
          <section className="full-width-section">
            <h2>
              📊 Results Summary (<span>{membersList.length}</span> found)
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
                        {hasSearched
                          ? "No matching records located for this selection window."
                          : "No records loaded. Select parameters and search above."}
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
        </main>

        {/* Global CSS Loader Overlay */}
        {isLoading && (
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
