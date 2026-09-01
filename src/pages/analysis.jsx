import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/footer";
import { baseApi } from "../utils/shared";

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
import "../styles/analysis.css";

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
  const [selectedDate, setSelectedDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState(null);
  const [genderData, setGenderData] = useState(null);

  const handleLoadReports = async () => {
    if (!selectedDate) {
      alert("Please select a date");
      return;
    }

    setIsLoading(true);
    try {
      const [resGeneral, resGender] = await Promise.all([
        fetch(`${baseApi}api/end-of-day-report?date=${selectedDate}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${baseApi}api/gender-report?date=${selectedDate}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const dataGeneral = await resGeneral.json();
      const dataGender = await resGender.json();

      if (dataGeneral.message || dataGender.message) {
        alert(dataGeneral.message || dataGender.message);
        setIsLoading(false);
        return;
      }

      setAttendanceData(dataGeneral);
      setGenderData(dataGender);
    } catch (err) {
      console.error("Telemetry Pipeline Error:", err);
      alert("Error fetching system reports");
    } finally {
      setIsLoading(false);
    }
  };

  // Base Chart Options with Animation Configs
  const baseChartOptions = {
    animation: {
      duration: 1000,
      easing: "easeOutQuart",
    },
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: "#94a3b8",
          font: { weight: "500", size: 12 },
        },
      },
    },
  };

  const baseBarOptions = {
    ...baseChartOptions,
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "rgba(148, 163, 184, 0.08)" },
        ticks: { color: "#94a3b8" },
      },
      x: {
        grid: { display: false },
        ticks: { color: "#94a3b8" },
      },
    },
  };

  // Core Aggregations
  const totalPresent = attendanceData?.present || 0;
  const totalAbsent = attendanceData?.absent || 0;
  const totalLogs = totalPresent + totalAbsent;

  // New Members totals
  const newMembersPresent = genderData
    ? genderData.newMembers.females.present +
      genderData.newMembers.males.present
    : 0;
  const newMembersAbsent = genderData
    ? genderData.newMembers.females.absent + genderData.newMembers.males.absent
    : 0;

  // Parents in Church totals
  const parentsPresent = genderData
    ? genderData.withParentsInChurch.females.present +
      genderData.withParentsInChurch.males.present
    : 0;
  const parentsAbsent = genderData
    ? genderData.withParentsInChurch.females.absent +
      genderData.withParentsInChurch.males.absent
    : 0;

  // 1. Overall Attendance Data
  const generalChartData = attendanceData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            label: "Attendance",
            data: [attendanceData.present, attendanceData.absent],
            backgroundColor: ["#10b981", "#ef4444"],
            borderWidth: 0,
          },
        ],
      }
    : null;

  // 2. Female Segment Data
  const femaleChartData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [genderData.females.present, genderData.females.absent],
            backgroundColor: ["#ec4899", "#9f1239"],
            borderWidth: 0,
          },
        ],
      }
    : null;

  // 3. Male Segment Data
  const maleChartData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [genderData.males.present, genderData.males.absent],
            backgroundColor: ["#3b82f6", "#1e3a8a"],
            borderWidth: 0,
          },
        ],
      }
    : null;

  // 4. New Members Pie Data (Present vs Absent)
  const newMembersPieData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [newMembersPresent, newMembersAbsent],
            backgroundColor: ["#10b981", "#ef4444"],
            borderWidth: 0,
          },
        ],
      }
    : null;

  // 5. Parents in Church Pie Data (Present vs Absent)
  const parentsPieData = genderData
    ? {
        labels: ["Present", "Absent"],
        datasets: [
          {
            data: [parentsPresent, parentsAbsent],
            backgroundColor: ["#10b981", "#ef4444"],
            borderWidth: 0,
          },
        ],
      }
    : null;

  // 6. Demographics Grouped Bar Chart Data (Including Female/Male Present & Absent)
  const demographicsBarData = genderData
    ? {
        labels: ["New Members", "Parents in Church"],
        datasets: [
          {
            label: "Female Present",
            data: [
              genderData.newMembers.females.present,
              genderData.withParentsInChurch.females.present,
            ],
            backgroundColor: "#ec4899",
          },
          {
            label: "Female Absent",
            data: [
              genderData.newMembers.females.absent,
              genderData.withParentsInChurch.females.absent,
            ],
            backgroundColor: "#9f1239",
          },
          {
            label: "Male Present",
            data: [
              genderData.newMembers.males.present,
              genderData.withParentsInChurch.males.present,
            ],
            backgroundColor: "#3b82f6",
          },
          {
            label: "Male Absent",
            data: [
              genderData.newMembers.males.absent,
              genderData.withParentsInChurch.males.absent,
            ],
            backgroundColor: "#1e3a8a",
          },
        ],
      }
    : null;

  return (
    <div className="dashboard-view-wrapper">
      <div className="dashboard-inner-scaffold">
        <main className="analysis-layout-grid">
          {/* Action Header Block */}
          <section className="analysis-controls-card animate-fade-in">
            <h2>🗄️📊 Telemetry & Analytics Overview</h2>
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

          {attendanceData && genderData ? (
            <div className="analytics-stream-container">
              {/* STAGE 1: GLOBAL TOTAL ATTENDANCE */}
              <section className="analytics-section animate-slide-up delay-1">
                <h3 className="section-title">
                  1. Overall Attendance Breakdown
                </h3>

                <div className="kpi-cards-grid">
                  <div className="kpi-card total">
                    <h4>Total Logged</h4>
                    <p className="kpi-value">{totalLogs}</p>
                  </div>
                  <div className="kpi-card present">
                    <h4>Total Present</h4>
                    <p className="kpi-value">{totalPresent}</p>
                  </div>
                  <div className="kpi-card absent">
                    <h4>Total Absent</h4>
                    <p className="kpi-value">{totalAbsent}</p>
                  </div>
                </div>

                <div className="charts-display-grid">
                  <div className="chart-card-wrapper">
                    <h3>Global Metric Share</h3>
                    <div className="chart-canvas-box">
                      <Pie data={generalChartData} options={baseChartOptions} />
                    </div>
                  </div>
                  <div className="chart-card-wrapper">
                    <h3>EOD Volume Distribution</h3>
                    <div className="chart-canvas-box">
                      <Bar data={generalChartData} options={baseBarOptions} />
                    </div>
                  </div>
                </div>
              </section>

              {/* STAGE 2: GENDER DISTRIBUTION */}
              <section className="analytics-section animate-slide-up delay-2">
                <h3 className="section-title">
                  2. Gender Metrics Segmentation
                </h3>

                <div className="kpi-cards-grid">
                  <div className="kpi-card female">
                    <h4>Females Present</h4>
                    <p className="kpi-value">{genderData.females.present}</p>
                  </div>
                  <div className="kpi-card male">
                    <h4>Males Present</h4>
                    <p className="kpi-value">{genderData.males.present}</p>
                  </div>
                </div>

                <div className="charts-display-grid">
                  <div className="chart-card-wrapper">
                    <h3>Female Attendance Distribution</h3>
                    <div className="chart-canvas-box">
                      <Pie data={femaleChartData} options={baseChartOptions} />
                    </div>
                  </div>
                  <div className="chart-card-wrapper">
                    <h3>Male Attendance Distribution</h3>
                    <div className="chart-canvas-box">
                      <Pie data={maleChartData} options={baseChartOptions} />
                    </div>
                  </div>
                </div>
              </section>

              {/* STAGE 3: DEMOGRAPHICS (NEW MEMBERS & PARENTS) */}
              <section className="analytics-section animate-slide-up delay-3">
                <h3 className="section-title">
                  3. Sub-Demographics & Member Categories
                </h3>

                <div className="kpi-cards-grid">
                  <div className="kpi-card present">
                    <h4>New Members (Present / Absent)</h4>
                    <p className="kpi-value">
                      {newMembersPresent} / {newMembersAbsent}
                    </p>
                  </div>
                  <div className="kpi-card present">
                    <h4>Parents in Church (Present / Absent)</h4>
                    <p className="kpi-value">
                      {parentsPresent} / {parentsAbsent}
                    </p>
                  </div>
                </div>

                {/* Pie Charts for New Members & Parents in Church */}
                <div
                  className="charts-display-grid"
                  style={{ marginBottom: "24px" }}
                >
                  <div className="chart-card-wrapper">
                    <h3>New Members (Present vs Absent)</h3>
                    <div className="chart-canvas-box">
                      <Pie
                        data={newMembersPieData}
                        options={baseChartOptions}
                      />
                    </div>
                  </div>
                  <div className="chart-card-wrapper">
                    <h3>Parents in Church (Present vs Absent)</h3>
                    <div className="chart-canvas-box">
                      <Pie data={parentsPieData} options={baseChartOptions} />
                    </div>
                  </div>
                </div>

                {/* Full Breakdown Bar Chart */}
                <div className="charts-display-grid">
                  <div className="chart-card-wrapper full-width">
                    <h3>Demographics Detailed Gender & Attendance Matrix</h3>
                    <div
                      className="chart-canvas-box"
                      style={{ maxWith: "100%", height: "340px" }}
                    >
                      <Bar
                        data={demographicsBarData}
                        options={baseBarOptions}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : (
            <div className="analysis-empty-state animate-fade-in">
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
