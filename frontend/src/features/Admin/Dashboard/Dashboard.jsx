import "./Dashboard.css";

import { useCallback, useEffect, useState } from "react";
import BackofficeLayout from "../../../components/layout/BackofficeLayout.jsx";
import DashboardCard from "./components/DashboardCard/DashboardCard.jsx";
import UserTable from "./components/UserTable/UserTable.jsx";
import AnalyticsChart from "./components/AnalyticsChart/AnalyticsChart.jsx";
import { FaUser } from "react-icons/fa";
import { Users, Sparkles, BookOpen, RefreshCw, AlertCircle, Wifi } from "lucide-react";
import {
    fetchBackofficeOverview,
    fetchAdminAnalyticsReports,
    fetchBackofficeUsers
} from "../../../services/backofficeService.js";
import { mapBackendUserToRow } from "../../../utils/userMapper.js";

function Dashboard() {
    const [overview, setOverview] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isLive, setIsLive] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const loadDashboard = useCallback(async (isManual = false) => {
        if (isManual) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        const [overviewRes, analyticsRes, usersRes] = await Promise.allSettled([
            fetchBackofficeOverview(),
            fetchAdminAnalyticsReports(),
            fetchBackofficeUsers()
        ]);

        let anySuccess = false;

        if (overviewRes.status === "fulfilled" && overviewRes.value && typeof overviewRes.value === "object") {
            setOverview(overviewRes.value);
            anySuccess = true;
        }

        if (analyticsRes.status === "fulfilled" && analyticsRes.value && typeof analyticsRes.value === "object") {
            setAnalytics(analyticsRes.value);
            anySuccess = true;
        }

        if (usersRes.status === "fulfilled" && Array.isArray(usersRes.value)) {
            setUsers(usersRes.value.map(mapBackendUserToRow));
            anySuccess = true;
        } else if (
            overviewRes.status === "fulfilled" &&
            Array.isArray(overviewRes.value?.recentUsers)
        ) {
            setUsers(overviewRes.value.recentUsers.map(mapBackendUserToRow));
        }

        setIsLive(anySuccess);
        setErrorMessage(
            anySuccess
                ? ""
                : "Could not reach the Backoffice API. Start the backend services and click Refresh."
        );
        setLoading(false);
        setRefreshing(false);
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadDashboard(false);
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadDashboard]);

    const summary = analytics?.summary || {};
    const totalUsersCount = Number(
        overview?.totalUsers ?? summary.totalUsers ?? users.length ?? 0
    );
    const totalStudentsCount = Number(
        overview?.totalStudents ??
            summary.totalStudents ??
            users.filter((u) => u.role === "Student").length
    );
    const totalCreatorsCount = Number(
        overview?.totalCreators ??
            summary.totalCreators ??
            users.filter((u) => u.role === "Content Creator").length
    );
    const activeStudentsCount = Number(
        overview?.activeStudents ??
            summary.activeStudents ??
            users.filter((u) => u.role === "Student" && u.status === "Active").length
    );
    const totalCoursesCount = Number(
        overview?.totalCourses ?? summary.totalCourses ?? 0
    );
    const publishedCoursesCount = Number(
        overview?.publishedCourses ?? summary.publishedCourses ?? 0
    );
    const draftCoursesCount = Number(
        overview?.draftCourses ?? summary.draftCourses ?? 0
    );
    const totalActivitiesCount = Number(
        overview?.totalActivities ?? summary.totalActivities ?? 0
    );
    const totalActivitiesDone = Number(summary.totalActivitiesDone ?? 0);

    return (
        <BackofficeLayout>
            <div className="dashboard-page">
                <div className="dashboard-header-row">
                    <div>
                        <h1 className="dashboard-title">Admin Dashboard</h1>
                        <p className="dashboard-subtitle">
                            Live overview of users, courses, and platform activity across EduGen AI.
                        </p>
                    </div>

                    <div className="dashboard-header-actions">
                        <span className={`dashboard-live-pill ${isLive ? "live" : "offline"}`}>
                            <Wifi size={14} />
                            {loading ? "Connecting..." : isLive ? "Live · Backoffice API" : "Backend Offline"}
                        </span>

                        <button
                            type="button"
                            className="dashboard-refresh-btn"
                            onClick={() => loadDashboard(true)}
                            disabled={refreshing}
                        >
                            <RefreshCw size={15} className={refreshing ? "spin-icon" : ""} />
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>
                </div>

                {errorMessage && (
                    <div className="dashboard-offline-banner">
                        <AlertCircle size={17} />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <div className="dashboard-cards">
                    <DashboardCard
                        title="Total Users"
                        value={loading ? "—" : totalUsersCount.toLocaleString()}
                        growth={
                            loading
                                ? ""
                                : `${totalStudentsCount} students · ${totalCreatorsCount} creators`
                        }
                        icon={<Users size={18} />}
                    />

                    <DashboardCard
                        title="Active Students"
                        value={loading ? "—" : activeStudentsCount.toLocaleString()}
                        growth={
                            loading
                                ? ""
                                : totalStudentsCount > 0
                                ? `${Math.round((activeStudentsCount / totalStudentsCount) * 100)}% of students active`
                                : "No students registered yet"
                        }
                        icon={<FaUser size={18} />}
                    />

                    <DashboardCard
                        title="Total Courses"
                        value={loading ? "—" : totalCoursesCount.toLocaleString()}
                        growth={
                            loading
                                ? ""
                                : `${publishedCoursesCount} published · ${draftCoursesCount} pending`
                        }
                        icon={<BookOpen size={18} />}
                    />

                    <DashboardCard
                        title="AI & Learning Activities"
                        value={loading ? "—" : totalActivitiesCount.toLocaleString()}
                        growth={
                            loading
                                ? ""
                                : `${totalActivitiesDone.toLocaleString()} learner completions`
                        }
                        icon={<Sparkles size={18} />}
                    />
                </div>

                <div className="dashboard-middle">
                    <AnalyticsChart
                        overview={overview}
                        analytics={analytics}
                        loading={loading}
                    />
                </div>

                <div className="dashboard-table">
                    <UserTable
                        users={users}
                        loading={loading}
                        onRefresh={() => loadDashboard(true)}
                    />
                </div>
            </div>
        </BackofficeLayout>
    );
}

export default Dashboard;
