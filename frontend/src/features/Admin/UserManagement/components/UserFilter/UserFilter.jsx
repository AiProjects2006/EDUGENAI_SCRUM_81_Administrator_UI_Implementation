import "./UserFilter.css";
import { Filter, Search, X } from "lucide-react";

function UserFilters({
    search = "",
    role = "All",
    status = "All",
    grade = "All",
    onSearchChange,
    onRoleChange,
    onStatusChange,
    onGradeChange,
    onClear
}) {
    const hasActiveFilters =
        Boolean(search.trim()) ||
        role !== "All" ||
        status !== "All" ||
        grade !== "All";

    return (
        <div className="user-filters">
            <div className="filters-header">
                <div className="filters-title">
                    <Filter size={18} />
                    <span>Search &amp; Filter Users</span>
                </div>

                <button
                    type="button"
                    className="clear-filter-btn"
                    onClick={onClear}
                    disabled={!hasActiveFilters}
                >
                    <X size={16} />
                    Clear Filters
                </button>
            </div>

            <div className="filters-row">
                <div className="filter-group">
                    <label>Search</label>
                    <div className="filter-search-wrap">
                        <Search size={16} className="filter-search-icon" />
                        <input
                            type="text"
                            placeholder="Name, email, phone..."
                            value={search}
                            onChange={(e) => onSearchChange?.(e.target.value)}
                        />
                    </div>
                </div>

                <div className="filter-group">
                    <label>User Type</label>
                    <select
                        value={role}
                        onChange={(e) => onRoleChange?.(e.target.value)}
                    >
                        <option value="All">All Types</option>
                        <option value="Student">Student</option>
                        <option value="Content Creator">Content Creator</option>
                        <option value="Administrator">Administrator</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Status</label>
                    <select
                        value={status}
                        onChange={(e) => onStatusChange?.(e.target.value)}
                    >
                        <option value="All">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Pending">Pending</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Suspended">Suspended</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Grade / Focus</label>
                    <select
                        value={grade}
                        onChange={(e) => onGradeChange?.(e.target.value)}
                    >
                        <option value="All">All Grades</option>
                        <option value="Grade 3">Grade 3</option>
                        <option value="Grade 4">Grade 4</option>
                        <option value="Grade 5">Grade 5</option>
                        <option value="Grade 6">Grade 6</option>
                        <option value="Grade 7">Grade 7</option>
                        <option value="Grade 8">Grade 8</option>
                        <option value="Grade 9">Grade 9</option>
                    </select>
                </div>
            </div>
        </div>
    );
}

export default UserFilters;
