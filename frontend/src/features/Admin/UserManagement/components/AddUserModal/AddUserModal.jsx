import "./AddUserModal.css";
import { X } from "lucide-react";
import { useState } from "react";

function AddUserModal({ onClose, onSave, editingUser, saving = false, error = "" }) {
    const [formData, setFormData] = useState(() => ({
        fullName: editingUser?.name || editingUser?.fullName || "",
        email: editingUser?.email || "",
        contactNumber: editingUser?.contactNumber || "",
        role: editingUser?.role || "Student",
        grade: editingUser?.grade || "",
        status: editingUser?.status || "Active",
        password: ""
    }));

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            ...(editingUser || {}),
            ...formData,
            name: formData.fullName.trim(),
            fullName: formData.fullName.trim()
        });
    };

    return (
        <div
            className="modal-overlay user-form-overlay"
            onClick={onClose}
        >
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{editingUser ? "Edit User" : "Add New User"}</h2>

                    <button
                        type="button"
                        className="close-btn"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {error && <div className="modal-error-banner">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Full Name</label>
                        <input
                            type="text"
                            name="fullName"
                            placeholder="Enter full name"
                            value={formData.fullName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                name="email"
                                placeholder="user@edugen.ai"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Contact Number</label>
                            <input
                                type="tel"
                                name="contactNumber"
                                placeholder="e.g. 0771234567"
                                value={formData.contactNumber}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>User Type</label>
                            <select
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="Student">Student</option>
                                <option value="Content Creator">Content Creator</option>
                                <option value="Administrator">Administrator</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="Active">Active</option>
                                <option value="Pending">Pending</option>
                                <option value="Inactive">Inactive</option>
                                <option value="Suspended">Suspended</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Grade / Subject Focus</label>
                        <input
                            type="text"
                            name="grade"
                            placeholder="e.g. Grade 5, Mathematics, ICT"
                            value={formData.grade}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group">
                        <label>
                            {editingUser ? "New Password (optional)" : "Password"}
                        </label>
                        <input
                            type="password"
                            name="password"
                            placeholder={
                                editingUser
                                    ? "Leave blank to keep current password"
                                    : "Enter password (min 6 characters)"
                            }
                            value={formData.password}
                            onChange={handleChange}
                            minLength={editingUser ? undefined : 6}
                            required={!editingUser}
                        />
                    </div>

                    <div className="modal-buttons">
                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="save-btn"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editingUser
                                ? "Update User"
                                : "Save User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddUserModal;
