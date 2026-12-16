import "./Users.css";

import { useCallback, useEffect, useMemo, useState } from "react";
import BackofficeLayout from "../../../components/layout/BackofficeLayout.jsx";
import UserStats from "./components/UserStats/UserStats.jsx";
import UserFilter from "./components/UserFilter/UserFilter.jsx";
import UserManagementTable from "./components/UserTable/UserManagementTable.jsx";
import Pagination from "./components/Pagination/Pagination.jsx";
import AddUserModal from "./components/AddUserModal/AddUserModal.jsx";
import DeleteUserModal from "./components/DeleteUserModal/DeleteUserModal.jsx";
import {
    fetchBackofficeUsers,
    registerBackofficeUser,
    updateBackofficeUser,
    updateBackofficeUserStatus,
    deleteBackofficeUser
} from "../../../services/backofficeService.js";
import {
    mapBackendUserToRow,
    buildRegisterPayload,
    buildUpdatePayload,
    toBackendStatus
} from "../../../utils/userMapper.js";
import { UserPlus, RefreshCw, AlertCircle, CheckCircle2, Wifi } from "lucide-react";

const PAGE_SIZE = 8;

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isLive, setIsLive] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [toast, setToast] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [saving, setSaving] = useState(false);
    const [modalError, setModalError] = useState("");
    const [deleteUser, setDeleteUser] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [updatingStatusId, setUpdatingStatusId] = useState(null);

    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [gradeFilter, setGradeFilter] = useState("All");
    const [currentPage, setCurrentPage] = useState(1);

    const showToast = useCallback((type, message) => {
        setToast({ type, message });
        window.setTimeout(() => {
            setToast((current) => (current?.message === message ? null : current));
        }, 4000);
    }, []);

    const loadUsersFromBackoffice = useCallback(async (isManual = false) => {
        if (isManual) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }
        try {
            const backendUsers = await fetchBackofficeUsers();
            const mapped = Array.isArray(backendUsers)
                ? backendUsers.map(mapBackendUserToRow)
                : [];
            setUsers(mapped);
            setIsLive(true);
            setLoadError("");
        } catch (err) {
            setIsLive(false);
            setLoadError(
                err.message ||
                    "Could not load users from Backoffice API. Ensure User Service and Backoffice API are running."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadUsersFromBackoffice(false);
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadUsersFromBackoffice]);

    const stats = useMemo(() => {
        const total = users.length;
        const students = users.filter((u) => u.role === "Student").length;
        const creators = users.filter((u) => u.role === "Content Creator").length;
        const active = users.filter((u) => u.status === "Active").length;

        return [
            { title: "Total Users", value: loading ? "—" : total.toLocaleString(), icon: "users" },
            { title: "Total Students", value: loading ? "—" : students.toLocaleString(), icon: "students" },
            { title: "Content Creators", value: loading ? "—" : creators.toLocaleString(), icon: "creator" },
            { title: "Active Users", value: loading ? "—" : active.toLocaleString(), icon: "active" }
        ];
    }, [users, loading]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter((user) => {
            if (roleFilter !== "All" && user.role !== roleFilter) {
                return false;
            }
            if (statusFilter !== "All" && user.status !== statusFilter) {
                return false;
            }
            if (gradeFilter !== "All") {
                const hayGrade = `${user.grade || ""} ${user.gradeDisplay || ""}`.toLowerCase();
                if (!hayGrade.includes(gradeFilter.toLowerCase())) {
                    return false;
                }
            }
            if (q) {
                const hay = [
                    user.id,
                    user.name,
                    user.email,
                    user.username,
                    user.contactNumber,
                    user.role,
                    user.gradeDisplay,
                    user.status
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [users, searchQuery, roleFilter, statusFilter, gradeFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedUsers = useMemo(() => {
        const start = (safeCurrentPage - 1) * PAGE_SIZE;
        return filteredUsers.slice(start, start + PAGE_SIZE);
    }, [filteredUsers, safeCurrentPage]);

    const handleClearFilters = () => {
        setSearchQuery("");
        setRoleFilter("All");
        setStatusFilter("All");
        setGradeFilter("All");
        setCurrentPage(1);
    };

    const handleAddUser = async (newUser) => {
        setSaving(true);
        setModalError("");
        try {
            await registerBackofficeUser(buildRegisterPayload(newUser));
            setShowModal(false);
            setEditingUser(null);
            await loadUsersFromBackoffice(true);
            showToast("success", `${newUser.fullName} was registered successfully.`);
        } catch (err) {
            setModalError(err.message || "Failed to register user.");
        } finally {
            setSaving(false);
        }
    };

    const handleEditUser = (user) => {
        setEditingUser(user);
        setModalError("");
        setShowModal(true);
    };

    const handleUpdateUser = async (updatedUser) => {
        const rawId =
            updatedUser.rawId ?? Number(String(updatedUser.id || "").replace(/\D+/g, ""));
        if (!rawId) {
            setModalError("Invalid user identifier.");
            return;
        }
        setSaving(true);
        setModalError("");
        try {
            const payload = buildUpdatePayload(updatedUser);
            const updatedRecord = await updateBackofficeUser(rawId, payload);
            await updateBackofficeUserStatus(rawId, toBackendStatus(updatedUser.status));

            if (updatedRecord && typeof updatedRecord === "object" && updatedRecord.id) {
                const mapped = mapBackendUserToRow({
                    ...updatedRecord,
                    accountStatus: toBackendStatus(updatedUser.status)
                });
                setUsers((prev) =>
                    prev.map((u) => (u.rawId === rawId ? mapped : u))
                );
            }
            setEditingUser(null);
            setShowModal(false);
            await loadUsersFromBackoffice(true);
            showToast("success", `${updatedUser.fullName} details updated.`);
        } catch (err) {
            setModalError(err.message || "Failed to update user details.");
        } finally {
            setSaving(false);
        }
    };

    const handleQuickStatusChange = async (user, nextStatus) => {
        if (!user?.rawId || user.status === nextStatus) return;
        setUpdatingStatusId(user.id);
        try {
            await updateBackofficeUserStatus(user.rawId, toBackendStatus(nextStatus));
            setUsers((prev) =>
                prev.map((u) =>
                    u.id === user.id
                        ? { ...u, status: nextStatus, rawStatus: toBackendStatus(nextStatus) }
                        : u
                )
            );
            showToast("success", `${user.name} status updated to ${nextStatus}.`);
        } catch (err) {
            showToast("error", err.message || "Failed to update user status.");
        } finally {
            setUpdatingStatusId(null);
        }
    };

    const handleDeleteUser = (user) => {
        setDeleteUser(user);
    };

    const confirmDeleteUser = async (id) => {
        const target = users.find((u) => u.id === id);
        const rawId = target?.rawId ?? Number(String(id || "").replace(/\D+/g, ""));
        setDeletingId(id);
        setDeleteUser(null);

        try {
            if (rawId) {
                await deleteBackofficeUser(rawId);
            }
            setUsers((prev) => prev.filter((u) => u.id !== id));
            showToast("success", `${target?.name || "User"} was deleted.`);
            await loadUsersFromBackoffice(true);
        } catch (err) {
            showToast("error", err.message || "Failed to delete user.");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <BackofficeLayout>
            <div className="users-page">
                <div className="users-header">
                    <div>
                        <h1>User Management</h1>
                        <p>
                            Create, update, filter, and manage all student, creator, and admin accounts live.
                        </p>
                    </div>

                    <div className="users-header-actions">
                        <span className={`users-live-pill ${isLive ? "live" : "offline"}`}>
                            <Wifi size={14} />
                            {loading ? "Connecting..." : isLive ? "Live · User Service" : "Offline"}
                        </span>

                        <button
                            type="button"
                            className="users-refresh-btn"
                            onClick={() => loadUsersFromBackoffice(true)}
                            disabled={refreshing}
                        >
                            <RefreshCw size={15} className={refreshing ? "users-spin" : ""} />
                            {refreshing ? "Syncing..." : "Refresh"}
                        </button>

                        <button
                            type="button"
                            className="add-user-btn"
                            onClick={() => {
                                setEditingUser(null);
                                setModalError("");
                                setShowModal(true);
                            }}
                        >
                            <UserPlus size={18} />
                            <span>Add New User</span>
                        </button>
                    </div>
                </div>

                {loadError && (
                    <div className="users-alert-banner error">
                        <AlertCircle size={17} />
                        <span>{loadError}</span>
                    </div>
                )}

                {toast && (
                    <div className={`users-alert-banner ${toast.type}`}>
                        {toast.type === "success" ? (
                            <CheckCircle2 size={17} />
                        ) : (
                            <AlertCircle size={17} />
                        )}
                        <span>{toast.message}</span>
                    </div>
                )}

                <div className="users-stats">
                    {stats.map((stat) => (
                        <UserStats
                            key={stat.title}
                            title={stat.title}
                            value={stat.value}
                            icon={stat.icon}
                        />
                    ))}
                </div>

                <UserFilter
                    search={searchQuery}
                    role={roleFilter}
                    status={statusFilter}
                    grade={gradeFilter}
                    onSearchChange={(val) => {
                        setSearchQuery(val);
                        setCurrentPage(1);
                    }}
                    onRoleChange={(val) => {
                        setRoleFilter(val);
                        setCurrentPage(1);
                    }}
                    onStatusChange={(val) => {
                        setStatusFilter(val);
                        setCurrentPage(1);
                    }}
                    onGradeChange={(val) => {
                        setGradeFilter(val);
                        setCurrentPage(1);
                    }}
                    onClear={handleClearFilters}
                />

                <UserManagementTable
                    users={paginatedUsers}
                    loading={loading}
                    onEdit={handleEditUser}
                    onDelete={handleDeleteUser}
                    onStatusChange={handleQuickStatusChange}
                    deletingId={deletingId}
                    updatingStatusId={updatingStatusId}
                />

                <Pagination
                    currentPage={safeCurrentPage}
                    totalPages={totalPages}
                    totalItems={filteredUsers.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setCurrentPage}
                />
            </div>

            {showModal && (
                <AddUserModal
                    key={editingUser ? `edit-${editingUser.id}` : "add-new"}
                    onClose={() => {
                        setShowModal(false);
                        setEditingUser(null);
                        setModalError("");
                    }}
                    onSave={editingUser ? handleUpdateUser : handleAddUser}
                    editingUser={editingUser}
                    saving={saving}
                    error={modalError}
                />
            )}

            {deleteUser && (
                <DeleteUserModal
                    user={deleteUser}
                    onCancel={() => setDeleteUser(null)}
                    onConfirm={confirmDeleteUser}
                />
            )}
        </BackofficeLayout>
    );
}

export default Users;
