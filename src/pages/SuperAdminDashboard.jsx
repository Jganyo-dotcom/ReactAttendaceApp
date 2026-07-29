import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/manager.css";

const API_BASE_URL = "https://onrender.com/";

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  // Token & user data session cache states
  const [token] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;
    try {
      return JSON.parse(localUser);
    } catch (e) {
      return { username: localUser, org: "Default", name: "Manager" };
    }
  });

  // Table Data & Processing States
  const [adminsList, setAdminsList] = useState([]);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Add Admin form states
  const [newAdmin, setNewAdmin] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    org: "",
  });

  // Modal active visibility states toggles
  const [modals, setModals] = useState({
    profile: false,
    password: false,
    signOut: false,
  });

  // Input bindings structures for forms inside modals
  const [profileForm, setProfileForm] = useState({
    name: "",
    username: "",
    email: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });

  // Baseline authorization checks running entirely inside this page context
  useEffect(() => {
    if (!token || !user) {
      alert("Not authorized!");
    //   navigate("/login");
    //   return;
    }

    setProfileForm({
      name: user.name || "",
      username: user.username || "",
      email: user.email || "",
    });

    loadAdmins();
  }, [token, navigate]);

  // --- REST API ASYNCHRONOUS OPERATIONS ---
  const loadAdmins = async () => {
    setIsGlobalLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}api/get-all-admins`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to load admins list.");
      const data = await res.json();
      setAdminsList(data || []);
    } catch (err) {
      console.error(err);
      alert("Error fetching remote administrators database matrix metadata.");
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    setIsGlobalLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}api/admin/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newAdmin),
      });

      if (res.ok) {
        alert("Admin added successfully!");
        loadAdmins();
        setNewAdmin({
          name: "",
          username: "",
          email: "",
          password: "",
          org: "",
        });
      } else {
        const err = await res.json();
        alert(err.error || "Error adding admin account payload.");
      }
    } catch (error) {
      alert(
        "Network communication error mapping account configuration matrices.",
      );
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleUpdateProfileSubmit = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);

    const targetId = user.id || user._id;
    try {
      const res = await fetch(`${API_BASE_URL}api/update/me/${targetId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileForm),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Failed to update profile settings.");

      const mergedUser = { ...user, ...profileForm };
      setUser(mergedUser);
      localStorage.setItem("user", JSON.stringify(mergedUser));

      setModals((prev) => ({ ...prev, profile: false }));
      alert("🎉 Profile credentials updated successfully!");
    } catch (err) {
      alert(err.message || "An error occurred updating profile metadata.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsChangingPassword(true);

    const targetId = user.id || user._id;
    try {
      const response = await fetch(
        `${API_BASE_URL}api/admin/change-password/${targetId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword,
            confirmPassword: passwordForm.newPassword,
          }),
        },
      );

      const data = await response.json();

      if (response.ok) {
        alert("Password updated successfully! Re-authentication required.");
        setModals((prev) => ({ ...prev, password: false }));
        setPasswordForm({ currentPassword: "", newPassword: "" });
        handleSignOut();
      } else {
        alert(
          data.message || "Error updating target security records parameters.",
        );
      }
    } catch (err) {
      alert("Something went wrong verifying validation arrays.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleDeleteAdmin = async (id, name) => {
    const confirmed = confirm(
      `Are you sure you want to completely remove account access parameters for ${name}?`,
    );
    if (!confirmed) return;

    setIsGlobalLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}api/admin/${id}/delete`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        alert(
          data.message || "Failed to delete target user configuration entries.",
        );
        return;
      }

      alert(data.message || "Admin entry removed successfully.");
      loadAdmins();
    } catch (err) {
      alert("Network communication trace verification failure!");
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleTransformStatus = async (id, name) => {
    const confirmed = confirm(
      `Are you sure you want to force an account status reset for ${name}? This turns 'hasChangedPassword' back to FALSE.`,
    );
    if (!confirmed) return;

    setIsGlobalLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}api/admin/change-status/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ hasChangedPassword: false }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.message || `Failed to reset credential parameters for ${name}.`,
        );

      alert(
        `🔒 Security restrictions applied for ${name}! Password update check reset to initial execution.`,
      );
      loadAdmins();
    } catch (err) {
      alert(
        err.message ||
          "A network logging fault has occurred processing your request.",
      );
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const triggerModalFromDrawer = (modalKey) => {
    setIsMobileMenuOpen(false);
    setModals((prev) => ({ ...prev, [modalKey]: true }));
  };

  return (
    <div className="super-admin-layout-root">
      {/* GLOBAL HUD APP HEADER BAR */}
      <header className="super-admin-global-header">
        <div className="header-left">
          <button
            className={`hamburger-menu-trigger ${isMobileMenuOpen ? "active" : ""}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
          >
            <span className="bar"></span>
            <span className="bar"></span>
            <span className="bar"></span>
          </button>

          {user?.avatarUrl && user.avatarUrl !== "" ? (
            <img src={user.avatarUrl} alt="Operator Avatar" className="logo" />
          ) : (
            <div className="logo-placeholder">SA</div>
          )}
          <h1 id="welcome">Super Admin Panel ({user?.name || "Manager"})</h1>
        </div>

        {/* Desktop Controls (Hidden on Mobile viewports) */}
        <div className="header-right desktop-actions">
          <button
            onClick={() => setModals((p) => ({ ...p, profile: true }))}
            className="btn-secondary"
          >
            Update Details
          </button>
          <button
            onClick={() => setModals((p) => ({ ...p, password: true }))}
            className="btn-secondary"
          >
            Change Password
          </button>
          <button
            onClick={() => setModals((p) => ({ ...p, signOut: true }))}
            className="btn-signout"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER DRAWER SIDE NAVIGATION */}
      <nav
        className={`mobile-navigation-drawer ${isMobileMenuOpen ? "open" : ""}`}
      >
        <button
          className="btn-mobile-nav"
          onClick={() => triggerModalFromDrawer("profile")}
        >
          📝 Update My Details
        </button>
        <button
          className="btn-mobile-nav"
          onClick={() => triggerModalFromDrawer("password")}
        >
          🔑 Change Account Password
        </button>
        <button
          className="btn-mobile-nav signout-action"
          onClick={() => triggerModalFromDrawer("signOut")}
        >
          🚪 Terminate Session (Sign Out)
        </button>
      </nav>

      {/* SYSTEM OPERATIONS MAIN GRID SPACE */}
      <main className="super-admin-main-grid">
        {/* Add Admin Form Block */}
        <section className="panel-form">
          <h2>➕ Add New Admin</h2>
          <form onSubmit={handleAddAdminSubmit} className="form-card">
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                value={newAdmin.name}
                onChange={(e) =>
                  setNewAdmin((p) => ({ ...p, name: e.target.value }))
                }
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                value={newAdmin.username}
                onChange={(e) =>
                  setNewAdmin((p) => ({ ...p, username: e.target.value }))
                }
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                value={newAdmin.email}
                onChange={(e) =>
                  setNewAdmin((p) => ({ ...p, email: e.target.value }))
                }
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Initial Password</label>
              <input
                type="password"
                id="password"
                value={newAdmin.password}
                onChange={(e) =>
                  setNewAdmin((p) => ({ ...p, password: e.target.value }))
                }
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="org">Organization</label>
              <input
                type="text"
                id="org"
                value={newAdmin.org}
                onChange={(e) =>
                  setNewAdmin((p) => ({ ...p, org: e.target.value }))
                }
                required
              />
            </div>
            <button type="submit" className="btn-primary">
              Add Admin
            </button>
          </form>
        </section>

        {/* Administration Data Ledger Sheet Table */}
        <section className="panel-table">
          <h2>📋 Admin Registry Ledger</h2>
          <div className="table-responsive-wrapper">
            <table className="admin-ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Organization</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {adminsList.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center">
                      No administration entries found.
                    </td>
                  </tr>
                ) : (
                  adminsList.map((adm) => (
                    <tr key={adm._id || adm.id}>
                      <td data-label="Name">
                        <strong>{adm.name}</strong>
                      </td>
                      <td data-label="Username">{adm.username}</td>
                      <td data-label="Email" className="table-email-string">
                        {adm.email}
                      </td>
                      <td data-label="Organization">{adm.org || "Default"}</td>
                      <td data-label="Actions" className="actions-cell">
                        <button
                          onClick={() =>
                            handleTransformStatus(adm._id || adm.id, adm.name)
                          }
                          className="btn-table-status"
                          title="Reset Force Password Check"
                        >
                          🔒 Reset Status
                        </button>
                        <button
                          onClick={() =>
                            handleDeleteAdmin(adm._id || adm.id, adm.name)
                          }
                          className="btn-table-delete"
                          title="Revoke Access"
                        >
                          ❌ Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* OVERLAY MODAL WINDOWS */}

      {/* MODAL 01: Change Account Password */}
      {modals.password && (
        <div
          className="modal-overlay-wrapper"
          onClick={() => setModals((p) => ({ ...p, password: false }))}
        >
          <div
            className="modal-content-card"
            onClick={(e) => e.stopPropagation()}
          >
            <span
              className="close-modal-x"
              onClick={() => setModals((p) => ({ ...p, password: false }))}
            >
              &times;
            </span>
            <h3>Change Password</h3>
            <form onSubmit={handleChangePasswordSubmit}>
              <div className="form-group">
                <label htmlFor="currentPassword">Current Password</label>
                <input
                  type="password"
                  id="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="newPassword">New Password</label>
                <input
                  type="password"
                  id="newPassword"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({
                      ...p,
                      newPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? "Changing..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 02: Update Profile Details */}
      {modals.profile && (
        <div
          className="modal-overlay-wrapper"
          onClick={() => setModals((p) => ({ ...p, profile: false }))}
        >
          <div
            className="modal-content-card"
            onClick={(e) => e.stopPropagation()}
          >
            <span
              className="close-modal-x"
              onClick={() => setModals((p) => ({ ...p, profile: false }))}
            >
              &times;
            </span>
            <h3>Profile Configurations</h3>
            <p className="modal-subtitle">
              Modify your super admin credentials below without logging out.
            </p>
            <form onSubmit={handleUpdateProfileSubmit}>
              <div className="form-group">
                <label htmlFor="profileName">Display Name</label>
                <input
                  type="text"
                  id="profileName"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="profileUsername">System Username</label>
                <input
                  type="text"
                  id="profileUsername"
                  value={profileForm.username}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, username: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="profileEmail">Email Reference</label>
                <input
                  type="email"
                  id="profileEmail"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={isSavingProfile}
              >
                {isSavingProfile ? "Saving Profile..." : "Save Profile Data"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 03: Sign Out Session Termination */}
      {modals.signOut && (
        <div
          className="modal-overlay-wrapper"
          onClick={() => setModals((p) => ({ ...p, signOut: false }))}
        >
          <div
            className="modal-content-card text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Sign Out</h3>
            <p>
              Are you sure you want to log out of your super admin dashboard
              session?
            </p>
            <div className="modal-actions-row">
              <button onClick={handleSignOut} className="btn-signout">
                Sign Out
              </button>
              <button
                onClick={() => setModals((p) => ({ ...p, signOut: false }))}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROCESSING BACKGROUND LOADER */}
      {isGlobalLoading && (
        <div className="global-loader-overlay">
          <div className="loading-spinner-ring"></div>
        </div>
      )}

      {/* SYSTEM FOOTER */}
      <footer className="super-admin-standalone-footer">
        <div className="footer-content-stack">
          <p>
            &copy; {currentYear} <strong>Attendance Engine Pro</strong>.
            Engineered independently by Elikem.
          </p>
          <div className="footer-links-row">
            <a href="mailto:support@attendancepro.example">
              📧 Email Support Direct
            </a>
            <span className="divider-split">|</span>
            <a href="tel:+15550199">📞 Call Systems Console</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
