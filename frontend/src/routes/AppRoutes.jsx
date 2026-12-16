import { Routes, Route, Navigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

import AdminLogin from "../features/Admin/Auth/AdminLogin";
import Dashboard from "../features/Admin/Dashboard/Dashboard.jsx";
import Users from "../features/Admin/UserManagement/Users.jsx";
import CreatorManagement from "../features/Admin/CreatorManagement/CreatorManagement.jsx";
import Courses from "../features/Admin/Courses/Courses.jsx";
import AdminAnalyticsReports from "../features/Admin/AnalyticsReports/AdminAnalyticsReports.jsx";
import NotificationManagement from "../features/Admin/NotificationManagement/NotificationManagement";

function ProtectedRoute({ children }) {
    const { isAuthenticated } = useAdminAuth();
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    return children;
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<AdminLogin />} />

            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/users"
                element={
                    <ProtectedRoute>
                        <Users />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/creators"
                element={
                    <ProtectedRoute>
                        <CreatorManagement />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/content-creators"
                element={
                    <ProtectedRoute>
                        <CreatorManagement />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/courses"
                element={
                    <ProtectedRoute>
                        <Courses />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/analytics-reports"
                element={
                    <ProtectedRoute>
                        <AdminAnalyticsReports />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/platform-analytics"
                element={<Navigate to="/analytics-reports" replace />}
            />

            <Route
                path="/reports"
                element={<Navigate to="/analytics-reports" replace />}
            />

            <Route
                path="/notification-management"
                element={
                    <ProtectedRoute>
                        <NotificationManagement />
                    </ProtectedRoute>
                }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default AppRoutes;
