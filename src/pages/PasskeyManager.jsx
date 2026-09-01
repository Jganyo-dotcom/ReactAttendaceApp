import React, { useState, useEffect, useRef } from "react";
import "../styles/PasskeyManager.css";
import { baseApi } from "../utils/shared";

export default function PasskeyManager() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light",
  );

  // Setup & Auth Flow States
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  // Controls hiding the verification modal when using recovery flow
  const [isBypassedForReset, setIsBypassedForReset] = useState(false);

  // Verification Gate Inputs
  const [verifyPin, setVerifyPin] = useState(["", "", "", "", "", ""]);
  const [verifyStatus, setVerifyStatus] = useState({
    error: "",
    attempts: null,
  });
  const verifyRefs = useRef([]);

  // Active Panel Tab: 'change' | 'create' | 'forgot' | 'reset' | 'update-email'
  const [activeTab, setActiveTab] = useState("change");

  // Form Field States
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [createCode, setCreateCode] = useState(["", "", "", "", "", ""]);
  const [createEmail, setCreateEmail] = useState("");
  const [changeOldCode, setChangeOldCode] = useState(["", "", "", "", "", ""]);
  const [changeNewCode, setChangeNewCode] = useState(["", "", "", "", "", ""]);
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetNewCode, setResetNewCode] = useState(["", "", "", "", "", ""]);
  const [newRecoveryEmail, setNewRecoveryEmail] = useState("");

  const createRefs = useRef([]);
  const changeOldRefs = useRef([]);
  const changeNewRefs = useRef([]);
  const resetRefs = useRef([]);

  // 1. Initial Load: Check passkey configuration status
  useEffect(() => {
    const checkPasskeyStatus = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await fetch(`${baseApi}api/passkey/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          // Passkey exists -> Lock behind verification gate
          setIsConfigured(true);
          setIsVerified(false);
          setActiveTab("change");
        } else {
          // Passkey not configured yet -> Allow initial setup
          setIsConfigured(false);
          setIsVerified(true);
          setActiveTab("create");
        }
      } catch (err) {
        console.error("Status check failed:", err);
      } finally {
        setCheckingStatus(false);
      }
    };

    // Check for email recovery token in URL query
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get("token");
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setActiveTab("reset");
      setIsVerified(false);
      setIsBypassedForReset(true); // Hide verification modal when token is present
      setCheckingStatus(false);
    } else {
      checkPasskeyStatus();
    }
  }, []);

  // Sync Theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("app-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  // Helper function for 6-Digit PIN fields
  const handlePinInput = (
    index,
    value,
    pinState,
    setPinState,
    refs,
    onComplete,
  ) => {
    if (isNaN(value)) return;

    const updated = [...pinState];
    updated[index] = value.slice(-1);
    setPinState(updated);

    if (value && index < 5) {
      refs.current[index + 1]?.focus();
    }

    const fullCode = updated.join("");
    if (fullCode.length === 6 && onComplete) {
      onComplete(fullCode);
    }
  };

  const handlePinKeyDown = (index, e, pinState, refs) => {
    if (e.key === "Backspace" && !pinState[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  // API Handler
  const executeApiCall = async (endpoint, payload) => {
    setLoading(true);
    setFeedback({ type: "", message: "" });
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${baseApi}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        setFeedback({ type: "success", message: data.message });
        return { success: true, data };
      } else {
        setFeedback({ type: "error", message: data.message });
        return { success: false, data };
      }
    } catch (err) {
      console.error(err);
      setFeedback({
        type: "error",
        message: "Network error. Please try again.",
      });
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // Verification Gate Action
  const handleVerifySubmit = async (code) => {
    setVerifyStatus({ error: "", attempts: null });
    const res = await executeApiCall("api/passkey/verify", {
      accessCode: code,
    });

    if (res.success) {
      setIsVerified(true);
      setIsBypassedForReset(false);
      setFeedback({ type: "", message: "" });
    } else {
      setVerifyPin(["", "", "", "", "", ""]);
      verifyRefs.current[0]?.focus();
      if (res.data?.attemptsRemaining !== undefined) {
        setVerifyStatus({
          error: res.data.message,
          attempts: res.data.attemptsRemaining,
        });
      } else {
        setVerifyStatus({
          error: res.data?.message || "Verification failed.",
          attempts: null,
        });
      }
    }
  };

  // Initial Setup Action
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const code = createCode.join("");
    if (code.length !== 6 || !createEmail) return;

    const res = await executeApiCall("api/passkey/create", {
      accessCode: code,
      email: createEmail,
    });
    if (res.success) {
      setIsConfigured(true);
      setIsVerified(true);
      setActiveTab("change");
    }
  };

  // Change Passkey Action
  const handleChangeSubmit = async (e) => {
    e.preventDefault();
    const oldCode = changeOldCode.join("");
    const newCode = changeNewCode.join("");
    if (oldCode.length !== 6 || newCode.length !== 6) return;

    const res = await executeApiCall("api/passkey/change", {
      oldAccessCode: oldCode,
      newAccessCode: newCode,
    });

    if (res.success) {
      setChangeOldCode(["", "", "", "", "", ""]);
      setChangeNewCode(["", "", "", "", "", ""]);
    }
  };

  // Update Email Action (after passkey access verification)
  const handleUpdateEmailSubmit = async (e) => {
    e.preventDefault();
    if (!newRecoveryEmail) return;

    const res = await executeApiCall("api/passkey/update-email", {
      email: newRecoveryEmail,
    });

    if (res.success) {
      setNewRecoveryEmail("");
    }
  };

  // Forgot Passkey Action
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const res = await executeApiCall("api/passkey/forgot", {
      email: forgotEmail,
    });
    if (res.success) {
      setActiveTab("reset");
    }
  };

  // Reset Passkey Action
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    const newCode = resetNewCode.join("");
    if (!resetToken || newCode.length !== 6) return;

    const res = await executeApiCall("api/passkey/reset", {
      token: resetToken,
      newAccessCode: newCode,
    });

    if (res.success) {
      setResetNewCode(["", "", "", "", "", ""]);
      setResetToken("");
    }
  };

  if (checkingStatus) {
    return (
      <div
        className="passkey-container"
        style={{ textAlign: "center", paddingTop: "60px" }}
      >
        <p>Checking security configuration status...</p>
      </div>
    );
  }

  return (
    <div className="passkey-container">
      {/* VERIFICATION MODAL: Only shown if passkey exists AND user is neither verified nor in recovery bypass */}
      {isConfigured && !isVerified && !isBypassedForReset && (
        <div className="verification-overlay">
          <div className="verification-card">
            <div
              className="passkey-header"
              style={{ justifyContent: "center" }}
            >
              <div>
                <h1>Access Verification</h1>
                <p>Enter 6-digit organization passkey to continue</p>
              </div>
            </div>

            {verifyStatus.error && (
              <div className="alert-box error">
                {verifyStatus.error}
                {verifyStatus.attempts !== null && (
                  <div>{verifyStatus.attempts} attempt(s) remaining</div>
                )}
              </div>
            )}

            <div className="pin-input-group">
              {verifyPin.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (verifyRefs.current[idx] = el)}
                  type="password"
                  maxLength="1"
                  className="pin-digit-box"
                  value={digit}
                  onChange={(e) =>
                    handlePinInput(
                      idx,
                      e.target.value,
                      verifyPin,
                      setVerifyPin,
                      verifyRefs,
                      handleVerifySubmit,
                    )
                  }
                  onKeyDown={(e) =>
                    handlePinKeyDown(idx, e, verifyPin, verifyRefs)
                  }
                  autoFocus={idx === 0}
                />
              ))}
            </div>

            {/* ESCAPE ROUTE TO FORGOT/RESET FLOW */}
            <p
              className="forgot-passkey-link"
              style={{
                marginTop: "20px",
                textAlign: "center",
                color: "var(--primary-color, #0284c7)",
                cursor: "pointer",
                fontSize: "0.9rem",
                textDecoration: "underline",
              }}
              onClick={() => {
                setIsBypassedForReset(true); // Dismisses the modal overlay
                setActiveTab("forgot");
                setFeedback({ type: "", message: "" });
              }}
            >
              Forgot passkey? Reset via admin email
            </p>
          </div>
        </div>
      )}

      {/* MANAGERIAL PANEL */}
      <div className="passkey-card-main">
        <header className="passkey-header">
          <div>
            <h1>Security Passkey Center</h1>
            <p>
              {!isConfigured
                ? "First-time setup: Create your organization passkey"
                : "Manage access codes and authentication recovery settings"}
            </p>
          </div>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === "light" ? "🌙 Dark" : "☀️ Light"}
          </button>
        </header>

        {feedback.message && (
          <div className={`alert-box ${feedback.type}`}>{feedback.message}</div>
        )}

        {/* TAB NAVIGATION: "Change Code" & "Update Email" are hidden unless verified */}
        {isConfigured && (
          <nav className="passkey-tabs">
            {isVerified && (
              <>
                <button
                  className={`tab-btn ${activeTab === "change" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("change");
                    setFeedback({ type: "", message: "" });
                  }}
                >
                  Change Code
                </button>
                <button
                  className={`tab-btn ${activeTab === "update-email" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("update-email");
                    setFeedback({ type: "", message: "" });
                  }}
                >
                  Update Email
                </button>
              </>
            )}
            <button
              className={`tab-btn ${activeTab === "forgot" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("forgot");
                setFeedback({ type: "", message: "" });
              }}
            >
              Forgot Code
            </button>
            <button
              className={`tab-btn ${activeTab === "reset" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("reset");
                setFeedback({ type: "", message: "" });
              }}
            >
              Reset Code
            </button>
          </nav>
        )}

        {/* TAB: INITIAL SETUP */}
        {(!isConfigured || activeTab === "create") && (
          <form onSubmit={handleCreateSubmit}>
            <div className="form-group">
              <label>Admin Recovery Email</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="admin@organization.com"
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Set 6-Digit Organization Passkey</label>
              <div className="pin-input-group">
                {createCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (createRefs.current[idx] = el)}
                    type="password"
                    maxLength="1"
                    className="pin-digit-box"
                    value={digit}
                    onChange={(e) =>
                      handlePinInput(
                        idx,
                        e.target.value,
                        createCode,
                        setCreateCode,
                        createRefs,
                      )
                    }
                    onKeyDown={(e) =>
                      handlePinKeyDown(idx, e, createCode, createRefs)
                    }
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={
                loading || createCode.join("").length !== 6 || !createEmail
              }
            >
              {loading ? "Initializing..." : "Initialize Passkey"}
            </button>
          </form>
        )}

        {/* TAB: CHANGE PASSKEY (HIDDEN UNTIL VERIFIED) */}
        {isConfigured && isVerified && activeTab === "change" && (
          <form onSubmit={handleChangeSubmit}>
            <div className="form-group">
              <label>Current 6-Digit Code</label>
              <div className="pin-input-group">
                {changeOldCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (changeOldRefs.current[idx] = el)}
                    type="password"
                    maxLength="1"
                    className="pin-digit-box"
                    value={digit}
                    onChange={(e) =>
                      handlePinInput(
                        idx,
                        e.target.value,
                        changeOldCode,
                        setChangeOldCode,
                        changeOldRefs,
                      )
                    }
                    onKeyDown={(e) =>
                      handlePinKeyDown(idx, e, changeOldCode, changeOldRefs)
                    }
                  />
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>New 6-Digit Code</label>
              <div className="pin-input-group">
                {changeNewCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (changeNewRefs.current[idx] = el)}
                    type="password"
                    maxLength="1"
                    className="pin-digit-box"
                    value={digit}
                    onChange={(e) =>
                      handlePinInput(
                        idx,
                        e.target.value,
                        changeNewCode,
                        setChangeNewCode,
                        changeNewRefs,
                      )
                    }
                    onKeyDown={(e) =>
                      handlePinKeyDown(idx, e, changeNewCode, changeNewRefs)
                    }
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={
                loading ||
                changeOldCode.join("").length !== 6 ||
                changeNewCode.join("").length !== 6
              }
            >
              {loading ? "Updating..." : "Update Passkey"}
            </button>
          </form>
        )}

        {/* TAB: UPDATE RECOVERY EMAIL (HIDDEN UNTIL VERIFIED) */}
        {isConfigured && isVerified && activeTab === "update-email" && (
          <form onSubmit={handleUpdateEmailSubmit}>
            <div className="form-group">
              <label>New Recovery Email Address</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="newadmin@organization.com"
                value={newRecoveryEmail}
                onChange={(e) => setNewRecoveryEmail(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={loading || !newRecoveryEmail}
            >
              {loading ? "Updating Email..." : "Update Recovery Email"}
            </button>
          </form>
        )}

        {/* TAB: FORGOT PASSKEY */}
        {isConfigured && activeTab === "forgot" && (
          <form onSubmit={handleForgotSubmit}>
            <div className="form-group">
              <label>Admin Recovery Email</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="admin@organization.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={loading || !forgotEmail}
            >
              {loading ? "Dispatching Email..." : "Send Recovery Email"}
            </button>
          </form>
        )}

        {/* TAB: RESET WITH TOKEN */}
        {isConfigured && activeTab === "reset" && (
          <form onSubmit={handleResetSubmit}>
            <div className="form-group">
              <label>Reset Security Token</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="Paste token received in email"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>New 6-Digit Passkey</label>
              <div className="pin-input-group">
                {resetNewCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (resetRefs.current[idx] = el)}
                    type="password"
                    maxLength="1"
                    className="pin-digit-box"
                    value={digit}
                    onChange={(e) =>
                      handlePinInput(
                        idx,
                        e.target.value,
                        resetNewCode,
                        setResetNewCode,
                        resetRefs,
                      )
                    }
                    onKeyDown={(e) =>
                      handlePinKeyDown(idx, e, resetNewCode, resetRefs)
                    }
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={
                loading || !resetToken || resetNewCode.join("").length !== 6
              }
            >
              {loading ? "Resetting Passkey..." : "Reset Passkey"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
