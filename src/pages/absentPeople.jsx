import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/people.css";
import { baseApi } from "../utils/shared";

export default function AbsentPeople() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  // Safe fallback parsing for saved user session
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  // Component state
  const [absentList, setAbsentList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Persistent reference for search debounce timer
  const debounceTimer = useRef(null);

  // --- API FETCH FUNCTION ---
  const loadAbsentPeople = useCallback(
    async (page = 1, search = "") => {
      setIsLoading(true);
      try {
        const limit = 10;
        const response = await fetch(
          `${baseApi}api/Absents?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const result = await response.json();

        if (response.ok && result) {
          setAbsentList(result.data || []);
          setCurrentPage(result.page || 1);
          setTotalPages(result.totalPages || 1);
        }
      } catch (err) {
        console.error("Error fetching absent people:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  // Check auth on mount
  useEffect(() => {
    if (!token || !user) {
      alert("Not authorized!");
      navigate("/login");
      return;
    }
    loadAbsentPeople(1, "");
  }, [token, user, navigate, loadAbsentPeople]);

  // Handle live search input with debouncing
  const handleSearchInput = (e) => {
    const term = e.target.value;
    setSearchQuery(term);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(() => {
      setCurrentPage(1);
      loadAbsentPeople(1, term.trim());
    }, 300);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      loadAbsentPeople(currentPage - 1, searchQuery);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      loadAbsentPeople(currentPage + 1, searchQuery);
    }
  };

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="absent-panel-container">
          {/* Controls Search panel */}
          <section className="absent-controls-card">
            <h2>📋 Absent People</h2>
            <div className="absent-search-field-well">
              <input
                type="text"
                id="searchInputonAbsent"
                placeholder="🔍 Search absent members..."
                className="absent-search-input"
                value={searchQuery}
                onChange={handleSearchInput}
              />
            </div>
          </section>

          {/* List display section */}
          <section className="absent-list-card">
            {isLoading ? (
              <div className="absent-inline-loader">
                <span className="absent-spinner"></span>
                <p>Loading absent members...</p>
              </div>
            ) : (
              <>
                {absentList.length > 0 ? (
                  <ul id="absentList" className="absent-interactive-feed-list">
                    {absentList.map((person, idx) => (
                      <li key={person._id || idx} className="absent-feed-item">
                        <div className="absent-person-profile">
                          <span className="absent-person-name">
                            {person.name}
                          </span>
                          <span className="absent-person-dept">
                            {person.department || "General"}
                          </span>
                        </div>
                        <span className="absent-person-contact">
                          {person.contact || "No Contact"}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="absent-empty-feedback">
                    No absent members found matching your search.
                  </div>
                )}

                {/* Pagination Controls */}
                <div id="paginationControls" className="absent-pagination-bar">
                  <button
                    id="prevBtn"
                    onClick={handlePrevPage}
                    disabled={currentPage <= 1 || isLoading}
                    className="btn-pagination-nav"
                  >
                    ❮ Previous
                  </button>
                  <span id="pageInfo" className="pagination-page-label">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    id="nextBtn"
                    onClick={handleNextPage}
                    disabled={currentPage >= totalPages || isLoading}
                    className="btn-pagination-nav"
                  >
                    Next ❯
                  </button>
                </div>
              </>
            )}
          </section>
        </main>
      </div>

      <Footer />
    </div>
  );
}
