export const mapBackendUserToRow = (u = {}) => {
    const firstName = u.firstName || "";
    const lastName = u.lastName || "";
    const fullName =
        `${firstName} ${lastName}`.trim() ||
        u.fullName ||
        u.username ||
        u.email ||
        "Platform User";

    const initials =
        fullName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() || "U";

    const rawRole = String(u.role || "STUDENT").toUpperCase();
    const roleLabel =
        rawRole === "CONTENT_CREATOR"
            ? "Content Creator"
            : rawRole === "ADMIN"
            ? "Administrator"
            : "Student";

    const rawStatus = String(u.accountStatus || u.status || "ACTIVE").toUpperCase();
    const statusLabel =
        rawStatus === "SUSPENDED"
            ? "Suspended"
            : rawStatus === "PENDING_VERIFICATION" || rawStatus === "PENDING"
            ? "Pending"
            : rawStatus === "INACTIVE"
            ? "Inactive"
            : "Active";

    const joinedDate = u.createdAt
        ? new Date(u.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric"
          })
        : "—";

    const numericId = u.id ?? u.userId ?? u.rawId;

    return {
        id: numericId !== undefined && numericId !== null ? `ID: ${numericId}` : "ID: —",
        rawId: numericId ?? null,
        username: u.username || "",
        firstName,
        lastName,
        name: fullName,
        fullName,
        email: u.email || "",
        contactNumber: u.contactNumber || "",
        role: roleLabel,
        rawRole,
        grade: u.preferredSubjects || "",
        gradeDisplay:
            u.preferredSubjects ||
            (rawRole === "STUDENT"
                ? "General Student"
                : rawRole === "CONTENT_CREATOR"
                ? "Curriculum"
                : "Platform Admin"),
        status: statusLabel,
        rawStatus,
        joined: joinedDate,
        initials
    };
};

export const toBackendRole = (uiRole) => {
    const r = String(uiRole || "").toLowerCase();
    if (r.includes("creator")) return "CONTENT_CREATOR";
    if (r.includes("admin")) return "ADMIN";
    return "STUDENT";
};

export const toBackendStatus = (uiStatus) => {
    const s = String(uiStatus || "").toLowerCase();
    if (s.includes("suspend")) return "SUSPENDED";
    if (s.includes("pending")) return "PENDING_VERIFICATION";
    if (s.includes("inactive")) return "INACTIVE";
    return "ACTIVE";
};

export const buildRegisterPayload = (formUser) => {
    const parts = (formUser.fullName || formUser.name || "New User").trim().split(/\s+/);
    const firstName = parts[0] || "New";
    const lastName = parts.slice(1).join(" ") || firstName;
    const cleanEmail = (formUser.email || "").trim().toLowerCase();
    const baseUsername = (formUser.username || cleanEmail.split("@")[0] || firstName)
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 40);

    return {
        firstName,
        lastName,
        username: baseUsername || `user${Date.now().toString().slice(-5)}`,
        email: cleanEmail,
        password: formUser.password,
        contactNumber: (formUser.contactNumber || "").trim() || "0770000000",
        role: toBackendRole(formUser.role),
        accountStatus: toBackendStatus(formUser.status),
        preferredSubjects: (formUser.grade || "").trim()
    };
};

export const buildUpdatePayload = (formUser) => {
    const parts = (formUser.fullName || formUser.name || "").trim().split(/\s+/);
    const firstName = parts[0] || "User";
    const lastName = parts.slice(1).join(" ") || firstName;
    const payload = {
        firstName,
        lastName,
        email: (formUser.email || "").trim().toLowerCase(),
        contactNumber: (formUser.contactNumber || "").trim() || "0770000000",
        role: toBackendRole(formUser.role),
        accountStatus: toBackendStatus(formUser.status),
        preferredSubjects: (formUser.grade || "").trim()
    };
    if (formUser.password && formUser.password.trim()) {
        payload.password = formUser.password.trim();
    }
    return payload;
};
