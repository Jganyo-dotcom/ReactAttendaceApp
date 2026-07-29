import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";
// 🟢 1. IMPORT & REGISTER REQUIRED MODULES FROM CHART.JS
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";

import "../styles/analysis.css"; // Your custom styles file

// Register features for the React wrappers
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);


export default function AnalysisPage() {
  const navigate = useNavigate();
  const [token] = useState(() => localStorage.getItem("token"));

  // 🟢 FIXED STATE INITIALIZER: Safely sniffs and handles raw strings vs json objects
  const [user] = useState(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return null;

    try {
      // If it's a valid JSON object string, parse it cleanly
      return JSON.parse(localUser);
    } catch (e) {
      // 🟢 FALLBACK: If it's just a raw text name string (like "Eli"), wrap it in a safe object template
      return { username: localUser, org: "Default" };
    }
  }); // 👈 Cleaned up the closing bracket here!

  const [selectedDate, setSelectedDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState(null);
  const [genderData, setGenderData] = useState(null);

  // ... Rest of your useEffect and report fetch functions can follow safely below ...

  // --- ASYNCHRONOUS COMPILATION PIPELINES ---
  const handleLoadReports = async () => {
    if (!selectedDate) {
      alert("Please select a date");
      return;
    }

    setIsLoading(true);
    try {
      // 🟢 3. FETCH COMPONENT 1: End-Of-Day Report Matrix
      const resGeneral = await fetch(
        `${baseApi}api/end-of-day-report?date=${selectedDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const dataGeneral = await resGeneral.json();

      // 🟢 4. FETCH COMPONENT 2: Gender Segment Metrics
      const resGender = await fetch(
        `${baseApi}api/gender-report?date=${selectedDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const dataGender = await resGender.json();

      // Handle backend API message errors safely
      if (dataGeneral.message || dataGender.message) {
        alert(dataGeneral.message || dataGender.message);
        setIsLoading(false);
        return;
      }

      // Commit fetched indices cleanly directly to state variables
      setAttendanceData(dataGeneral);
      setGenderData(dataGender);
    } catch (err) {
      console.error("Communication channel pipeline failure:", err);
      alert("Error loading structural reports");
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================================
  // CHART PAYLOAD CONFIGURATIONS (Recomputed automatically on state mutations)
  // ==========================================================================

  // General Attendance Charts Layout Data Map
  const generalChartData = attendanceData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            label: `Attendance for ${attendanceData.date}`,
            data: [attendanceData.present, attendanceData.absent],
            backgroundColor: ["#10b981", "#ef4444"], // Modern emerald/red tech palette
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.05)",
          },
        ],
      }
    : null;

  // Female Metrics Payload Configuration Map
  const femaleChartData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [genderData.females.present, genderData.females.absent],
            backgroundColor: ["#10b981", "#ef4444"],
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.05)",
          },
        ],
      }
    : null;

  // Male Metrics Payload Configuration Map
  const maleChartData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [genderData.males.present, genderData.males.absent],
            backgroundColor: ["#10b981", "#ef4444"],
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.05)",
          },
        ],
      }
    : null;

  // Base options template for clean dark mode scaling grids
  const baseBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "rgba(255, 255, 255, 0.04)" },
        ticks: { color: "#64748b" },
      },
      x: {
        grid: { display: false },
        ticks: { color: "#64748b" },
      },
    },
    plugins: {
      legend: { labels: { color: "#ffffff" } },
    },
  };

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="analysis-layout-grid">
          <section className="analysis-controls-card">
            <h2>🗄️📊 Analysis Overview</h2>

            {/* Input Selection Block Row Layout */}
            <div className="analysis-action-bar">
              <div className="date-input-group">
                <label htmlFor="reportDate">Select Telemetry Date</label>
                <input
                  type="date"
                  id="reportDate"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <button
                onClick={handleLoadReports}
                className="btn-primary-analysis"
                disabled={isLoading}
              >
                {isLoading ? "Querying Data..." : "Load Systems Report"}
              </button>
            </div>
          </section>

          {/* 🟢 GRAPH VISUALIZATION DISPERSION CONTAINER CONTAINER MESH */}
          {attendanceData && genderData ? (
            <div className="charts-display-grid">
              <div className="chart-card-wrapper">
                <h3>Global Metric Share</h3>
                <div className="chart-canvas-box">
                  <Pie data={generalChartData} />
                </div>
              </div>

              <div className="chart-card-wrapper">
                <h3>EOD Absolute Density Distribution</h3>
                <div className="chart-canvas-box">
                  <Bar data={generalChartData} options={baseBarOptions} />
                </div>
              </div>

              <div className="chart-card-wrapper">
                <h3>Female Attendance Distribution</h3>
                <div className="chart-canvas-box">
                  <Pie
                    data={femaleChartData}
                    options={{
                      plugins: {
                        title: {
                          display: true,
                          text: "Females Segment",
                          color: "#94a3b8",
                        },
                      },
                    }}
                  />
                </div>
              </div>

              <div className="chart-card-wrapper">
                <h3>Male Attendance Distribution</h3>
                <div className="chart-canvas-box">
                  <Pie
                    data={maleChartData}
                    options={{
                      plugins: {
                        title: {
                          display: true,
                          text: "Males Segment",
                          color: "#94a3b8",
                        },
                      },
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            // Empty placeholder box to avoid jarring blank layout jumps
            <div className="analysis-empty-state">
              <p>
                Please select a database log timestamp coordinate to compute
                charts metrics telemetry data.
              </p>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
