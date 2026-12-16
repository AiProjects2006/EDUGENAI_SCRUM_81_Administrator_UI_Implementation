import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    Award,
    BookOpen,
    Calculator,
    CheckCircle2,
    Cpu,
    Download,
    FileSpreadsheet,
    GraduationCap,
    Layers,
    Leaf,
    Printer,
    RefreshCw,
    Sparkles,
    Users
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import BackofficeLayout from "../../../components/layout/BackofficeLayout.jsx";
import {
    EMPTY_ADMIN_ANALYTICS_REPORTS,
    exportAdminReportCsv,
    fetchUnifiedAdminAnalyticsReports
} from "../../../services/reportService";

import "./AdminAnalyticsReports.css";

const num = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const fmt = (value) => Math.round(num(value)).toLocaleString();

const SUBJECT_META = {
    "Environmental Studies": { color: "#7C3AED", soft: "#F3E8FF", Icon: Leaf },
    Mathematics: { color: "#EC4899", soft: "#FCE7F3", Icon: Calculator },
    ICT: { color: "#0EA5E9", soft: "#E0F2FE", Icon: Cpu }
};

const REPORT_PRESETS = [
    {
        id: "summary",
        title: "Platform Summary",
        subtitle: "Learners, courses & overall score",
        badge: "Most used"
    },
    {
        id: "performance",
        title: "Subject Performance",
        subtitle: "Scores & Map vs AI activity mix",
        badge: "Learning"
    },
    {
        id: "courses",
        title: "Course Library Status",
        subtitle: "Published, draft & archived counts",
        badge: "Content"
    }
];

function HealthGauge({ score, label }) {
    const safeScore = Math.max(0, Math.min(100, Math.round(num(score))));
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const strokeOffset = circumference - (safeScore / 100) * circumference;

    return (
        <div className="ar-gauge" aria-label={`Platform health ${safeScore} out of 100`}>
            <svg viewBox="0 0 132 132" className="ar-gauge-svg">
                <defs>
                    <linearGradient id="adminHealthGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="55%" stopColor="#C4B5FD" />
                        <stop offset="100%" stopColor="#F472B6" />
                    </linearGradient>
                </defs>
                <circle className="ar-gauge-track" cx="66" cy="66" r={radius} />
                <circle
                    className="ar-gauge-fill"
                    cx="66"
                    cy="66"
                    r={radius}
                    stroke="url(#adminHealthGrad)"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                />
            </svg>
            <div className="ar-gauge-center">
                <strong>{safeScore}</strong>
                <span>/ 100</span>
            </div>
            <div className="ar-gauge-tag">{label || "Ready"}</div>
        </div>
    );
}

