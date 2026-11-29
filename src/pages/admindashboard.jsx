import React, { useState } from "react";
import Footer from "../components/footer";
import toast from "react-hot-toast";
import { baseApi } from "../utils/shared";
import "../styles/admindashbaord.css";

const DEPARTMENTS = [
  { value: "Counselling", label: "Counselling" },
  { value: "Prayer", label: "Prayer" },
  { value: "Divine Ex", label: "Divine Ex" },
  { value: "Ushering", label: "Ushering" },
  { value: "Technical", label: "Technical" },
  { value: "Welfare", label: "Welfare" },
  { value: "Media", label: "Media" },
  { value: "Music", label: "Music" },
  { value: "Outreach", label: "Outreach" },
  { value: "School of the word", label: "School of The Word" },
  { value: "Protocol", label: "Protocol" },
  { value: "Instrumentalist", label: "Instrumentalist" },
  { value: "DODept", label: "Digital Operations Department" },
];

const LEVELS = [
  { value: "L 100", label: "L 100" },
  { value: "L 200", label: "L 200" },
  { value: "L 300", label: "L 300" },
  { value: "L 400", label: "L 400" },
  { value: "5th year", label: "5th year" },
  { value: "6th year", label: "6th year" },
  { value: "Masters", label: "Masters" },
];

