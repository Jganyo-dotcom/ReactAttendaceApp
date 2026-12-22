import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";
import "../styles/BulkMessage.css";

const DEPARTMENTS = [
  "Counselling",
  "Prayer",
  "Divine Ex",
  "Ushering",
  "Technical",
  "Welfare",
  "Media",
  "Music",
  "Outreach",
  "School of the word",
  "Protocol",
  "Instrumentalist",
  "DODept",
];

function buildApiUrl(base, path) {
  const normalizedBase = (base || "").replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  return normalizedBase
    ? `${normalizedBase}/${normalizedPath}`
    : `/${normalizedPath}`;
}

export default function BulkMessage() {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const [channel, setChannel] = useState("email"); // "email" | "sms"
  const [audience, setAudience] = useState("all"); // "all" | "newMembers" | "visitors" | "department"
  const [department, setDepartment] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [showConfirm, setShowConfirm] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [lastQueued, setLastQueued] = useState(null);

  const [recipientPreview, setRecipientPreview] = useState(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Fetch reachable contacts count based on channel + audience
  useEffect(() => {
    const fetchCount = async () => {
      if (audience === "department" && !department) {
        setRecipientPreview(null);
        return;
      }

      setIsLoadingPreview(true);
      try {
        const params = new URLSearchParams({ audience, channel });
        if (audience === "department" && department) {
          params.append("department", department);
        }

        const res = await fetch(
          buildApiUrl(
            baseApi,
            `api/admin/bulk-message/count?${params.toString()}`,
          ),
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        if (res.ok) {
          const data = await res.json();
          setRecipientPreview(data.count ?? 0);
        } else {
          setRecipientPreview(null);
        }
      } catch {
        setRecipientPreview(null);
      } finally {
        setIsLoadingPreview(false);
      }
    };

    if (token) fetchCount();
  }, [audience, department, channel, token]);

  const handleOpenConfirm = (e) => {
    e.preventDefault();

    if (channel === "email" && !subject.trim()) {
      toast.error("Please enter a subject line for email broadcasts.");
      return;
    }
    if (!message.trim()) {
      toast.error("Please type a message before submitting.");
      return;
    }
    if (audience === "department" && !department) {
      toast.error("Please select a department.");
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmQueue = async () => {
    setShowConfirm(false);
    setIsSending(true);
    setLastQueued(null);

    try {
      const payload = {
        channel,
        audience,
        message: message.trim(),
        ...(channel === "email" ? { subject: subject.trim() } : {}),
        ...(audience === "department" ? { department } : {}),
      };

      const res = await fetch(buildApiUrl(baseApi, "api/admin/bulk-message"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Failed to queue bulk message.");
        return;
      }

      setLastQueued(data.bulkMessage);
      toast.success(
        `${channel.toUpperCase()} message queued as Pending for admin approval.`,
      );
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error("Bulk message queue error:", err);
      toast.error("Network error while submitting bulk message.");
    } finally {
      setIsSending(false);
    }
  };

  const smsSegments = Math.max(1, Math.ceil(message.length / 160));

  return (
    <div className="bulk-page-root">
      <main className="bulk-container">
        <header className="bulk-header">
          <div>
            <h1>📢 Bulk Message Composer</h1>
            <p className="bulk-subtitle">
              Submit an Email (Brevo) or SMS (Arkesel) blast for admin approval.
            </p>
          </div>
          <div className="recipient-pill">
            {isLoadingPreview
              ? "Counting recipients..."
              : recipientPreview !== null
                ? `${recipientPreview} reachable via ${channel.toUpperCase()}`
                : "Select audience"}
          </div>
        </header>

        <form onSubmit={handleOpenConfirm} className="bulk-card">
          {/* Channel Selection */}
          <div className="bulk-field-group">
            <label className="bulk-label">Delivery Channel</label>
            <div className="audience-options">
              <button
                type="button"
                className={`audience-chip ${channel === "email" ? "active" : ""}`}
                onClick={() => setChannel("email")}
                disabled={isSending}
              >
                ✉️ Email (Brevo)
              </button>
              <button
                type="button"
                className={`audience-chip ${channel === "sms" ? "active" : ""}`}
                onClick={() => setChannel("sms")}
                disabled={isSending}
              >
                📱 SMS (Arkesel)
              </button>
            </div>
          </div>

          {/* Audience Selection */}
          <div className="bulk-field-group">
            <label className="bulk-label">Target Audience</label>
            <div className="audience-options">
              {[
                { key: "all", label: "All Contacts" },
                { key: "newMembers", label: "New Members" },
                { key: "visitors", label: "Visitors" },
                { key: "department", label: "By Department" },
                 { key: "Admin", label: "By Admin" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`audience-chip ${audience === opt.key ? "active" : ""}`}
                  onClick={() => setAudience(opt.key)}
                  disabled={isSending}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {audience === "department" && (
            <div className="bulk-field-group">
              <label htmlFor="deptSelect" className="bulk-label">
                Department
              </label>
              <select
                id="deptSelect"
                className="bulk-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                disabled={isSending}
                required
              >
                <option value="">-- Select Department --</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Subject (Email only) */}
          {channel === "email" && (
            <div className="bulk-field-group">
              <label htmlFor="bulkSubject" className="bulk-label">
                Subject
              </label>
              <input
                id="bulkSubject"
                type="text"
                className="bulk-input"
                placeholder="e.g., Sunday Service Reminder & Announcement"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={150}
                disabled={isSending}
                required
              />
            </div>
          )}

          {/* Message Body */}
          <div className="bulk-field-group">
            <div className="bulk-label-row">
              <label htmlFor="bulkMessage" className="bulk-label">
                Message
              </label>
              <span className="char-counter">
                {channel === "sms"
                  ? `${message.length} chars • ${smsSegments} SMS segment${smsSegments === 1 ? "" : "s"}`
                  : `${message.length} characters`}
              </span>
            </div>
            <textarea
              id="bulkMessage"
              className="bulk-textarea"
              placeholder={
                channel === "email"
                  ? "Write your email here. Tip: use {{name}} to personalize each greeting."
                  : "Write your SMS message here..."
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={channel === "sms" ? 5 : 8}
              disabled={isSending}
              required
            />
          </div>

          {/* Actions */}
          <div className="bulk-actions">
            <button
              type="button"
              className="bulk-btn-secondary"
              onClick={() => {
                setSubject("");
                setMessage("");
                setLastQueued(null);
              }}
              disabled={isSending}
            >
              Clear
            </button>
            <button
              type="submit"
              className="bulk-btn-primary"
              disabled={isSending || recipientPreview === 0}
            >
              {isSending ? "Submitting..." : "Submit for Approval"}
            </button>
          </div>
        </form>

        {lastQueued && (
          <section className="bulk-result-card">
            <h3>Queued as Pending</h3>
            <p className="bulk-subtitle">
              Channel: <strong>{lastQueued.channel.toUpperCase()}</strong> •
              Recipients: <strong>{lastQueued.recipientCount}</strong> • Status:{" "}
              <strong>{lastQueued.status}</strong>. An admin can now review and
              approve it from the Bulk Messages Approval Hub.
            </p>
          </section>
        )}
      </main>

      {showConfirm && (
        <div className="bulk-modal-overlay" role="dialog" aria-modal="true">
          <div className="bulk-modal">
            <h3>Queue {channel.toUpperCase()} Broadcast?</h3>
            <p>
              This message will be saved as <strong>Pending</strong> for{" "}
              <strong>{recipientPreview ?? 0}</strong> recipient(s). It will not
              send until an admin approves it.
            </p>
            <div className="bulk-modal-actions">
              <button
                type="button"
                className="bulk-btn-secondary"
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="bulk-btn-primary"
                onClick={handleConfirmQueue}
              >
                Submit as Pending
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
