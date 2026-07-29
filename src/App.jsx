import React, { useState, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import AuthPage from "./pages/auth";
import MainDashboard from "./pages/admindashboard";
import ResponsiveMenu from "./components/ResponsiveMenu";
import AnalysisPage from "./pages/analysis";
import AttendanceReport from "./pages/attendanceReport";
import DatabasePage from "./pages/database";
import StayedReport from "./pages/stayedReport";
import AttendanceComparer from "./pages/attendanceComparer";
import LandingPage from "./pages/landingPage";
import MarkAttendance from "./pages/markAttendance";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import AbsentPeople from "./pages/absentPeople";
import Profilepage from "./pages/profile";
import AttendanceScannerPage from "./pages/AttendanceScanner";
import ResetPasswordPage from "./pages/ResetPassword";
import SessionManagementPage from "./pages/SessionManagement";
import NewMembersHub from "./pages/NewMembersHub";
import PublicAttendancePortal from "./pages/PublicAttendancePortal";
import VerificationPanel from "./pages/VerificationPanel";
import AttendanceQrGenerator from "./pages/AttendanceQrGenerator";
import RewardPage from "./pages/reward";
import PasskeyManager from "./pages/PasskeyManager";
import "./App.css";
import { baseApi } from "./utils/shared";

function DashboardLayout({ children, onSignOut }) {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAvatarLoaded, setIsAvatarLoaded] = useState(false);
  const [isAvatarExpanded, setIsAvatarExpanded] = useState(false);

  // Initialize theme from localStorage
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme ? savedTheme === "dark" : true;
  });

  // Theme effect
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark-theme");
      root.classList.remove("light-theme");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.add("light-theme");
      root.classList.remove("dark-theme");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  // Pull logged-in user data
  const savedUserString = localStorage.getItem("user");
  const savedUser = savedUserString ? JSON.parse(savedUserString) : null;

  const globalUser = {
    username: savedUser?.username || savedUser?.name || "Elikem James Ganyo",
    avatarUrl:
      savedUser?.avatar ||
      savedUser?.avatarUrl ||
      "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/1f464.svg",
  };

  return (
    <div className="dashboard-layout-root">
      {/* Sidebar Navigation */}
      <ResponsiveMenu
        isOpen={isMenuOpen}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={(targetPath) => {
          setIsMenuOpen(false);

          const routeMap = {
            HomePage: "/landingPage",
            mainPage: "/Admin_dashboard",
            sessionM: "/sessionManagent",
            peoplePage: "/AbsentPeople",
            MA: "/MarkAttendance",
            approveAttendance: "/verifyAttendace",
            qrCodePage: "/attandanceScanner",
            DoubleServicePage: "/stayedReport",
            tend: "/attendaceReport",
            followPage: "/AttendanceComparer",
            analysisPage: "/Analysis",
            newbee: "/newbies",
            database: "/database",
            profilePage: "/me",
            rewardPage:"/rewards",
            passkey:"/PasskeyManager",
            aboutPage: "/about",
          };

          if (routeMap[targetPath]) {
            navigate(routeMap[targetPath]);
          } else {
            console.warn(`No registered route found for key: ${targetPath}`);
          }
        }}
        onSignOut={() => {
          onSignOut();
        }}
        onDeleteAccount={() => {
          if (
            confirm(
              "CRITICAL: Are you sure you want to completely delete this account matrix?",
            )
          ) {
            console.warn("Account drop executed.");
          }
        }}
      />

      {/* Global Header */}
      <header className="dashboard-global-header">
        <div className="header-left">
          <img
            src={globalUser.avatarUrl}
            alt={`${globalUser.username}'s profile`}
            className="logo profile-avatar-clean"
            id="globalHeaderAvatar"
            onLoad={() => setIsAvatarLoaded(true)}
            onClick={() => setIsAvatarExpanded(true)}
            style={{
              opacity: isAvatarLoaded ? 1 : 0,
              cursor: "pointer",
              transition: "opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
          <h1 id="welcome">{globalUser.username}</h1>
        </div>

        <div className="header-right">
          <button
            className="theme-toggle-header-btn"
            onClick={() => setIsDarkMode(!isDarkMode)}
            aria-label={
              isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"
            }
          >
            {isDarkMode ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="theme-svg-icon"
              >
                <circle cx="12" cy="12" r="5" />
                <path
                  d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="theme-svg-icon"
              >
                <path
                  d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>

          <button
            id="hamburgerBtn"
            className="menu-trigger-hamburger"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open Navigation Menu"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              style={{ width: "24px", height: "24px" }}
            >
              <line x1="4" y1="6" x2="20" y2="6" strokeLinecap="round" />
              <line x1="4" y1="12" x2="20" y2="12" strokeLinecap="round" />
              <line x1="4" y1="18" x2="20" y2="18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {/* Avatar Lightbox */}
      {isAvatarExpanded && (
        <div
          className="avatar-lightbox-overlay"
          onClick={() => setIsAvatarExpanded(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.85)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 99999,
            cursor: "zoom-out",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              position: "relative",
              maxWidth: "80%",
              maxHeight: "80%",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={globalUser.avatarUrl}
              alt="Zoomed Avatar View"
              style={{
                width: "min(400px, 80vw)",
                height: "min(400px, 80vw)",
                objectFit: "cover",
                borderRadius: "12px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
              }}
            />
            <button
              onClick={() => setIsAvatarExpanded(false)}
              style={{
                position: "absolute",
                top: "-40px",
                right: "0",
                background: "none",
                border: "none",
                color: "#fff",
                fontSize: "24px",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="dashboard-viewport-content">{children}</div>
    </div>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Clear session helper
  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsAuthenticated(false);
  };

  // Global session verification
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");

      if (!token || !user) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(`${baseApi}api/verify-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          setIsAuthenticated(true);
        } else {
          toast.error("Session expired. Please log in again.");
          handleSignOut();
        }
      } catch (err) {
        console.error("Verification error:", err);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <p>Checking session...</p>
      </div>
    );
  }

  // Wrapper for all authenticated pages
  const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem("token");
    if (!isAuthenticated && !token) {
      return <Navigate to="/login" replace />;
    }
    return (
      <DashboardLayout onSignOut={handleSignOut}>{children}</DashboardLayout>
    );
  };

  return (
    <BrowserRouter>
      <Toaster position="top-center" reverseOrder={false} />

      <div className="app-core-viewport">
        <Routes>
          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Unprotected / Auth Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate to="/Admin_dashboard" replace />
              ) : (
                <AuthPage />
              )
            }
          />
          <Route path="/landingPage" element={<LandingPage />} />
          <Route path="/resetPassword" element={<ResetPasswordPage />} />
          <Route path="/publicAttendace" element={<PublicAttendancePortal />} />
          <Route
            path="/SuperAdminDashboard"
            element={<SuperAdminDashboard />}
          />

          {/* Protected Routes */}
          <Route
            path="/Admin_dashboard"
            element={
              <ProtectedRoute>
                <MainDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rewards"
            element={
              <ProtectedRoute>
                <RewardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attendaceReport"
            element={
              <ProtectedRoute>
                <AttendanceReport />
              </ProtectedRoute>
            }
          />
          <Route
            path="/newbies"
            element={
              <ProtectedRoute>
                <NewMembersHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/me"
            element={
              <ProtectedRoute>
                <Profilepage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/verifyAttendace"
            element={
              <ProtectedRoute>
                <VerificationPanel />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sessionManagent"
            element={
              <ProtectedRoute>
                <SessionManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/PasskeyManager"
            element={
              <ProtectedRoute>
                <PasskeyManager />
              </ProtectedRoute>
            }
          />
          <Route
            path="/AbsentPeople"
            element={
              <ProtectedRoute>
                <AbsentPeople />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attandanceScanner"
            element={
              <ProtectedRoute>
                <AttendanceQrGenerator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/database"
            element={
              <ProtectedRoute>
                <DatabasePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/MarkAttendance"
            element={
              <ProtectedRoute>
                <MarkAttendance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/StayedReport"
            element={
              <ProtectedRoute>
                <StayedReport />
              </ProtectedRoute>
            }
          />
          <Route
            path="/AttendanceComparer"
            element={
              <ProtectedRoute>
                <AttendanceComparer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/Analysis"
            element={
              <ProtectedRoute>
                <AnalysisPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
