import React, { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";
import "../styles/BulkMessage.css";

function buildApiUrl(base, path) {
  const normalizedBase = (base || "").replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  return normalizedBase
    ? `${normalizedBase}/${normalizedPath}`
    : `/${normalizedPath}`;
}

export default function BulkMessagesAdmin() {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Detail modal (loaded by ID from backend)
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [isActing, setIsActing] = useState(false);

  const fetchMessages = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (channelFilter !== "all") params.append("channel", channelFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await fetch(
        buildApiUrl(baseApi, `api/admin/bulk-message?${params.toString()}`),
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to load messages.");
        return;
      }
      setMessages(data.messages || []);
    } catch (err) {
      console.error(err);
      toast.error("Network error loading bulk messages.");
    } finally {
      setIsLoading(false);
    }
  }, [token, statusFilter, channelFilter, searchQuery]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Fetch single message by ID
  const handleViewById = async (id) => {
    setIsLoadingDetail(true);
    setReviewNote("");
    try {
      const res = await fetch(
        buildApiUrl(baseApi, `api/admin/bulk-message/${id}`),
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to load message details.");
        return;
      }
      setSelectedMessage(data.bulkMessage);
    } catch (err) {
      console.error(err);
      toast.error("Network error loading message details.");
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Approve & Send (triggers Brevo for email or Arkesel for SMS)
  const handleApproveAndSend = async (id) => {
    setIsActing(true);
    try {
      const res = await fetch(
        buildApiUrl(baseApi, `api/admin/bulk-message/${id}/approve`),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ note: reviewNote.trim() || undefined }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to approve and send.");
        return;
      }
      toast.success(data.message || "Message approved and sent!");
      setSelectedMessage(data.bulkMessage);
      fetchMessages();
    } catch (err) {
      console.error(err);
      toast.error("Network error approving message.");
    } finally {
      setIsActing(false);
    }
  };

  // Decline / Reject Pending message
  const handleReject = async (id) => {
    setIsActing(true);
    try {
      const res = await fetch(
        buildApiUrl(baseApi, `api/admin/bulk-message/${id}/reject`),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: reviewNote.trim() || undefined }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to decline message.");
        return;
      }
      toast.success("Message declined.");
      setSelectedMessage(data.bulkMessage);
      fetchMessages();
    } catch (err) {
      console.error(err);
      toast.error("Network error declining message.");
    } finally {
      setIsActing(false);
    }
  };

  return (
    <div className="bulk-page-root">
      <main className="bulk-container" style={{ maxWidth: "1200px" }}>
        <header className="bulk-header">
          <div>
            <h1>🛡️ Bulk Messages Approval & Audit</h1>
            <p className="bulk-subtitle">
              Review pending Email (Brevo) and SMS (Arkesel) blasts, inspect who
              submitted or reviewed them, and approve to dispatch.
            </p>
          </div>
          <button
            type="button"
            className="bulk-btn-secondary"
            onClick={fetchMessages}
            disabled={isLoading}
          >
            {isLoading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {/* Filters */}
        <section className="bulk-card" style={{ marginBottom: "20px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
            }}
          >
            <input
              type="text"
              className="bulk-input"
              placeholder="🔍 Search subject, body, sender, approver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="bulk-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Sent">Sent</option>
              <option value="Rejected">Rejected</option>
              <option value="Failed">Failed</option>
            </select>
            <select
              className="bulk-input"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <option value="all">All Channels</option>
              <option value="email">Email (Brevo)</option>
              <option value="sms">SMS (Arkesel)</option>
            </select>
          </div>
        </section>

        {/* Messages Table */}
        <section
          className="bulk-card"
          style={{ padding: 0, overflowX: "auto" }}
        >
          <table
            style={{
              width: "100%",
              minWidth: "820px",
              borderCollapse: "collapse",
              textAlign: "left",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom:
                    "1px solid var(--border-color, rgba(255,255,255,0.1))",
                  fontSize: "0.78rem",
                  textTransform: "uppercase",
                  color: "var(--text-muted, #94a3b8)",
                }}
              >
                <th style={{ padding: "14px 16px" }}>Channel</th>
                <th style={{ padding: "14px 16px" }}>Subject / Preview</th>
                <th style={{ padding: "14px 16px" }}>Audience</th>
                <th style={{ padding: "14px 16px" }}>Sent By</th>
                <th style={{ padding: "14px 16px" }}>Reviewed By</th>
                <th style={{ padding: "14px 16px" }}>Status</th>
                <th style={{ padding: "14px 16px", textAlign: "right" }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {messages.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: "32px 16px",
                      textAlign: "center",
                      color: "var(--text-muted, #94a3b8)",
                    }}
                  >
                    {isLoading
                      ? "Loading messages..."
                      : "No bulk messages found."}
                  </td>
                </tr>
              ) : (
                messages.map((msg) => (
                  <tr
                    key={msg._id}
                    style={{
                      borderBottom:
                        "1px solid var(--border-color, rgba(255,255,255,0.08))",
                      fontSize: "0.88rem",
                    }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <span className="recipient-pill">
                        {msg.channel === "sms" ? "SMS" : "EMAIL"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", maxWidth: "280px" }}>
                      <div style={{ fontWeight: 600 }}>
                        {msg.subject || "(SMS Broadcast)"}
                      </div>
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--text-muted, #94a3b8)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {msg.message}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      {msg.audience === "department"
                        ? msg.department
                        : msg.audience}{" "}
                      ({msg.recipientCount ?? 0})
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      {msg.createdBy?.name || "—"}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      {msg.reviewedBy?.name || "—"}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <strong>{msg.status}</strong>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <button
                        type="button"
                        className="bulk-btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                        onClick={() => handleViewById(msg._id)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </main>

      {/* Detail / Approve / Decline Modal */}
      {(selectedMessage || isLoadingDetail) && (
        <div className="bulk-modal-overlay" role="dialog" aria-modal="true">
          <div className="bulk-modal" style={{ maxWidth: "580px" }}>
            {isLoadingDetail ? (
              <p>Loading message details...</p>
            ) : (
              selectedMessage && (
                <>
                  <h3>
                    {selectedMessage.subject ||
                      `${selectedMessage.channel.toUpperCase()} Broadcast`}
                  </h3>
                  <p style={{ marginBottom: "10px" }}>
                    <strong>Channel:</strong>{" "}
                    {selectedMessage.channel.toUpperCase()} (
                    {selectedMessage.channel === "sms" ? "Arkesel" : "Brevo"}) •{" "}
                    <strong>Status:</strong> {selectedMessage.status} •{" "}
                    <strong>Audience:</strong>{" "}
                    {selectedMessage.audience === "department"
                      ? selectedMessage.department
                      : selectedMessage.audience}{" "}
                    ({selectedMessage.recipientCount ?? 0})
                  </p>
                  <p style={{ marginBottom: "10px" }}>
                    <strong>Submitted By:</strong>{" "}
                    {selectedMessage.createdBy?.name || "—"} (
                    {new Date(selectedMessage.createdAt).toLocaleString()})
                  </p>
                  {selectedMessage.reviewedBy?.name && (
                    <p style={{ marginBottom: "10px" }}>
                      <strong>Reviewed By:</strong>{" "}
                      {selectedMessage.reviewedBy.name} (
                      {selectedMessage.reviewedAt
                        ? new Date(selectedMessage.reviewedAt).toLocaleString()
                        : "—"}
                      )
                    </p>
                  )}

                  <div
                    className="bulk-input"
                    style={{
                      whiteSpace: "pre-wrap",
                      maxHeight: "200px",
                      overflowY: "auto",
                      marginBottom: "14px",
                    }}
                  >
                    {selectedMessage.message}
                  </div>

                  {selectedMessage.deliveryStats?.totalMatched > 0 && (
                    <div
                      className="result-stats-grid"
                      style={{ marginBottom: "14px" }}
                    >
                      <div className="stat-box success">
                        <span>Sent</span>
                        <strong>
                          {selectedMessage.deliveryStats.sentCount}
                        </strong>
                      </div>
                      <div className="stat-box warning">
                        <span>Skipped</span>
                        <strong>
                          {selectedMessage.deliveryStats.skippedCount}
                        </strong>
                      </div>
                      <div className="stat-box danger">
                        <span>Failed</span>
                        <strong>
                          {selectedMessage.deliveryStats.failedCount}
                        </strong>
                      </div>
                    </div>
                  )}

                  {selectedMessage.status === "Pending" && (
                    <div
                      className="bulk-field-group"
                      style={{ marginBottom: "16px" }}
                    >
                      <label className="bulk-label">
                        Approval / Decline Note (Optional)
                      </label>
                      <input
                        type="text"
                        className="bulk-input"
                        placeholder="Add a note or rejection reason..."
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        disabled={isActing}
                      />
                    </div>
                  )}

                  <div className="bulk-modal-actions">
                    <button
                      type="button"
                      className="bulk-btn-secondary"
                      onClick={() => setSelectedMessage(null)}
                      disabled={isActing}
                    >
                      Close
                    </button>
                    {selectedMessage.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          className="bulk-btn-secondary"
                          style={{ color: "#ef4444", borderColor: "#ef4444" }}
                          onClick={() => handleReject(selectedMessage._id)}
                          disabled={isActing}
                        >
                          {isActing ? "Working..." : "Decline"}
                        </button>
                        <button
                          type="button"
                          className="bulk-btn-primary"
                          onClick={() =>
                            handleApproveAndSend(selectedMessage._id)
                          }
                          disabled={isActing}
                        >
                          {isActing ? "Sending..." : "Approve & Send"}
                        </button>
                      </>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