export default function MainDashboard() {
  const savedUserString = localStorage.getItem("user");
  const user = savedUserString ? JSON.parse(savedUserString) : null;
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    dob: "",
    department: "",
    gender: "",
    visaLevel: "",
    contact: "",
    isNewMember: false,
    isVisitor: false,
    hasParentInChurch: false,
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const capitalise = (str) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const handleInputChange = (e) => {
    const { id, value, type, checked } = e.target;

    if (type === "checkbox") {
      if (id === "isNewMember" && checked) {
        if (formData.isVisitor) {
          toast(
            "Switched to New Member: A person cannot be both a Visitor and a New Member. New Member means they are joining the church.",
            { icon: "ℹ️" },
          );
        } else {
          toast("New Member selected: This person is joining the church.", {
            icon: "✨",
          });
        }
        setFormData((prev) => ({
          ...prev,
          isNewMember: true,
          isVisitor: false,
        }));
        return;
      }

      if (id === "isVisitor" && checked) {
        if (formData.isNewMember) {
          toast(
            "Switched to Visitor: A person cannot be both a New Member and a Visitor. Visitor means they are only visiting.",
            { icon: "ℹ️" },
          );
        } else {
          toast("Visitor selected: This person is visiting the church.", {
            icon: "👋",
          });
        }
        setFormData((prev) => ({
          ...prev,
          isVisitor: true,
          isNewMember: false,
        }));
        return;
      }
    }

    setFormData((prev) => ({
      ...prev,
      [id]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    if (formData.isNewMember && formData.isVisitor) {
      toast.error(
        "A person cannot be both a New Member and a Visitor. Please select only one.",
      );
      return;
    }

    setIsProcessing(true);

    const person = {
      name: capitalise(formData.name),
      department: capitalise(formData.department),
      gender: formData.gender,
      isNewMember: formData.isNewMember,
      isVisitor: formData.isVisitor,
      hasParentInChurch: formData.hasParentInChurch,
    };

    const email = formData.email.trim();
    if (email.length > 0) {
      person.email = email.toLowerCase();
    }

    if (formData.dob) {
      person.dob = formData.dob;
    }

    const contact = formData.contact.trim();
    if (contact.length > 0) {
      person.contact = contact;
    }

    if (user?.org !== "Teens") {
      person.level = formData.visaLevel;
    }

    try {
      const res = await fetch(`${baseApi}api/create-person`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(person),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || data.error || "Failed to create person");
        return;
      }

      toast.success(data.message || "Person created successfully!");

      setFormData({
        name: "",
        email: "",
        dob: "",
        department: "",
        gender: "",
        visaLevel: "",
        contact: "",
        isNewMember: false,
        isVisitor: false,
        hasParentInChurch: false,
      });
    } catch (err) {
      console.error("Network handling execution issue:", err);
      toast.error("Network error!");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="dashboard-grid-container">
          <section>
            <h2>➕ Create Person</h2>

            <form onSubmit={handleFormSubmit} className="form-card">
              {(formData.isNewMember ||
                formData.isVisitor ||
                formData.hasParentInChurch) && (
                <div id="dynamicBanner" className="new-member-banner">
                  {formData.isNewMember && formData.hasParentInChurch && (
                    <span>
                      ✨ Welcome! This person is a <strong>New Member</strong>{" "}
                      (joining the church) and has{" "}
                      <strong>Parents in the Church</strong>.
                    </span>
                  )}
                  {formData.isNewMember && !formData.hasParentInChurch && (
                    <span>
                      ✨ Welcome! This person is marked as a{" "}
                      <strong>New Member</strong> (joining the church).
                    </span>
                  )}
                  {formData.isVisitor && formData.hasParentInChurch && (
                    <span>
                      👋 Welcome! This person is a <strong>Visitor</strong>{" "}
                      (visiting the church) and has{" "}
                      <strong>Parents in the Church</strong>.
                    </span>
                  )}
                  {formData.isVisitor && !formData.hasParentInChurch && (
                    <span>
                      👋 Welcome! This person is marked as a{" "}
                      <strong>Visitor</strong> (visiting the church).
                    </span>
                  )}
                  {!formData.isNewMember &&
                    !formData.isVisitor &&
                    formData.hasParentInChurch && (
                      <span>
                        👨‍👩‍👧 This person has{" "}
                        <strong>Parents in the Church</strong>.
                      </span>
                    )}
                </div>
              )}

              {/* Compact 2-Column Grid */}
              <div className="form-fields-grid">
                {/* Full Width: Full Name */}
                <div className="form-group form-group-full">
                  <label htmlFor="name" className="field-label">
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter full name"
                    required
                    disabled={isProcessing}
                  />
                </div>

                {/* Left: Email */}
                <div className="form-group">
                  <label htmlFor="email" className="field-label">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Optional (for birthdays)"
                    disabled={isProcessing}
                  />
                </div>

                {/* Right: Date of Birth */}
                <div className="form-group">
                  <label htmlFor="dob" className="field-label">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    id="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    disabled={isProcessing}
                  />
                </div>

                {/* Left: Department */}
                <div className="form-group">
                  <label htmlFor="department" className="field-label">
                    Department
                  </label>
                  <select
                    id="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    required
                    disabled={isProcessing}
                  >
                    <option value="">-- Select Department --</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept.value} value={dept.value}>
                        {dept.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Right: Gender */}
                <div className="form-group">
                  <label htmlFor="gender" className="field-label">
                    Gender
                  </label>
                  <select
                    id="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    required
                    disabled={isProcessing}
                  >
                    <option value="">-- Select Gender --</option>
                    <option value="F">Female</option>
                    <option value="M">Male</option>
                  </select>
                </div>

                {/* Left (if not Teens): Level */}
                {user?.org !== "Teens" && (
                  <div className="form-group">
                    <label htmlFor="visaLevel" className="field-label">
                      Academic Level
                    </label>
                    <select
                      id="visaLevel"
                      value={formData.visaLevel}
                      onChange={handleInputChange}
                      required
                      disabled={isProcessing}
                    >
                      <option value="">-- Select Level --</option>
                      {LEVELS.map((lvl) => (
                        <option key={lvl.value} value={lvl.value}>
                          {lvl.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Right (or full width if Teens): Contact */}
                <div
                  className={`form-group ${
                    user?.org === "Teens" ? "form-group-full" : ""
                  }`}
                >
                  <label htmlFor="contact" className="field-label">
                    Phone Contact
                  </label>
                  <input
                    type="text"
                    id="contact"
                    value={formData.contact}
                    onChange={handleInputChange}
                    placeholder="e.g. 050 123 4567"
                    disabled={isProcessing}
                  />
                </div>
              </div>

              <div className="toggles-group">
                <div className="form-group toggle-container toggle-item">
                  <label className="switch">
                    <input
                      type="checkbox"
                      id="isNewMember"
                      checked={formData.isNewMember}
                      onChange={handleInputChange}
                      disabled={isProcessing}
                    />
                    <span className="slider round"></span>
                  </label>
                  <span className="toggle-label">New member?</span>
                </div>

                <div className="form-group toggle-container toggle-item">
                  <label className="switch">
                    <input
                      type="checkbox"
                      id="isVisitor"
                      checked={formData.isVisitor}
                      onChange={handleInputChange}
                      disabled={isProcessing}
                    />
                    <span className="slider round"></span>
                  </label>
                  <span className="toggle-label">Visitor?</span>
                </div>

                <div className="form-group toggle-container toggle-item">
                  <label className="switch">
                    <input
                      type="checkbox"
                      id="hasParentInChurch"
                      checked={formData.hasParentInChurch}
                      onChange={handleInputChange}
                      disabled={isProcessing}
                    />
                    <span className="slider round"></span>
                  </label>
                  <span className="toggle-label">Parents in church?</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary btn-with-loader"
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <span className="btn-loader-content">
                    <svg
                      className="btn-spinner-icon"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        stroke="rgba(0, 0, 0, 0.3)"
                        strokeWidth="3.5"
                      />
                      <path
                        d="M12 3a9 9 0 0 1 9 9"
                        stroke="#ffffff"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>Creating Person...</span>
                  </span>
                ) : (
                  "Create Person"
                )}
              </button>
            </form>
          </section>
        </main>
      </div>

      <Footer />
    </div>
  );
}
