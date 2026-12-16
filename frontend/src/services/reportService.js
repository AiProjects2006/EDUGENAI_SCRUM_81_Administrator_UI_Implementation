import {
    downloadAdminReportCsvFromBackoffice,
    fetchAdminAnalyticsReports
} from "./backofficeService";

export const EMPTY_ADMIN_ANALYTICS_REPORTS = {
    generatedAt: null,
    connectedServices: {
        userService: false,
        courseService: false,
        activityService: false,
        enrollmentService: false,
        progressService: false,
        connectedCount: 0,
        totalServices: 5
    },
    summary: {
        totalUsers: 0,
        totalStudents: 0,
        activeStudents: 0,
        totalCreators: 0,
        pendingCreators: 0,
        totalCourses: 0,
        publishedCourses: 0,
        draftCourses: 0,
        archivedCourses: 0,
        totalEnrollments: 0,
        activeEnrollments: 0,
        completedEnrollments: 0,
        pendingEnrollments: 0,
        enrollmentActiveRate: 0,
        totalActivities: 0,
        totalActivitiesDone: 0,
        mapActivitiesDone: 0,
        aiGeneratedActivitiesDone: 0,
        averageMapScore: 0,
        averagePracticeScore: 0,
        overallAverageScore: 0,
        platformHealthScore: 0,
        healthLabel: "Ready"
    },
    subjectSnapshot: [],
    courseMix: {
        published: 0,
        draft: 0,
        archived: 0,
        total: 0
    },
    learningModeSplit: {
        mapCount: 0,
        aiCount: 0,
        mapPercent: 0,
        aiPercent: 0
    },
    insights: {
        headline: "Waiting for live metrics from Backoffice API.",
        topSubject: "",
        topSubjectScore: 0,
        pendingActions: 0
    }
};

export const fetchUnifiedAdminAnalyticsReports = async () => {
    try {
        const data = await fetchAdminAnalyticsReports();
        if (data && typeof data === "object" && data.summary) {
            return {
                data,
                source: "live",
                error: ""
            };
        }
        return {
            data: EMPTY_ADMIN_ANALYTICS_REPORTS,
            source: "offline",
            error: "Backoffice API returned an empty analytics response."
        };
    } catch (err) {
        return {
            data: EMPTY_ADMIN_ANALYTICS_REPORTS,
            source: "offline",
            error: err.message || "Backoffice API is currently unreachable."
        };
    }
};

export const fetchAdminReport = async () => {
    const result = await fetchUnifiedAdminAnalyticsReports();
    return {
        data: {
            generatedAt: result.data.generatedAt,
            ...(result.data.summary || {})
        },
        source: result.source === "live" ? "backoffice" : "offline"
    };
};

export const exportAdminReportCsv = async (type, data) => {
    const serverCsv = await downloadAdminReportCsvFromBackoffice(type);
    if (serverCsv && serverCsv.trim().length > 0) {
        return serverCsv;
    }

    const summary = data?.summary || {};
    const subjects = Array.isArray(data?.subjectSnapshot) ? data.subjectSnapshot : [];
    const escapeCell = (val) => `"${String(val ?? "").replaceAll('"', '""')}"`;

    let rows;
    if (type === "performance") {
        rows = [
            ["Subject", "Courses", "Enrollments", "Activities Done", "Average Score (%)"],
            ...subjects.map((s) => [s.subject, s.courses, s.enrollments, s.activitiesDone, s.averageScore])
        ];
    } else if (type === "courses") {
        rows = [
            ["Status", "Courses"],
            ["Published", summary.publishedCourses || 0],
            ["Draft / Pending", summary.draftCourses || 0],
            ["Archived", summary.archivedCourses || 0],
            ["Total", summary.totalCourses || 0]
        ];
    } else {
        rows = [
            ["Metric", "Value"],
            ["Platform Health", `${summary.platformHealthScore || 0}/100`],
            ["Total Learners", summary.totalStudents || 0],
            ["Active Learners", summary.activeStudents || 0],
            ["Content Creators", summary.totalCreators || 0],
            ["Total Courses", summary.totalCourses || 0],
            ["Published Courses", summary.publishedCourses || 0],
            ["Total Enrollments", summary.totalEnrollments || 0],
            ["Average Score (%)", summary.overallAverageScore || 0]
        ];
    }

    return rows.map((r) => r.map(escapeCell).join(",")).join("\n");
};
