import { useState, useEffect } from "react";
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
    LogOut,
    Menu,
    X
} from "lucide-react";

import { useAdminAuth } from "../../../context/AdminAuthContext";
import "./Sidebar.css";

function Sidebar() {
    const navigate = useNavigate();
    const { user, logout } = useAdminAuth();

    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsMenuOpen(false);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, []);

    const handleLogout = async () => {
        setIsMenuOpen(false);

        try {
            await logout();
        } finally {
            navigate("/login");
        }
    };

    const displayName =
        user?.fullName || user?.username || "Administrator";

    const navigationItems = [
        {
            path: "/",
            label: "Dashboard",
            icon: LayoutDashboard
        },
        {
            path: "/users",
            label: "User Management",
            icon: Users
        },
        {
            path: "/creators",
            label: "Content Creators",
            icon: UserCheck
        },
        {
            path: "/courses",
            label: "Course Administration",
            icon: BookOpen
        },
        {
            path: "/analytics-reports",
            label: "Analytics & Reports",
            icon: BarChart3
        },
        {
            path: "/notification-management",
            label: "Notifications",
            icon: Bell
        }
    ];

    return (
        <>
            {/* Mobile Header */}
            <header className="admin-mobile-header">

                <div className="admin-mobile-brand">
                    <GraduationCap size={26} />

                    <span>EduGen AI</span>
                </div>

                <button
                    type="button"
                    className="admin-menu-toggle"
                    aria-label={
                        isMenuOpen ? "Close menu" : "Open menu"
                    }
                    aria-expanded={isMenuOpen}
                    aria-controls="admin-sidebar"
                    onClick={() =>
                        setIsMenuOpen(previous => !previous)
                    }
                >
                    {isMenuOpen
                        ? <X size={24} />
                        : <Menu size={24} />
                    }
                </button>

            </header>

            {/* Mobile Sidebar Overlay */}
            {isMenuOpen && (
                <button
                    type="button"
                    className="admin-sidebar-overlay"
                    aria-label="Close navigation"
                    tabIndex={-1}
                    onClick={() => setIsMenuOpen(false)}
                />
            )}

            {/* Main Sidebar */}
            <aside
                id="admin-sidebar"
                className={`sidebar admin-sidebar ${
                    isMenuOpen ? "is-open" : ""
                }`}
            >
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
                        {navigationItems.map(item => {
                            const Icon = item.icon;

                            return (
                                <li key={item.path}>
                                    <NavLink
                                        to={item.path}
                                        end={item.path === "/"}
                                        onClick={() =>
                                            setIsMenuOpen(false)
                                        }
                                        className={({ isActive }) =>
                                            isActive ? "active" : ""
                                        }
                                    >
                                        <Icon size={20} />
                                        <span>{item.label}</span>
                                    </NavLink>
                                </li>
                            );
                        })}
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
        </>
    );
}

export default Sidebar;