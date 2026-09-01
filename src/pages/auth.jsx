import React, { useState } from "react";
import toast from "react-hot-toast";
import "../styles/auth.css";
import { useNavigate, Link } from "react-router-dom";
import { baseApi } from "../utils/shared";

export default function AuthPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [viewState, setViewState] = useState("login");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [otpData, setOtpData] = useState({ otp: "" });
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState("");
  const navigate = useNavigate();

  const executeSessionOnboarding = (data, showToast = true) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.safe_user || data.user));
    setIsAuthenticated(true);
    if (showToast) {
      toast.success("Account authenticated completely! Redirecting...");
    }

    setTimeout(() => {
      navigate("/Admin_dashboard");
    }, 800);
  };

  const handleLoginChange = (e) => {
    const { id, value } = e.target;
    setLoginData((prev) => ({ ...prev, [id]: value }));
  };

  const handleOtpChange = (e) => {
    setOtpData({ otp: e.target.value.trim() });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch(`${baseApi}api/guest/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          main: loginData.email.trim(),
          password: loginData.password.trim(),
        }),
      });

      const data = await res.json();
      setIsLoading(false);

      if (data.otp === true) {
        setPendingVerifyEmail(loginData.email.trim());
        setViewState("verify");
        toast.error(
          "Account unverified. An active security OTP was routed to your email.",
          { duration: 5000 },
        );
        return;
      }

      if (!res.ok) {
        toast.error(data.message || data.error || "Login failed!");
        return;
      }

      executeSessionOnboarding(data);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      toast.error("Login connection failed! Check your server status.");
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch(`${baseApi}api/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingVerifyEmail,
          otp: otpData.otp,
        }),
      });

      const data = await res.json();
      setIsLoading(false);

      if (!res.ok) {
        toast.error(data.message || data.error || "Verification code invalid.");
        return;
      }

      executeSessionOnboarding(data);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      toast.error("Verification execution failure.");
    }
  };

  return (
    <div className="auth-page-container">
      {/* LEFT SIDE: Immersive Interactive Brand Section */}
      <div className="auth-brand-side" aria-hidden="true">
        <div className="brand-mesh-overlay" />
        <div className="brand-content-wrapper">
          <div className="brand-logo-group">
            <svg
              className={`brand-symbol-svg ${isLoading ? "is-processing" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="url(#brand-gradient)"
              strokeWidth="1.5"
            >
              <defs>
                <linearGradient
                  id="brand-gradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <circle
                cx="12"
                cy="12"
                r="10"
                strokeDasharray="4 4"
                className="outer-ring"
              />
              <circle
                cx="12"
                cy="12"
                r="6"
                className="inner-ring"
                strokeWidth="2"
              />
              <path d="M12 9v6M9 12h6" strokeLinecap="round" />
            </svg>
            <span className="brand-name">NEURAL_SYS</span>
          </div>
          <div className="brand-hero-text">
            <h2>Architecting secure application ecosystems.</h2>
            <p>
              Deploy lightning-fast cloud architecture with fully integrated
              biometric and encrypted data key pipelines.
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Dedicated Clean Form Screen */}
      <div className="auth-form-side">
        <div className="auth-form-wrapper">
          {/* Mobile Header */}
          <div className="auth-header-mobile">
            <svg
              className={`brand-symbol-svg ${isLoading ? "is-processing" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="url(#mobile-brand-gradient)"
              strokeWidth="1.5"
            >
              <defs>
                <linearGradient
                  id="mobile-brand-gradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <circle
                cx="12"
                cy="12"
                r="10"
                strokeDasharray="4 4"
                className="outer-ring"
              />
              <circle
                cx="12"
                cy="12"
                r="6"
                className="inner-ring"
                strokeWidth="2"
              />
              <path d="M12 9v6M9 12h6" strokeLinecap="round" />
            </svg>
          </div>

          {/* VIEW CONDITIONAL: LOGIN FORM */}
          {viewState === "login" && (
            <>
              <div className="auth-title-group">
                <h1 className="auth-title">Welcome back</h1>
                <p className="auth-subtitle">
                  Enter your credentials to access your dashboard
                </p>
              </div>

              <form className="auth-clean-form" onSubmit={handleLoginSubmit}>
                <div className="input-group">
                  <label htmlFor="email">Email Address</label>
                  <div className="input-with-icon">
                    <svg
                      className="input-symbol"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <input
                      id="email"
                      type="email"
                      value={loginData.email}
                      onChange={handleLoginChange}
                      placeholder="name@company.com"
                      required
                      autoComplete="email"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="input-group">
                  <div className="label-row">
                    <label htmlFor="password">Password</label>
                    <Link
                      to="/ResetPassword"
                      className="footer-link-hover forgot-link"
                    >
                      Forgot?
                    </Link>
                  </div>
                  <div className="input-with-icon">
                    <svg
                      className="input-symbol"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      value={loginData.password}
                      onChange={handleLoginChange}
                      placeholder="••••••••"
                      required
                      autoComplete="current-password"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <svg
                          className="toggle-symbol"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg
                          className="toggle-symbol"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={isLoading}
                >
                  <span className="btn-text">
                    {isLoading ? "Signing In..." : "Sign In"}
                  </span>
                  {!isLoading && (
                    <svg
                      className="btn-symbol"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  )}
                </button>

                <p className="auth-footer-text">
                  Don't have an account?{" "}
                  <a href="#signup" className="footer-link-hover">
                    Create an account
                  </a>
                </p>
              </form>
            </>
          )}

          {/* VIEW CONDITIONAL: OTP VERIFICATION FORM */}
          {viewState === "verify" && (
            <>
              <div className="auth-title-group">
                <h1 className="auth-title">Verify Account</h1>
                <p className="auth-subtitle">
                  We sent a security token authorization code to your contact
                  route.
                </p>
              </div>

              <form className="auth-clean-form" onSubmit={handleVerifySubmit}>
                <div className="input-group">
                  <label htmlFor="verifyOtp">
                    One-Time Security Token (OTP)
                  </label>
                  <div className="input-with-icon">
                    <svg
                      className="input-symbol"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type="text"
                      id="verifyOtp"
                      value={otpData.otp}
                      onChange={handleOtpChange}
                      placeholder="Enter 6-digit OTP"
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={isLoading}
                >
                  <span className="btn-text">
                    {isLoading ? "Verifying..." : "Verify Identity"}
                  </span>
                </button>

                <p className="auth-footer-text">
                  Make a mistake?{" "}
                  <a
                    href="#back"
                    className="footer-link-hover"
                    onClick={(e) => {
                      e.preventDefault();
                      setViewState("login");
                    }}
                  >
                    Back to Sign In
                  </a>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
