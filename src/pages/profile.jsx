import React, { useState, useEffect, useRef } from "react";
import "../styles/profile.css"; // Imports the extracted styles seamlessly
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";

// Fallback profile placeholder icon string
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/></svg>";

const CLOUDINARY_CLOUD_NAME = "dvjaeogmn";
const CLOUDINARY_PRESET = "cmlbmag6";

export default function Profilepage() {
  // --- STATE ---
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSavingStage, setProfileSavingStage] = useState("Save Changes");

  // Profile Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    username: "",
    org: "N/A",
    role: "Admin",
    avatarUrl: DEFAULT_AVATAR,
  });

  // Selected binary image reference
  const [selectedFileObject, setSelectedFileObject] = useState(null);
  const fileInputRef = useRef(null);

  // Password Modal Form State
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // --- INITIALIZATION & SESSION CONTROL ---
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");

    // if (!storedToken || !rawUser) {
    //   alert("Session expired or unauthorized! Returning to Login.");
    //   window.location.href = "auth.html";
    //   return;
    // }

    let storedUser;
    try {
      storedUser = JSON.parse(rawUser);
    } catch (e) {
      console.error("Failed to parse local storage user payload:", e);
      storedUser = {};
    }

    setToken(storedToken);
    setUser(storedUser);

    setFormData({
      name: storedUser.name || "",
      email: storedUser.email || "",
      username: storedUser.username || "",
      org: storedUser.org || "N/A",
      role: storedUser.role || "Admin",
      avatarUrl:
        storedUser.avatarUrl && storedUser.avatarUrl.trim() !== ""
          ? storedUser.avatarUrl
          : DEFAULT_AVATAR,
    });
  }, []);

  // Sync body scroll lock when password modal opens/closes
  useEffect(() => {
    document.body.style.overflow = isModalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isModalOpen]);

  // --- HANDLERS ---
  const handleInputChange = (e) => {
    const { id, value } = e.target;
    const stateKey = id.replace("admin", "").toLowerCase();
    setFormData((prev) => ({ ...prev, [stateKey]: value }));
  };

  const handlePasswordInputChange = (e) => {
    const { id, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [id]: value }));
  };

  const handleAvatarClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert(
        "Upload Limit Exceeded: Please choose a file image under 2MB size.",
      );
      e.target.value = "";
      return;
    }

    setSelectedFileObject(file);
    setFormData((prev) => ({
      ...prev,
      avatarUrl: URL.createObjectURL(file),
    }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    const session = localStorage.getItem("sessionId");
    if (session) {
      alert(
        "Please close active attendance sessions before modifying configuration metadata.",
      );
      return;
    }

    setIsSavingProfile(true);
    setProfileSavingStage("Saving Profile...");

    const updatedFields = {
      name: formData.name.trim(),
      username: formData.username.trim(),
      email: formData.email.trim(),
    };

    if (user?.avatarUrl) {
      updatedFields.avatarUrl = user.avatarUrl;
    }

    try {
      if (selectedFileObject) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(selectedFileObject.type)) {
          alert("Only JPG, PNG, or WebP images are allowed.");
          setIsSavingProfile(false);
          setProfileSavingStage("Save Changes");
          return;
        }

        setProfileSavingStage("Uploading image...");

        const cloudinaryForm = new FormData();
        cloudinaryForm.append("file", selectedFileObject);
        cloudinaryForm.append("upload_preset", CLOUDINARY_PRESET);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
          {
            method: "POST",
            body: cloudinaryForm,
          },
        );

        const cloudData = await cloudRes.json();

        if (!cloudRes.ok) {
          throw new Error(
            cloudData.error?.message || "Cloudinary image upload failed.",
          );
        }

        updatedFields.avatarUrl = cloudData.secure_url;
      }

      setProfileSavingStage("Saving text options...");

      const res = await fetch(
        `${baseApi}api/update/me/${user.id || user._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updatedFields),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to modify dashboard data.");
      }

      const freshUserObj = { ...user, ...data.updatedPerson };
      setUser(freshUserObj);
      localStorage.setItem("user", JSON.stringify(freshUserObj));

      const welcomeHeader = document.getElementById("welcome");
      if (welcomeHeader) {
        welcomeHeader.textContent = `Admin Profile (${freshUserObj.name})`;
      }

      setSelectedFileObject(null);
      alert("🎉 Profile updated successfully without system disruption!");
    } catch (err) {
      console.error(err);
      alert(err.message || "A network error occurred processing requests.");
    } finally {
      setIsSavingProfile(false);
      setProfileSavingStage("Save Changes");
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert("New passwords do not match!");
      return;
    }

    alert(
      "Password update requested. System pipeline verification processing.",
    );
    closePasswordModal();
  };

  const closePasswordModal = () => {
    setIsModalOpen(false);
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  return (
    <>
      <main className="react-profile-container">
        <section className="profile-card animate-slide-up">
          <h2>👤 Update Profile</h2>

          <div className="avatar-container">
            <div
              className="avatar-wrapper"
              id="avatarWrapper"
              onClick={handleAvatarClick}
            >
              <img
                id="avatarPreview"
                src={formData.avatarUrl}
                alt="Profile Picture"
              />
              <div className="avatar-overlay">
                <span>📷 Upload</span>
              </div>
            </div>
            <input
              type="file"
              id="avatarFileInput"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/jpg"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <p className="avatar-hint">
              Click the image container above to select a custom file photo.
            </p>
          </div>

          <form
            id="updateAdminForm"
            className="form-card"
            onSubmit={handleProfileSubmit}
          >
            <div className="form-group">
              <label htmlFor="adminName">Name</label>
              <input
                type="text"
                id="adminName"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="adminEmail">Email</label>
              <input
                type="email"
                id="adminEmail"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="adminUsername">Username</label>
              <input
                type="text"
                id="adminUsername"
                value={formData.username}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="adminOrg">Organisation</label>
              <input
                type="text"
                id="adminOrg"
                value={formData.org}
                placeholder="Organisation..."
                readOnly
              />
            </div>

            <div className="form-group">
              <label htmlFor="adminRole">Role</label>
              <input
                type="text"
                id="adminRole"
                value={formData.role}
                placeholder="Role..."
                readOnly
              />
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={isSavingProfile}
              >
                {profileSavingStage}
              </button>
              <button
                type="button"
                id="openPasswordModalBtn"
                className="btn-link"
                onClick={() => setIsModalOpen(true)}
              >
                🔑 Change Password
              </button>
            </div>
          </form>
        </section>
      </main>

      {/* Password Modal Slide Drawer */}
      <div
        id="passwordModal"
        className={`slide-modal ${isModalOpen ? "show-modal" : ""}`}
      >
        <div className="slide-modal-content">
          <span className="close-btn" onClick={closePasswordModal}>
            &times;
          </span>

          <h3>🔑 Change Password</h3>
          <p className="modal-subtitle">
            Ensure your account stays secure by choosing a strong credential
            configuration.
          </p>

          <form onSubmit={handlePasswordSubmit} className="form-card">
            <div className="form-group">
              <label htmlFor="currentPassword">Current Password</label>
              <input
                type="password"
                id="currentPassword"
                required
                value={passwordData.currentPassword}
                onChange={handlePasswordInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                type="password"
                id="newPassword"
                required
                value={passwordData.newPassword}
                onChange={handlePasswordInputChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                type="password"
                id="confirmPassword"
                required
                value={passwordData.confirmPassword}
                onChange={handlePasswordInputChange}
              />
            </div>

            <button type="submit" className="btn-primary btn-block">
              Update Password
            </button>
          </form>
        </div>
      </div>
      <Footer />
    </>
  );
}
