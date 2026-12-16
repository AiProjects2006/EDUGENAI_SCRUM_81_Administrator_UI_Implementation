import "./AnalyticsChart.css";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend
} from "recharts";
import { LineChart } from "lucide-react";

function AnalyticsChart({ overview, analytics, loading = false }) {
    const summary = analytics?.summary || {};
    const insights = analytics?.insights || {};
    const connected = analytics?.connectedServices || {};
    const rawSubjects = Array.isArray(analytics?.subjectSnapshot)
        ? analytics.subjectSnapshot
        : [];

    const chartData = rawSubjects.map((item) => ({
        subject: item.subject || "Subject",
        Courses: Number(item.courses || 0),
        Enrollments: Number(item.enrollments || 0),
        Activities: Number(item.activitiesDone || 0)
    }));

    const hasChartActivity = chartData.some(
        (row) => row.Courses > 0 || row.Enrollments > 0 || row.Activities > 0
    );

    const publishedCourses = Number(
        overview?.publishedCourses ?? summary.publishedCourses ?? 0
    );
    const totalCourses = Number(
        overview?.totalCourses ?? summary.totalCourses ?? 0
    );
    const totalEnrollments = Number(
        overview?.totalEnrollments ?? summary.totalEnrollments ?? 0
    );
    const overallAverageScore = Number(summary.overallAverageScore ?? 0);
    const topSubject =
        hasChartActivity && insights.topSubject ? insights.topSubject : "—";

    const connectedCount = Number(connected.connectedCount ?? 0);
    const totalServices = Number(connected.totalServices ?? 5);

    return (
        <div className="analytics-card">
            <div className="analytics-header">
                <div className="title">
                    <LineChart size={18} color="#6D28D9" />
                    <h3>Platform Activity &amp; Subject Overview</h3>
                </div>

                <span className="badge">
                    {loading
                        ? "Loading..."
                        : connectedCount > 0
                        ? `Live · ${connectedCount}/${totalServices} Services`
                        : "Live Telemetry"}
                </span>
            </div>

            <div className="analytics-metrics">
                <div>
                    <p>PUBLISHED COURSES</p>
                    <h2>
                        {loading ? "—" : `${publishedCourses} / ${totalCourses}`}
                    </h2>
                </div>

                <div>
                    <p>TOTAL ENROLLMENTS</p>
                    <h2>{loading ? "—" : totalEnrollments.toLocaleString()}</h2>
                </div>

                <div>
                    <p>AVERAGE LEARNER SCORE</p>
                    <h2>
                        {loading
                            ? "—"
                            : overallAverageScore > 0
                            ? `${overallAverageScore}%`
                            : "—"}
                    </h2>
                </div>

                <div>
                    <p>TOP SUBJECT</p>
                    <h2>{loading ? "—" : topSubject}</h2>
                </div>
            </div>

            <div className="chart-box">
                <p>Live Courses, Enrollments &amp; Completed Activities by Subject</p>

                {loading ? (
                    <div className="chart-empty-state">
                        Loading live subject metrics...
                    </div>
                ) : hasChartActivity ? (
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={chartData} barGap={6}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" vertical={false} />
                            <XAxis
                                dataKey="subject"
                                tick={{ fill: "#5B4B73", fontSize: 12 }}
                                axisLine={{ stroke: "#DDD6FE" }}
                                tickLine={false}
                            />
                            <YAxis
                                allowDecimals={false}
                                tick={{ fill: "#6E5D88", fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: "10px",
                                    border: "1px solid #DDD6FE",
                                    boxShadow: "0 8px 24px rgba(36, 20, 61, 0.1)"
                                }}
                            />
                            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                            <Bar dataKey="Courses" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Enrollments" fill="#10B981" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Activities" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="chart-empty-state">
                        No live subject data recorded yet. Courses, student enrollments, and completed activities will chart here automatically.
                    </div>
                )}
            </div>
        </div>
    );
}

export default AnalyticsChart;
