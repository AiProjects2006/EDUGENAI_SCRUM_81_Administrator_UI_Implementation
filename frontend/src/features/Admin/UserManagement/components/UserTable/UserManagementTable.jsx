import "./UserManagementTable.css";
import { Pencil, Trash2 } from "lucide-react";

function UserManagementTable({
    users = [],
    loading = false,
    onEdit,
    onDelete,
    onStatusChange,
    deletingId,
    updatingStatusId
}) {
    return (
        <div className="user-table-card">
            <table>
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Email &amp; Contact</th>
                        <th>User Type</th>
                        <th>Grade / Focus</th>
                        <th>Status</th>
                        <th>Join Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={7} className="um-empty-cell">
                                Loading live users from Backoffice API...
                            </td>
                        </tr>
                    ) : users.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="um-empty-cell">
                                No matching users found.
                            </td>
                        </tr>
                    ) : (
                        users.map((user) => {
                            const statusKey = String(user.status || "Active").toLowerCase();
                            return (
                                <tr
                                    key={user.id}
                                    className={deletingId === user.id ? "deleting-row" : ""}
                                >
                                    <td>
                                        <div className="user-info">
                                            <div className="avatar">{user.initials}</div>
                                            <div>
                                                <h4>{user.name || user.fullName}</h4>
                                                <p>{user.id}</p>
                                            </div>
                                        </div>
                                    </td>

                                    <td>
                                        <div className="um-email">{user.email || "—"}</div>
                                        {user.contactNumber && (
                                            <div className="um-phone">{user.contactNumber}</div>
                                        )}
                                    </td>

                                    <td>
                                        <span className="role-badge">{user.role}</span>
                                    </td>

                                    <td>{user.gradeDisplay || user.grade || "—"}</td>

                                    <td>
                                        <select
                                            className={`status-select ${statusKey}`}
                                            value={user.status}
                                            disabled={updatingStatusId === user.id}
                                            onChange={(e) =>
                                                onStatusChange?.(user, e.target.value)
                                            }
                                            aria-label={`Change status for ${user.name}`}
                                        >
                                            <option value="Active">Active</option>
                                            <option value="Pending">Pending</option>
                                            <option value="Inactive">Inactive</option>
                                            <option value="Suspended">Suspended</option>
                                        </select>
                                    </td>

                                    <td>{user.joined}</td>

                                    <td>
                                        <button
                                            type="button"
                                            className="icon-btn"
                                            title="Edit user details"
                                            onClick={() => onEdit(user)}
                                        >
                                            <Pencil size={17} />
                                        </button>

                                        <button
                                            type="button"
                                            className="icon-btn delete"
                                            title="Delete user"
                                            onClick={() => onDelete(user)}
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default UserManagementTable;
