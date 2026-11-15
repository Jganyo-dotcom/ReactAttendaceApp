import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import "../styles/t4.css";
import "../styles/adminEmail.css";
import { baseApi } from "../utils/shared";
import toast from "react-hot-toast";

const DEFAULT_SEGMENTS = [
  { id: 1, title: "School of the Word", notes: "" },
  { id: 2, title: "Prayers", notes: "" },
  { id: 3, title: "Praise and Worship", notes: "" },
  { id: 4, title: "Sermon", notes: "" },
  { id: 5, title: "End of Service", notes: "" },
];

export default function AdminEmailReport() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));
  const [sessionId] = useState(() => localStorage.getItem("sessionId"));

  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default" };
    }
  });

  // Editable Email Subject Header
  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const [emailSubject, setEmailSubject] = useState(
    `Service Report & Attendance Summary - ${todayFormatted}`
  );

  // Autofilled rows (resets to DEFAULT_SEGMENTS on page refresh)
  const [segments, setSegments] = useState(DEFAULT_SEGMENTS);
  const [isSending, setIsSending] = useState(false);

  // Dynamic feedback overlay (matches your MarkAttendance pattern)
  const [overlayFeedback, setOverlayFeedback] = useState({
    visible: false,
    success: true,
    text: "",
  });

  const triggerStatusFeedback = (success, text) => {
    setOverlayFeedback({ visible: true, success, text });
    setTimeout(() => {
      setOverlayFeedback({ visible: false, success: true, text: "" });
    }, 2200);
  };

  // Auth protection on mount
  useEffect(() => {
    if (!token || !user) {
      toast.error("Not authorized!");
      navigate("/login");
    }
  }, [token, user, navigate]);

  // Update either the left input (title) or right input (notes)
  const handleSegmentChange = (id, field, value) => {
    setSegments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Remove a row using the recycle bin button
  const handleDeleteSegment = (id) => {
    setSegments((prev) => prev.filter((item) => item.id !== id));
    toast("Row removed", { icon: "🗑️" });
  };

  // Add an extra custom row if needed
  const handleAddSegment = () => {
    setSegments((prev) => [
      ...prev,
      { id: Date.now(), title: "", notes: "" },
    ]);
  };

  // Reset back to default 5 rows manually without refreshing
  const handleResetDefaults = () => {
    setSegments(DEFAULT_SEGMENTS);
    toast.success("Default segments restored");
  };

  // Submit email to admins
  const handleSendEmail = async (e) => {
    e.preventDefault();

    if (!emailSubject.trim()) {
      toast.error("Please enter an email subject header.");
      return;
    }

    // Filter out completely empty rows
    const validSegments = segments.filter(
      (s) => s.title.trim() !== "" || s.notes.trim() !== ""
    );

    if (validSegments.length === 0) {
      toast.error("Please keep at least one service note before sending.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to dispatch this report email to all Admins?"
      )
    ) {
      return;
    }

    setIsSending(true);
    try {
      // Update endpoint path if your backend route differs
      const res = await fetch(`${baseApi}api/send-admin-report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: emailSubject.trim(),
          sessionId,
          segments: validSegments.map(({ title, notes }) => ({
            title: title.trim(),
            notes: notes.trim(),
          })),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        triggerStatusFeedback(
          true,
          data.message || "Admin report email dispatched!"
        );
        toast.success("Email sent to admins!");
      } else {
        triggerStatusFeedback(
          false,
          data.message || "Failed to dispatch admin email."
        );
        toast.error(data.message || "Error sending email");
      }
    } catch (err) {
      console.error("Admin email error:", err);
      triggerStatusFeedback(false, "Network error sending admin report.");
      toast.error("Network error sending email.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="attendance-marking-scaffold">
          {/* HEADER & EDITABLE SUBJECT CARD */}
          <section className="marking-controls-card">
            <div className="email-header-top-row">
              <h2>📧 Admin Service Report Dispatch</h2>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="btn-refresh-marking"
                title="Restore default fields"
              >
                ↺ Reset Fields
              </button>
            </div>

            <div className="email-subject-group">
              <label htmlFor="emailSubjectInput" className="email-field-label">
                Email Subject Header (Editable)
              </label>
              <input
                id="emailSubjectInput"
                type="text"
                className="marking-search-box email-subject-input"
                placeholder="Enter email subject line..."
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
              />
            </div>
          </section>

          {/* DYNAMIC SIDE-BY-SIDE NOTES BUILDER */}
          <form onSubmit={handleSendEmail} className="marking-list-card">
            <div className="segments-header-bar">
              <span className="segments-col-title">Service Segment</span>
              <span className="segments-col-notes">Report Notes / Details</span>
              <span className="segments-col-action">Action</span>
            </div>

            {segments.length === 0 ? (
              <div className="empty-segments-box">
                <p>No service segments listed. Refresh page or add a row.</p>
              </div>
            ) : (
              <div className="segments-rows-container">
                {segments.map((item) => (
                  <div key={item.id} className="segment-input-row">
                    {/* Left Input: Editable Autofilled Segment Title */}
                    <input
                      type="text"
                      className="segment-title-input"
                      placeholder="Segment Name (e.g. Sermon)"
                      value={item.title}
                      onChange={(e) =>
                        handleSegmentChange(item.id, "title", e.target.value)
                      }
                    />

                    {/* Right Input: Editable Segment Notes */}
                    <input
                      type="text"
                      className="segment-notes-input"
                      placeholder={`Enter ${item.title || "segment"} notes or remarks...`}
                      value={item.notes}
                      onChange={(e) =>
                        handleSegmentChange(item.id, "notes", e.target.value)
                      }
                    />

                    {/* Recycle Bin Delete Button */}
                    <button
                      type="button"
                      className="btn-recycle-bin"
                      onClick={() => handleDeleteSegment(item.id)}
                      title="Delete this row"
                      aria-label={`Delete ${item.title}`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* ADD ROW & SEND BUTTON BAR */}
            <div className="email-footer-actions">
              <button
                type="button"
                onClick={handleAddSegment}
                className="btn-add-segment"
              >
                + Add Custom Row
              </button>

              <button
                type="submit"
                disabled={isSending}
                className="btn-send-admin-email"
              >
                {isSending ? "Sending Report..." : "🚀 Send Report to Admins"}
              </button>
            </div>
          </form>

          {/* LIVE EMAIL PREVIEW CARD */}
          <section className="marking-list-card email-preview-card">
            <h3 className="preview-heading">👁️ Live Email Preview</h3>
            <div className="email-preview-box">
              <p className="preview-subject-line">
                <strong>Subject:</strong> {emailSubject || "(No Subject)"}
              </p>
              <hr className="preview-divider" />
              {segments.map((seg) => (
                <div key={seg.id} className="preview-segment-item">
                  <strong>{seg.title || "Untitled Section"}:</strong>{" "}
                  <span>{seg.notes || "—"}</span>
                </div>
              ))}
            </div>
          </section>

          {/* FLASH OVERLAY MODAL (Matches MarkAttendance) */}
          {overlayFeedback.visible && (
            <div className="modal-backdrop-blur-overlay">
              <div
                className={`action-flash-circle-node ${
                  overlayFeedback.success ? "node-win" : "node-fail"
                }`}
              >
                <div className="animated-icon-wrapper">
                  {overlayFeedback.success ? (
                    <svg
                      className="animated-svg node-win"
                      viewBox="0 0 52 52"
                      style={{ background: "transparent" }}
                    >
                      <circle
                        className="svg-circle"
                        cx="26"
                        cy="26"
                        r="23"
                        fill="none"
                      />
                      <path
                        className="svg-check"
                        fill="none"
                        d="M14.1 27.2l7.1 7.2 16.7-16.8"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="animated-svg node-fail"
                      viewBox="0 0 52 52"
                      style={{ background: "transparent" }}
                    >
                      <circle
                        className="svg-circle"
                        cx="26"
                        cy="26"
                        r="23"
                        fill="none"
                      />
                      <path
                        className="svg-cross"
                        fill="none"
                        d="M16 16l20 20M36 16l-20 20"
                      />
                    </svg>
                  )}
                </div>
                <p className="feedback-status-text">{overlayFeedback.text}</p>
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}