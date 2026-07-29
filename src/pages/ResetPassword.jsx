import React, { useState, useEffect } from "react";
import "../styles/ResetPassword.css";

const API_BASE_URL = "https://attandance-app-1.onrender.com";

export default function ResetPassword() {
  // --- STATE ---
  const [token, setToken] = useState(null);
  const [isPhaseTwo, setIsPhaseTwo] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form input fields
  const [identifier, setIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Local Native Toast State
  const [toasts, setToasts] = useState([]);

  // --- LIFECYCLE PATH CHECK ---
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const pathToken = urlParams.get("token");

    if (pathToken) {
      setToken(pathToken);
      setIsPhaseTwo(true);
    }
  }, []);

  // --- NATIVE TOAST TRIGGER (Replaces external Toastify library) ---
  const showToast = (message, isError = false) => {
    const id = Date.now();
    // Add new toast to the list
    setToasts((prev) => [...prev, { id, message, isError }]);

    // Auto-remove after 3.5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // --- ACTIONS ---

  // Phase 1: Request Password Reset Link
  const handleRequestReset = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/forget-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });

      const data = await response.json();

      showToast(
        data.message || "If this account exists, a reset link will be sent.",
      );
      setIdentifier("");
    } catch (err) {
      console.error(err);
      showToast("Network issue. Failed connecting to server routes.", true);
    } finally {
      setIsLoading(false);
    }
  };

  // Phase 2: Create and Submit New Password
  const handleUpdatePassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      showToast("Form entry mismatch. Passwords do not match.", true);
      return;
    }

    if (newPassword.length < 6) {
      showToast(
        "Password code requirements must hit at least 6 characters.",
        true,
      );
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await response.json();

      if (response.ok) {
        showToast("Credentials overwritten successfully! Re-routing... 🎉");
        setTimeout(() => {
          window.location.href = "login.html"; // Redirect to your login route
        }, 2500);
      } else {
        showToast(data.message || "Authorization token has expired.", true);
      }
    } catch (err) {
      console.error(err);
      showToast("Critical server processing framework error.", true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="reset-container">
      {/* Native Toast Container Markup */}
      <div className="native-toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`native-toast ${t.isError ? "error" : "success"}`}
          >
            {t.message}
          </div>
        ))}
      </div>

      <div className="reset-card">
        {!isPhaseTwo ? (
          /* Phase 1 Form: Request Link */
          <form onSubmit={handleRequestReset}>
            <div className="header-block phase-1">
              <i className="fa-solid fa-key"></i>
              <h2 className="title">Forgot Password?</h2>
              <p className="subtitle">
                Enter your details below and we will dispatch a secure password
                restoration token to your registered email.
              </p>
            </div>

            <div className="form-group">
              <label className="label">Email or Username</label>
              <div className="field-wrapper">
                <i className="fa-solid fa-envelope field-icon"></i>
                <input
                  type="text"
                  className="input-field"
                  placeholder="username@domain.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="primary-btn request-form-btn"
              disabled={isLoading}
            >
              <span className="btn-text">
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-spinner"></i> Dispatching Link...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </span>
            </button>

            <a href="auth.html" className="back-link">
              <i className="fa-solid fa-arrow-left"></i> Back to Sign In
            </a>
          </form>
        ) : (
          /* Phase 2 Form: Update Password */
          <form onSubmit={handleUpdatePassword}>
            <div className="header-block phase-2">
              <i className="fa-solid fa-shield-halved"></i>
              <h2 className="title">Create New Password</h2>
              <p className="subtitle">
                Your authorization token has been verified. Ensure your new
                entry sequence is highly secure.
              </p>
            </div>

            <div className="form-group">
              <label className="label">New Password</label>
              <div className="field-wrapper password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input-field"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <i
                    className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                  ></i>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="label">Confirm New Password</label>
              <div className="field-wrapper password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input-field"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="primary-btn update-form-btn"
              disabled={isLoading}
            >
              <span className="btn-text">
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-spinner"></i> Synchronizing
                    Changes...
                  </>
                ) : (
                  "Update Password"
                )}
              </span>
            </button>
          </form>
        )}
      </div>

      {/* Brand Footer */}
      <footer>
        <p>
          © 2026 Attendance App. Created by{" "}
          <strong style={{ color: "#fff" }}>Elikem</strong>.
        </p>
        <p>
          <a href="mailto:elikemejay@gmail.com">📧 Email</a> |
          <a href="tel:0593320375"> 📞 Call</a>
        </p>
        <div className="social-links">
          <a
            href="https://www.linkedin.com/in/james-ganyo-aa0593360"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            href="https://wa.me/233503841074"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <a
            href="https://github.com/Jganyo-dotcom/"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