function AdminAnalyticsReports() {
    const [payload, setPayload] = useState(EMPTY_ADMIN_ANALYTICS_REPORTS);
    const [source, setSource] = useState("loading");
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [mixTab, setMixTab] = useState("learning");
    const [selectedReport, setSelectedReport] = useState("summary");
    const [exportingType, setExportingType] = useState("");
    const [toast, setToast] = useState("");

    const showToast = useCallback((message) => {
        setToast(message);
        window.setTimeout(() => setToast(""), 2800);
    }, []);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await fetchUnifiedAdminAnalyticsReports();
            if (result?.data) {
                setPayload(result.data);
                setSource(result.source || "live");
                setErrorMessage(result.source === "live" ? "" : result.error || "");
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadData();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadData]);

    const summary = payload.summary || EMPTY_ADMIN_ANALYTICS_REPORTS.summary;
    const subjects = useMemo(
        () => (Array.isArray(payload.subjectSnapshot) ? payload.subjectSnapshot : []),
        [payload.subjectSnapshot]
    );
    const courseMix = payload.courseMix || EMPTY_ADMIN_ANALYTICS_REPORTS.courseMix;
    const learningSplit = payload.learningModeSplit || EMPTY_ADMIN_ANALYTICS_REPORTS.learningModeSplit;
    const insights = payload.insights || EMPTY_ADMIN_ANALYTICS_REPORTS.insights;
    const connected = payload.connectedServices || EMPTY_ADMIN_ANALYTICS_REPORTS.connectedServices;

    const hasSubjectData = useMemo(
        () =>
            subjects.some(
                (s) =>
                    num(s.courses) > 0 ||
                    num(s.enrollments) > 0 ||
                    num(s.activitiesDone) > 0 ||
                    num(s.averageScore) > 0
            ),
        [subjects]
    );

    const topSubjectDisplay = hasSubjectData && insights.topSubject ? insights.topSubject : "—";

    const mixChart = useMemo(() => {
        if (mixTab === "courses") {
            const published = num(courseMix.published);
            const draft = num(courseMix.draft);
            const archived = num(courseMix.archived);
            const rawTotal = published + draft + archived;
            const denom = Math.max(rawTotal, 1);
            return {
                hasData: rawTotal > 0,
                centerValue: fmt(num(courseMix.total, rawTotal)),
                centerLabel: "courses",
                data: [
                    { name: "Published", value: published, color: "#7C3AED", share: rawTotal > 0 ? Math.round((published / denom) * 100) : 0 },
                    { name: "Draft / Review", value: draft, color: "#F59E0B", share: rawTotal > 0 ? Math.round((draft / denom) * 100) : 0 },
                    { name: "Archived", value: archived, color: "#CBD5E1", share: rawTotal > 0 ? Math.round((archived / denom) * 100) : 0 }
                ]
            };
        }

        if (mixTab === "people") {
            const students = num(summary.totalStudents);
            const creators = num(summary.totalCreators);
            const rawTotal = students + creators;
            const denom = Math.max(rawTotal, 1);
            return {
                hasData: rawTotal > 0,
                centerValue: fmt(num(summary.totalUsers, rawTotal)),
                centerLabel: "people",
                data: [
                    { name: "Learners", value: students, color: "#7C3AED", share: rawTotal > 0 ? Math.round((students / denom) * 100) : 0 },
                    { name: "Creators", value: creators, color: "#EC4899", share: rawTotal > 0 ? Math.round((creators / denom) * 100) : 0 }
                ]
            };
        }

        const mapCount = num(learningSplit.mapCount);
        const aiCount = num(learningSplit.aiCount);
        const rawTotal = mapCount + aiCount;
        return {
            hasData: rawTotal > 0,
            centerValue: rawTotal > 0 ? `${num(learningSplit.mapPercent)}%` : "0%",
            centerLabel: "map mode",
            data: [
                { name: "Quest Map", value: mapCount, displayValue: mapCount, color: "#7C3AED", share: rawTotal > 0 ? num(learningSplit.mapPercent) : 0 },
                { name: "AI Practice", value: aiCount, displayValue: aiCount, color: "#EC4899", share: rawTotal > 0 ? num(learningSplit.aiPercent) : 0 }
            ]
        };
    }, [mixTab, courseMix, summary, learningSplit]);

    const previewItems = useMemo(() => {
        if (selectedReport === "performance") {
            return [
                { label: "Avg Score", value: `${num(summary.overallAverageScore).toFixed(1)}%` },
                { label: "Top Subject", value: topSubjectDisplay },
                { label: "Quest Map Done", value: fmt(summary.mapActivitiesDone) },
                { label: "AI Practice Done", value: fmt(summary.aiGeneratedActivitiesDone) }
            ];
        }
        if (selectedReport === "courses") {
            return [
                { label: "Total Courses", value: fmt(summary.totalCourses) },
                { label: "Published", value: fmt(summary.publishedCourses) },
                { label: "Draft / Review", value: fmt(summary.draftCourses) },
                { label: "Archived", value: fmt(summary.archivedCourses) }
            ];
        }
        return [
            { label: "Health Score", value: `${Math.round(num(summary.platformHealthScore))}/100` },
            { label: "Learners", value: fmt(summary.totalStudents) },
            { label: "Live Courses", value: fmt(summary.publishedCourses) },
            { label: "Enrollments", value: fmt(summary.totalEnrollments) }
        ];
    }, [selectedReport, summary, topSubjectDisplay]);

    const handleDownloadCsv = async (type = selectedReport) => {
        setExportingType(type);
        try {
            const csvText = await exportAdminReportCsv(type, payload);
            const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `edugenai-admin-${type}-report.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            showToast("CSV report downloaded.");
        } finally {
            setExportingType("");
        }
    };

    const handlePrintPdf = (type = selectedReport) => {
        const preset = REPORT_PRESETS.find((r) => r.id === type) || REPORT_PRESETS[0];
        const generatedDate = payload.generatedAt
            ? new Date(payload.generatedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric"
              })
            : "Live Snapshot";

        const subjectRowsHtml = subjects.length > 0
            ? subjects
                  .map(
                      (s) => `
                <tr>
                    <td>${s.subject}</td>
                    <td>${fmt(s.courses)}</td>
                    <td>${fmt(s.enrollments)}</td>
                    <td>${num(s.averageScore).toFixed(1)}%</td>
                </tr>`
                  )
                  .join("")
            : `<tr><td colspan="4">No subject metrics recorded yet.</td></tr>`;

        const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>EduGen AI — ${preset.title}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1B1030; margin: 36px; }
  .top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #7C3AED; padding-bottom: 14px; margin-bottom: 24px; }
  .brand { font-size: 12px; font-weight: 700; letter-spacing: 1.5px; color: #7C3AED; text-transform: uppercase; }
  h1 { margin: 4px 0 0; font-size: 24px; }
  .date { color: #6B5B82; font-size: 13px; }
  .lead { background: #F5F3FF; border-left: 4px solid #7C3AED; padding: 12px 16px; border-radius: 8px; margin-bottom: 22px; font-size: 14px; }
  .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .card { border: 1px solid #E9D5FF; border-radius: 10px; padding: 14px; }
  .card span { display: block; font-size: 11px; color: #6B5B82; font-weight: 600; text-transform: uppercase; }
  .card strong { display: block; font-size: 22px; margin-top: 4px; color: #1B1030; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #EDE9FE; font-size: 13px; }
  th { background: #FAF8FF; color: #5B21B6; font-size: 11px; text-transform: uppercase; }
</style>
</head>
<body>
  <div class="top">
    <div>
      <div class="brand">EduGen AI · Admin Portal</div>
      <h1>${preset.title}</h1>
    </div>
    <div class="date">Generated ${generatedDate}</div>
  </div>
  <div class="lead">${insights.headline || "Live platform performance summary."}</div>
  <div class="cards">
    ${previewItems.map((item) => `<div class="card"><span>${item.label}</span><strong>${item.value}</strong></div>`).join("")}
  </div>
  <h3>Subject Overview</h3>
  <table>
    <thead><tr><th>Subject</th><th>Courses</th><th>Enrollments</th><th>Average Score</th></tr></thead>
    <tbody>${subjectRowsHtml}</tbody>
  </table>
</body>
</html>`;

        const win = window.open("", "_blank", "width=880,height=720");
        if (!win) {
            showToast("Allow pop-ups to print or save as PDF.");
            return;
        }
        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
    };

    const liveLabel =
        source === "loading"
            ? "Connecting..."
            : source === "live"
            ? `Live · ${num(connected.connectedCount)}/${num(connected.totalServices, 5)} services`
            : "Backend offline";

    const updatedLabel = payload.generatedAt
        ? `Updated ${new Date(payload.generatedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric"
          })}`
        : "Not synced yet";

    const serviceStatusList = [
        { key: "userService", label: "Users" },
        { key: "courseService", label: "Courses" },
        { key: "enrollmentService", label: "Enrollments" },
        { key: "activityService", label: "Activities" },
        { key: "progressService", label: "Progress" }
    ];

    return (
        <BackofficeLayout>
            <section className="ar-page">
                <header className="ar-header">
                    <div>
                        <span className="ar-eyebrow">ADMIN PORTAL</span>
                        <h1>Analytics &amp; Reports</h1>
                        <p>Live platform metrics with one-click shareable reports.</p>
                    </div>

                    <div className="ar-header-actions">
                        <span
                            className={`ar-live-pill ${source !== "live" ? "is-offline" : ""}`}
                            title="Connected via API Gateway → Backoffice API → Platform Microservices"
                        >
                            <span className="ar-live-dot" />
                            {liveLabel}
                        </span>

                        <button
                            type="button"
                            className="ar-icon-btn"
                            onClick={loadData}
                            disabled={isLoading}
                            title="Refresh live data"
                        >
                            <RefreshCw size={15} className={isLoading ? "ar-spin" : ""} />
                        </button>

                        <button
                            type="button"
                            className="ar-primary-btn"
                            onClick={() => handleDownloadCsv("summary")}
                            disabled={Boolean(exportingType) || source !== "live"}
                        >
                            <Download size={15} />
                            Quick Report
                        </button>
                    </div>
                </header>

                {errorMessage && (
                    <div className="ar-offline-banner" role="alert">
                        <AlertCircle size={16} />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {toast && (
                    <div className="ar-toast" role="status">
                        <CheckCircle2 size={15} />
                        <span>{toast}</span>
                    </div>
                )}

                {/* Creative Hero: Platform Pulse */}
                <div className="ar-hero">
                    <div className="ar-hero-copy">
                        <span className="ar-hero-kicker">
                            <Sparkles size={13} /> PLATFORM PULSE
                        </span>
                        <h2>{insights.headline}</h2>

                        <div className="ar-hero-chips">
                            <span className="ar-chip">
                                <Award size={14} />
                                Top subject: <strong>{topSubjectDisplay}</strong>
                            </span>
                            <span className="ar-chip">
                                <BookOpen size={14} />
                                <strong>{fmt(summary.publishedCourses)}</strong> courses live
                            </span>
                            <span className="ar-chip">
                                <GraduationCap size={14} />
                                <strong>{fmt(summary.totalCreators)}</strong> creators
                            </span>
                        </div>

                        <div className="ar-arch-strip" aria-label="Connected backend services">
                            {serviceStatusList.map((svc) => (
                                <span
                                    key={svc.key}
                                    className={`ar-svc-dot ${connected[svc.key] ? "is-on" : ""}`}
                                >
                                    <i />
                                    {svc.label}
                                </span>
                            ))}
                        </div>
                    </div>

                    <HealthGauge score={summary.platformHealthScore} label={summary.healthLabel} />
                </div>

                {/* 4 Simple, High-Clarity KPI Cards */}
                <div className="ar-kpi-grid">
                    <article className="ar-kpi-card">
                        <div className="ar-kpi-icon violet"><Users size={19} /></div>
                        <div className="ar-kpi-body">
                            <span>Learners</span>
                            <strong>{fmt(summary.totalStudents)}</strong>
                            <small>{fmt(summary.activeStudents)} active right now</small>
                        </div>
                    </article>

                    <article className="ar-kpi-card">
                        <div className="ar-kpi-icon blue"><BookOpen size={19} /></div>
                        <div className="ar-kpi-body">
                            <span>Courses</span>
                            <strong>{fmt(summary.totalCourses)}</strong>
                            <small>{fmt(summary.publishedCourses)} published · {fmt(summary.draftCourses)} draft</small>
                        </div>
                    </article>

                    <article className="ar-kpi-card">
                        <div className="ar-kpi-icon pink"><Layers size={19} /></div>
                        <div className="ar-kpi-body">
                            <span>Enrollments</span>
                            <strong>{fmt(summary.totalEnrollments)}</strong>
                            <small>{num(summary.enrollmentActiveRate)}% active &amp; completed</small>
                        </div>
                    </article>

                    <article className="ar-kpi-card">
                        <div className="ar-kpi-icon green"><Award size={19} /></div>
                        <div className="ar-kpi-body">
                            <span>Average Score</span>
                            <strong>{num(summary.overallAverageScore).toFixed(0)}%</strong>
                            <small>Map {num(summary.averageMapScore).toFixed(0)}% · AI {num(summary.averagePracticeScore).toFixed(0)}%</small>
                        </div>
                    </article>
                </div>

                {/* 2 Creative Visual Cards */}
                <div className="ar-visual-grid">
                    {/* Left: Subject Snapshot */}
                    <article className="ar-card">
                        <div className="ar-card-head">
                            <div>
                                <span className="ar-eyebrow">BY SUBJECT</span>
                                <h2>How each subject is doing</h2>
                            </div>
                            <span className="ar-pill-muted">Score &amp; reach</span>
                        </div>

                        {subjects.length === 0 ? (
                            <div className="ar-empty-state">
                                No live subject metrics recorded yet. Data will populate automatically once courses and progress are active.
                            </div>
                        ) : (
                            <div className="ar-subject-list">
                                {subjects.slice(0, 4).map((item) => {
                                    const meta = SUBJECT_META[item.subject] || {
                                        color: "#7C3AED",
                                        soft: "#F3E8FF",
                                        Icon: BookOpen
                                    };
                                    const Icon = meta.Icon;
                                    const score = Math.min(100, Math.max(0, num(item.averageScore)));

                                    return (
                                        <div className="ar-subject-item" key={item.subject}>
                                            <div className="ar-subject-top">
                                                <div className="ar-subject-name">
                                                    <span
                                                        className="ar-subject-badge"
                                                        style={{ background: meta.soft, color: meta.color }}
                                                    >
                                                        <Icon size={15} />
                                                    </span>
                                                    <div>
                                                        <strong>{item.subject}</strong>
                                                        <small>
                                                            {fmt(item.courses)} courses · {fmt(item.enrollments)} enrollments
                                                        </small>
                                                    </div>
                                                </div>
                                                <span className="ar-score-pill" style={{ color: meta.color, background: meta.soft }}>
                                                    {score > 0 ? `${score.toFixed(0)}%` : "0%"}
                                                </span>
                                            </div>

                                            <div className="ar-bar-track">
                                                <span
                                                    className="ar-bar-fill"
                                                    style={{
                                                        width: `${score > 0 ? Math.max(score, 4) : 0}%`,
                                                        background: meta.color
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </article>

                    {/* Right: Creative Interactive Mix Donut with 3-Mode Switcher */}
                    <article className="ar-card">
                        <div className="ar-card-head">
                            <div>
                                <span className="ar-eyebrow">QUICK BREAKDOWN</span>
                                <h2>Platform mix</h2>
                            </div>

                            <div className="ar-seg-control" role="tablist" aria-label="Breakdown view">
                                <button
                                    type="button"
                                    className={mixTab === "learning" ? "is-active" : ""}
                                    onClick={() => setMixTab("learning")}
                                >
                                    Learning
                                </button>
                                <button
                                    type="button"
                                    className={mixTab === "courses" ? "is-active" : ""}
                                    onClick={() => setMixTab("courses")}
                                >
                                    Courses
                                </button>
                                <button
                                    type="button"
                                    className={mixTab === "people" ? "is-active" : ""}
                                    onClick={() => setMixTab("people")}
                                >
                                    People
                                </button>
                            </div>
                        </div>

                        <div className="ar-donut-layout">
                            <div className="ar-donut-box">
                                {mixChart.hasData ? (
                                    <ResponsiveContainer width="100%" height={186}>
                                        <PieChart>
                                            <Pie
                                                data={mixChart.data}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={56}
                                                outerRadius={78}
                                                paddingAngle={4}
                                                stroke="none"
                                            >
                                                {mixChart.data.map((entry) => (
                                                    <Cell key={entry.name} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                formatter={(value, name, item) => {
                                                    const shown = item?.payload?.displayValue ?? value;
                                                    return [fmt(shown), name];
                                                }}
                                                contentStyle={{
                                                    borderRadius: "10px",
                                                    border: "1px solid #EDE9FE",
                                                    fontSize: "12px"
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="ar-donut-empty-ring" />
                                )}
                                <div className="ar-donut-center">
                                    <strong>{mixChart.centerValue}</strong>
                                    <span>{mixChart.hasData ? mixChart.centerLabel : "no data yet"}</span>
                                </div>
                            </div>

                            <div className="ar-donut-legend">
                                {mixChart.data.map((entry) => (
                                    <div className="ar-legend-row" key={entry.name}>
                                        <span className="ar-legend-label">
                                            <i style={{ background: entry.color }} />
                                            {entry.name}
                                        </span>
                                        <strong>{fmt(entry.displayValue ?? entry.value)}</strong>
                                        <small>{entry.share}%</small>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </article>
                </div>

                {/* Integrated Instant Reports Studio */}
                <article className="ar-card ar-reports-studio">
                    <div className="ar-card-head">
                        <div>
                            <span className="ar-eyebrow">READY-TO-SHARE REPORTS</span>
                            <h2>Export a clean summary in one click</h2>
                        </div>
                        <span className="ar-pill-muted">{updatedLabel}</span>
                    </div>

                    <div className="ar-report-presets">
                        {REPORT_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                className={`ar-preset-card ${selectedReport === preset.id ? "is-selected" : ""}`}
                                onClick={() => setSelectedReport(preset.id)}
                            >
                                <div className="ar-preset-top">
                                    <strong>{preset.title}</strong>
                                    <span>{preset.badge}</span>
                                </div>
                                <p>{preset.subtitle}</p>
                            </button>
                        ))}
                    </div>

                    <div className="ar-preview-bar">
                        <div className="ar-preview-metrics">
                            {previewItems.map((item) => (
                                <div className="ar-preview-item" key={item.label}>
                                    <span>{item.label}</span>
                                    <strong>{item.value}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="ar-preview-actions">
                            <button
                                type="button"
                                className="ar-secondary-btn"
                                onClick={() => handlePrintPdf(selectedReport)}
                            >
                                <Printer size={15} />
                                Print / PDF
                            </button>
                            <button
                                type="button"
                                className="ar-primary-btn"
                                onClick={() => handleDownloadCsv(selectedReport)}
                                disabled={Boolean(exportingType)}
                            >
                                <FileSpreadsheet size={15} />
                                {exportingType ? "Preparing..." : "Download CSV"}
                            </button>
                        </div>
                    </div>
                </article>
            </section>
        </BackofficeLayout>
    );
}

export default AdminAnalyticsReports;
