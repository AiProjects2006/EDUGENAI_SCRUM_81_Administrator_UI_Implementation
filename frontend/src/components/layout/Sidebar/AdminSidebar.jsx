import { NavLink, useNavigate } from "react-router-dom";
import profile from "../../../assets/profile.jpg";
import {
    GraduationCap,
    LayoutDashboard,
    Users,
    UserCheck,
    BookOpen,
    BarChart3,
    Bell,
    LogOut
} from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import "./Sidebar.css";

function Sidebar() {
    const navigate = useNavigate();
    const { user, logout } = useAdminAuth();

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            navigate("/login");
        }
    };

    const displayName = user?.fullName || user?.username || "Administrator";

    return (
        <aside className="sidebar">
            <div className="sidebar-top">
                <div className="logo">
                    <div className="logo-icon">
                        <GraduationCap size={26} />
                    </div>

                    <div className="logo-text">
                        <h2>EduGen AI</h2>
                        <p>ADMIN PORTAL</p>
                    </div>
                </div>

                <ul>
                    <li>
                        <NavLink
                            to="/"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <LayoutDashboard size={20} />
                            <span>Dashboard</span>
                        </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/users"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <Users size={20} />
                            <span>User Management</span>
                        </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/creators"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <UserCheck size={20} />
                            <span>Content Creators</span>
                        </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/courses"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <BookOpen size={20} />
                            <span>Course Administration</span>
                        </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/analytics-reports"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <BarChart3 size={20} />
                            <span>Analytics &amp; Reports</span>
                        </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/notification-management"
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                        >
                            <Bell size={20} />
                            <span>Notifications</span>
                        </NavLink>
                    </li>
                </ul>
            </div>

            <div className="sidebar-bottom">
                <div className="sidebar-footer">
                    <div className="profile">
                        <img
                            src={profile}
                            alt="Profile"
                            className="profile-image"
                        />
                        <div>
                            <h4>{displayName}</h4>
                            <p>Administrator</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="logout-btn"
                        onClick={handleLogout}
                        title="Sign Out of Admin Console"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;
