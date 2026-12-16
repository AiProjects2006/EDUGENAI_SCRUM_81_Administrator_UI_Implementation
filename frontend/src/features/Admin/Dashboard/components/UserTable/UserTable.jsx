import "./UserTable.css";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Pencil, Trash2, UserPlus, ArrowRight, X } from "lucide-react";
import AddUserModal from "../../../UserManagement/components/AddUserModal/AddUserModal.jsx";
import DeleteUserModal from "../../../UserManagement/components/DeleteUserModal/DeleteUserModal.jsx";
import {
    registerBackofficeUser,
    updateBackofficeUser,
    updateBackofficeUserStatus,
    deleteBackofficeUser
} from "../../../../../services/backofficeService.js";
import {
    buildRegisterPayload,
    buildUpdatePayload,
    toBackendStatus
} from "../../../../../utils/userMapper.js";

function UserTable({ users = [], loading = false, onRefresh }) {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");
    const [viewingUser, setViewingUser] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [deletingUser, setDeletingUser] = useState(null);
    const [saving, setSaving] = useState(false);
    const [modalError, setModalError] = useState("");
    const [feedback, setFeedback] = useState(null);

    const showFeedback = (type, message) => {
        setFeedback({ type, message });
        window.setTimeout(() => {
            setFeedback((current) => (current?.message === message ? null : current));
        }, 4000);
    };

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const matches = q
            ? users.filter((user) => {
                  const hay = [
                      user.id,
                      user.name,
                      user.email,
                      user.role,
                      user.gradeDisplay,
                      user.status
                  ]
                      .filter(Boolean)
                      .join(" ")
                      .toLowerCase();
                  return hay.includes(q);
              })
            : users;
        return q ? matches : matches.slice(0, 8);
    }, [users, searchQuery]);

    const handleCreateUser = async (formUser) => {
        setSaving(true);
        setModalError("");
        try {
            await registerBackofficeUser(buildRegisterPayload(formUser));
            setShowAddModal(false);
            showFeedback("success", `${formUser.fullName} was added successfully.`);
            if (onRefresh) await onRefresh();
        } catch (err) {
            setModalError(err.message || "Failed to add user.");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateUser = async (formUser) => {
        const rawId = formUser.rawId ?? Number(String(formUser.id || "").replace(/\D+/g, ""));
        if (!rawId) {
            setModalError("Invalid user ID.");
            return;
        }
        setSaving(true);
        setModalError("");
        try {
            await updateBackofficeUser(rawId, buildUpdatePayload(formUser));
            await updateBackofficeUserStatus(rawId, toBackendStatus(formUser.status));
            setEditingUser(null);
            setShowAddModal(false);
            showFeedback("success", `${formUser.fullName} was updated.`);
            if (onRefresh) await onRefresh();
        } catch (err) {
            setModalError(err.message || "Failed to update user.");
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingUser) return;
        const rawId =
            deletingUser.rawId ?? Number(String(deletingUser.id || "").replace(/\D+/g, ""));
        try {
            if (rawId) {
                await deleteBackofficeUser(rawId);
            }
            const deletedName = deletingUser.name;
            setDeletingUser(null);
            showFeedback("success", `${deletedName} was removed.`);
            if (onRefresh) await onRefresh();
        } catch (err) {
            setDeletingUser(null);
            showFeedback("error", err.message || "Failed to delete user.");
        }
    };

    const getStatusClass = (status) => {
        const s = String(status || "").toLowerCase();
        if (s === "active") return "status active";
        if (s === "pending") return "status pending";
        return "status inactive";
    };

    return (
        <div className="user-table-card">
            <div className="table-header">
                <div>
                    <h2>User Directory</h2>
                    <p className="table-subtitle">
                        {loading
                            ? "Loading users from User Service..."
                            : `Showing ${filteredUsers.length} of ${users.length} registered users`}
                    </p>
                </div>

                <div className="table-toolbar">
                    <input
                        type="text"
                        placeholder="Search by name, email, role..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />

                    <button
                        type="button"
                        className="primary-toolbar-btn"
                        onClick={() => {
                            setEditingUser(null);
                            setModalError("");
                            setShowAddModal(true);
                        }}
                    >
                        <UserPlus size={16} />
                        Add User
                    </button>

                    <button
                        type="button"
                        className="secondary-toolbar-btn"
                        onClick={() => navigate("/users")}
                    >
                        Manage All
                        <ArrowRight size={15} />
                    </button>
                </div>
            </div>

            {feedback && (
                <div className={`table-feedback-banner ${feedback.type}`}>
                    {feedback.message}
                </div>
            )}

            <div className="table-responsive">
                <table className="user-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>User</th>
                            <th>Role</th>
                            <th>Grade / Focus</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={6} className="table-empty-cell">
                                    Loading live users...
                                </td>
                            </tr>
                        ) : filteredUsers.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="table-empty-cell">
                                    {searchQuery.trim()
                                        ? "No users match your search."
                                        : "No users registered yet. Click Add User to create the first account."}
                                </td>
                            </tr>
                        ) : (
                            filteredUsers.map((user) => (
                                <tr key={user.id}>
                                    <td>{user.rawId ?? user.id}</td>

                                    <td>
                                        <div className="table-user-primary">{user.name}</div>
                                        <div className="table-user-secondary">{user.email}</div>
                                    </td>

                                    <td>{user.role}</td>

                                    <td>{user.gradeDisplay}</td>

                                    <td>
                                        <span className={getStatusClass(user.status)}>
                                            {user.status}
                                        </span>
                                    </td>

                                    <td className="action-buttons">
                                        <button
                                            type="button"
                                            className="view-btn"
                                            title="View user details"
                                            onClick={() => setViewingUser(user)}
                                        >
                                            <Eye size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            className="edit-btn"
                                            title="Edit user"
                                            onClick={() => {
                                                setEditingUser(user);
                                                setModalError("");
                                                setShowAddModal(true);
                                            }}
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            className="delete-btn"
                                            title="Delete user"
                                            onClick={() => setDeletingUser(user)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {viewingUser && (
                <div className="detail-modal-overlay" onClick={() => setViewingUser(null)}>
                    <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="detail-modal-header">
                            <h3>User Details</h3>
                            <button
                                type="button"
                                className="detail-close-btn"
                                onClick={() => setViewingUser(null)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="detail-grid">
                            <div>
                                <span>Full Name</span>
                                <strong>{viewingUser.name}</strong>
                            </div>
                            <div>
                                <span>User ID</span>
                                <strong>{viewingUser.id}</strong>
                            </div>
                            <div>
                                <span>Email</span>
                                <strong>{viewingUser.email || "—"}</strong>
                            </div>
                            <div>
                                <span>Username</span>
                                <strong>{viewingUser.username || "—"}</strong>
                            </div>
                            <div>
                                <span>Role</span>
                                <strong>{viewingUser.role}</strong>
                            </div>
                            <div>
                                <span>Status</span>
                                <strong>{viewingUser.status}</strong>
                            </div>
                            <div>
                                <span>Contact Number</span>
                                <strong>{viewingUser.contactNumber || "—"}</strong>
                            </div>
                            <div>
                                <span>Grade / Focus</span>
                                <strong>{viewingUser.gradeDisplay}</strong>
                            </div>
                            <div>
                                <span>Joined Date</span>
                                <strong>{viewingUser.joined}</strong>
                            </div>
                        </div>

                        <div className="detail-modal-footer">
                            <button
                                type="button"
                                className="secondary-toolbar-btn"
                                onClick={() => {
                                    const target = viewingUser;
                                    setViewingUser(null);
                                    setEditingUser(target);
                                    setModalError("");
                                    setShowAddModal(true);
                                }}
                            >
                                Edit User
                            </button>
                            <button
                                type="button"
                                className="primary-toolbar-btn"
                                onClick={() => setViewingUser(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showAddModal && (
                <AddUserModal
                    key={editingUser ? `edit-${editingUser.id}` : "add-new"}
                    editingUser={editingUser}
                    saving={saving}
                    error={modalError}
                    onClose={() => {
                        setShowAddModal(false);
                        setEditingUser(null);
                        setModalError("");
                    }}
                    onSave={editingUser ? handleUpdateUser : handleCreateUser}
                />
            )}

            {deletingUser && (
                <DeleteUserModal
                    user={deletingUser}
                    onCancel={() => setDeletingUser(null)}
                    onConfirm={handleConfirmDelete}
                />
            )}
        </div>
    );
}

export default UserTable;
