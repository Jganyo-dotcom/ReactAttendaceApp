import React, { useState, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import "../styles/AttendanceScanner.css"; // Imports the CSS file cleanly

const API_BASE_URL = window.API_BASE_URL || "https://your-api-url.com";

export default function AttendanceScannerPage() {
  // --- STATE ---
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanResult, setScanResult] = useState({ text: "", type: "" }); // type: 'success', 'error', or 'info'
  const [overlayConfig, setOverlayConfig] = useState({
    show: false,
    success: false,
    message: "",
  });

  // --- REFS ---
  const qrScannerRef = useRef(null);
  const lastScannedIdRef = useRef(null);

  // --- INITIALIZATION & AUTH ---
//   useEffect(() => {
//     const storedToken = localStorage.getItem("token");
//     const storedUser = JSON.parse(localStorage.getItem("user"));

//     if (!storedToken) {
//       alert("Not authorized!");
//       window.location.href = "auth.html";
//       return;
//     }

//     setToken(storedToken);
//     setUser(storedUser);

//     if (storedUser?.avatarUrl && storedUser.avatarUrl !== "") {
//       const logoEl = document.querySelector(".logo");
//       if (logoEl) logoEl.src = storedUser.avatarUrl;
//     }
//   }, []);

  // --- SCANNER SIDE EFFECTS ---
  useEffect(() => {
    if (isScannerOpen) {
      // Small timeout ensures the container DOM element is fully painted
      setTimeout(() => {
        startScanner();
      }, 50);
    } else {
      stopScanner();
    }

    // Clean up instance on unmount
    return () => {
      stopScanner();
    };
  }, [isScannerOpen]);

  // --- BUSINESS LOGIC FUNCTIONS ---
  const startScanner = async () => {
    try {
      qrScannerRef.current = new Html5Qrcode("qr-reader");
      await qrScannerRef.current.start(
        { facingMode: "environment" }, // Prioritizes back camera
        {
          fps: 10,
          qrbox: (width, height) => {
            const minEdge = Math.min(width, height);
            const boxSize = Math.floor(minEdge * 0.7);
            return { width: boxSize, height: boxSize }; // Adaptive responsive box mapping
          },
        },
        onScanSuccess,
        onScanError,
      );
    } catch (err) {
      console.error("Camera structural activation failure:", err);
      setScanResult({
        text: "Failed to access hardware camera.",
        type: "error",
      });
    }
  };

  const stopScanner = async () => {
    if (qrScannerRef.current && qrScannerRef.current.isScanning) {
      try {
        await qrScannerRef.current.stop();
      } catch (err) {
        console.error("Failed to stop scanner completely:", err);
      }
    }
    qrScannerRef.current = null;
    lastScannedIdRef.current = null;
  };

  const closeScanner = () => {
    setIsScannerOpen(false);
    setScanResult({ text: "", type: "" });
  };

  const onScanSuccess = async (decodedText) => {
    if (decodedText === lastScannedIdRef.current) return; // Deduplicate sequential reads
    lastScannedIdRef.current = decodedText;

    setScanResult({
      text: `✅ Scanned ID: ${decodedText}\nFetching person...`,
      type: "info",
    });

    const storedToken = localStorage.getItem("token");
    const today = new Date().toISOString().split("T")[0];

    try {
      const res = await fetch(`${API_BASE_URL}api/get-person/${decodedText}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storedToken}`,
        },
      });
      const person = await res.json();

      if (!person || !person.name) {
        setScanResult({
          text: `Person not found for ID ${decodedText}`,
          type: "error",
        });
        return;
      }

      // Chain mark attendance
      await markPresent(decodedText, storedToken);

      setScanResult({
        text: `<strong>${person.name}</strong> — ${today}`,
        type: "success",
      });
    } catch (err) {
      console.error("Error fetching person details:", err);
      setScanResult({ text: "Error fetching person details", type: "error" });
    }
  };

  const onScanError = (errorMessage) => {
    if (!errorMessage.includes("No MultiFormat Readers")) {
      console.warn("QR Scan Error:", errorMessage);
    }
  };

  const markPresent = async (id, currentToken) => {
    const session = localStorage.getItem("sessionId");
    try {
      const res = await fetch(
        `${API_BASE_URL}api/mark-present/${id}/${session}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${currentToken}`,
          },
        },
      );

      const data = await res.json();

      if (res.ok && data.presentPerson && data.presentPerson.status === "P") {
        triggerFlashOverlay(true, data.message || "Marked present");
      } else {
        triggerFlashOverlay(false, data.message || "Failed to mark attendance");
      }
    } catch (err) {
      console.error("Network error marking present:", err);
      triggerFlashOverlay(false, "Network error marking attendance");
    }
  };

  const triggerFlashOverlay = (isSuccess, textMessage) => {
    setOverlayConfig({ show: true, success: isSuccess, message: textMessage });
    setTimeout(() => {
      setOverlayConfig({ show: false, success: false, message: "" });
    }, 2000);
  };

  return (
    <main className="scanner-container">
      <div className="grid">
        <button
          id="openScannerBtn"
          className="btn btn-primary"
          onClick={() => setIsScannerOpen(true)}
        >
          📷 Scan Attendance QR
        </button>
      </div>

      {/* Dynamic Modal Structure */}
      {isScannerOpen && (
        <div id="scannerModal" className="modal-overlay">
          <div className="modal-content animate-scale-up">
            <h2>Scan QR Code</h2>

            <div className="reader-wrapper">
              <div id="qr-reader"></div>
            </div>

            {scanResult.text && (
              <div
                id="scan-result"
                className={`scan-result type-${scanResult.type}`}
                dangerouslySetInnerHTML={{ __html: scanResult.text }}
              />
            )}

            <button onClick={closeScanner} className="btn btn-danger">
              Close Scanner
            </button>
          </div>
        </div>
      )}

      {/* Global Attendance Result Toast Overlay */}
      {overlayConfig.show && (
        <div className="toast-overlay animate-fade-in">
          <div
            className={`status-circle animate-pop ${overlayConfig.success ? "success" : "failure"}`}
          >
            {overlayConfig.success ? "✔" : "✖"}
          </div>
          <div className="status-msg">{overlayConfig.message}</div>
        </div>
      )}
    </main>
  );
}
