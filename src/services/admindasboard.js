

  // Enforce Specific Structural Organization Logic Settings
  if (user.org === "Teens") {
    const visaLevelsEl = document.getElementById("VisaLevels");
    if (visaLevelsEl) {
      visaLevelsEl.style.display = "none";
      visaLevelsEl.removeAttribute("required");
    }
  }

  // Loader State Controllers
  function showLoader() {
    const overlay = document.getElementById("loaderOverlay");
    if (overlay) overlay.style.display = "flex";
  }

  function hideLoader() {
    const overlay = document.getElementById("loaderOverlay");
    if (overlay) overlay.style.display = "none";
  }

  function capitalise(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }



  // Primary Creation Form Submission Handlers
  const form = document.getElementById("createPersonForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const person = {
        name: capitalise(document.getElementById("name").value),
        department: capitalise(document.getElementById("department").value),
        gender: document.getElementById("gender").value,
        isNewMember: toggle ? toggle.checked : false,
      };

      const contact = document.getElementById("contact").value.trim();
      if (contact.length > 0) {
        person.contact = contact;
      }

      if (user.org !== "Teens") {
        const visaLevelsEl = document.getElementById("VisaLevels");
        if (visaLevelsEl) {
          person.level = visaLevelsEl.value;
        }
      }

      try {
        showLoader();
        const res = await fetch(`${API_BASE_URL}api/create-person`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(person),
        });

        const data = await res.json();
        hideLoader();

        if (!res.ok) {
          alert(data.message || data.error || "Failed to create person");
          return;
        }

        alert(data.message || "Person created successfully!");
        form.reset();
        if (banner) banner.classList.remove("show"); // Standard Reset Visuals
      } catch (err) {
        hideLoader();
        console.error("Network handling stack execution issues detected:", err);
        alert("Network error!");
      }
    });
  }

  // Account Self-Destruct Operations Handler Block logic
  const deleteAccountBtn = document.getElementById("deleteAccount");
  if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener("click", async () => {
      const confirmed = confirm(
        "Are you sure you want to delete your account? This action cannot be undone.",
      );
      if (!confirmed) return;

      try {
        const activeToken =
          sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${API_BASE_URL}api/admin/${user.id}/delete`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`,
          },
        });

        if (res.ok) {
          alert("Account successfully deleted.");
          localStorage.clear();
          sessionStorage.clear();
          window.location.href = "auth.html";
        } else {
          const data = await res.json();
          alert(`Error deleting account: ${data.message}`);
        }
      } catch (err) {
        console.error("Delete target security context execution error:", err);
        alert("Server error deleting account");
      }
    });
  }

  console.log("Dashboard system modules loaded cleanly.");

