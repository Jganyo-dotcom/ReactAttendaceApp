import React, { useState } from "react";
import "../styles/AttendanceQrGenerator.css"; // Import the separated stylesheet here
import { baseApi } from "../utils/shared";



export default function AttendanceQrGenerator() {
  // --- STATE LAYER ---
  const [qrBase64String, setQrBase64String] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const targetUrl = "https://elikemtech.netlify.app/everyone/public-attendance";
  const token = localStorage.getItem("token");

  // --- HANDLERS & ASSET GENERATION ---
  const handleGenerateQr = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`${baseApi}api/admin/generate-qr`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Generation failed.");

      setQrBase64String(data.qrImage);
    } catch (err) {
      console.error(err);
      alert(err.message || "An error occurred generating your QR code.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- ACTION BUTTON UTILITIES ---
  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Public Attendance Link",
          url: targetUrl,
        });
      } catch (err) {
        if (err.name !== "AbortError") console.error(err);
      }
    } else {
      await navigator.clipboard.writeText(targetUrl);
      alert("📋 Public URL link copied directly to your clipboard!");
    }
  };

  const handleSave = () => {
    if (!qrBase64String) return;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.href = qrBase64String;
    downloadAnchor.download = "public-attendance-qr.png";
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
  };

  return (
    <div className="qr-generator-root">
      <main className="main-content">
        <div className="qr-container">
          {/* Reactive Inline Loader Overlay */}
          {isLoading && (
            <div className="loader-overlay">
              <div className="spinner"></div>
              <div className="loader-text">Generating QR Code...</div>
            </div>
          )}

          <div className="qr-header">
            <h1>Attendance QR Generator</h1>
            <p>
              Generate a scannable QR code linking directly to your public
              attendance register.
            </p>
          </div>

          {/* Conditional View States */}
          <div className={`qr-display-zone ${qrBase64String ? "active" : ""}`}>
            {!qrBase64String ? (
              <p className="placeholder-text">
                Click the button below to generate your direct attendance link
                QR code asset.
              </p>
            ) : (
              <img
                src={qrBase64String}
                alt="Attendance QR Code"
                className="qr-image"
              />
            )}
          </div>

          {qrBase64String && <div className="url-badge">{targetUrl}</div>}

          <div style={{ marginTop: "1.5rem" }}>
            <button className="btn btn-primary" onClick={handleGenerateQr}>
              <svg
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7C4.547 9.547 4.5 10.768 4.5 12s.047 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.092-1.209.138-2.43.138-3.662z"
                />
              </svg>
              Generate QR Code
            </button>
          </div>

          {qrBase64String && (
            <div className="actions-grid">
              <button className="btn btn-action" onClick={handlePrint}>
                <svg
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6.72 13.8A8.004 8.004 0 1021 12h-3m-1.21-3.79a4.003 4.003 0 00-4.14 0M12 3v13.5m0 0l-3-3m3 3l3-3"
                  />
                </svg>
                Print
              </button>
              <button className="btn btn-action" onClick={handleShare}>
                <svg
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186l5.566-2.783m-5.566 2.783l5.566 2.783m0 0a2.25 2.25 0 103.933-2.186 2.25 2.25 0 00-3.933 2.186z"
                  />
                </svg>
                Share
              </button>
              <button className="btn btn-action" onClick={handleSave}>
                <svg
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                  />
                </svg>
                Save
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
