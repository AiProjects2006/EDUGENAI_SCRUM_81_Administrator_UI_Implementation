import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    Bell,
    BellRing,
    CheckCircle2,
    Download,
    Eye,
    Megaphone,
    RefreshCw,
    Send,
    Sparkles,
    Users,
    Zap
} from "lucide-react";

import BackofficeLayout from "../../../components/layout/BackofficeLayout.jsx";
import {
    downloadAdminNotificationLogsCsv,
    fetchAdminNotificationHub,
    sendAdminNotificationBroadcast,
    toggleAdminNotificationAutomation
} from "../../../services/backofficeService";

import "./NotificationManagement.css";

const EMPTY_HUB = {
    generatedAt: null,
    connectedServices: {
        notificationService: false,
        userService: false,
        connectedCount: 0,
        totalServices: 2
    },
    stats: {
        totalSent: 0,
        delivered: 0,
        readCount: 0,
        unreadCount: 0,
        readRate: 0,
        activeTriggers: 0,
        totalTriggers: 0
    },
    audienceCounts: {
        all: 0,
        students: 0,
        creators: 0
    },
    automations: [],
    templates: [],
    logs: []
};

const AUDIENCE_OPTIONS = [
    { id: "STUDENTS", label: "All Students", countKey: "students" },
    { id: "ALL", label: "Everyone", countKey: "all" },
    { id: "CREATORS", label: "Creators", countKey: "creators" }
];

const num = (val, fallback = 0) => {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const formatTime = (iso) => {
    if (!iso) return "Just now";
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return String(iso);
    return parsed.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

function DeliveryRing({ rate, delivered }) {
    const pct = Math.max(0, Math.min(100, Math.round(num(rate))));
    const displayPct = delivered > 0 ? pct : 0;
    const radius = 48;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (displayPct / 100) * circumference;

    return (
        <div className="nm-ring" aria-label={`Notification open rate ${pct}%`}>
            <svg viewBox="0 0 124 124" className="nm-ring-svg">
                <defs>
                    <linearGradient id="nmRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="55%" stopColor="#C4B5FD" />
                        <stop offset="100%" stopColor="#F472B6" />
                    </linearGradient>
                </defs>
                <circle className="nm-ring-track" cx="62" cy="62" r={radius} />
                <circle
                    className="nm-ring-fill"
                    cx="62"
                    cy="62"
                    r={radius}
                    stroke="url(#nmRingGrad)"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                />
            </svg>
            <div className="nm-ring-center">
                <strong>{delivered > 0 ? `${pct}%` : "0%"}</strong>
                <span>{delivered > 0 ? "opened" : "no sends"}</span>
            </div>
            <div className="nm-ring-tag">{delivered} delivered</div>
        </div>
    );
}

function NotificationManagement() {
    const [hub, setHub] = useState(EMPTY_HUB);
    const [source, setSource] = useState("loading");
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    // Composer state
    const [audience, setAudience] = useState("STUDENTS");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [eventType, setEventType] = useState("STUDENT_ANNOUNCEMENT");
    const [sending, setSending] = useState(false);

    // Log filter & UI toast
    const [logFilter, setLogFilter] = useState("ALL");
    const [toast, setToast] = useState(null);

    const showToast = useCallback((text, type = "success") => {
        setToast({ text, type });
        window.setTimeout(() => {
            setToast((current) => (current?.text === text ? null : current));
        }, 3500);
    }, []);

    const loadHub = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await fetchAdminNotificationHub();
            if (data && typeof data === "object" && data.stats) {
                setHub(data);
                setSource("live");
                setErrorMessage("");
                return;
            }
            setHub(EMPTY_HUB);
            setSource("offline");
            setErrorMessage("Backoffice API returned an empty notification response.");
        } catch (err) {
            setHub(EMPTY_HUB);
            setSource("offline");
            setErrorMessage(
                err.message ||
                    "Could not connect to Backoffice API or Notification Service. Start backend services and refresh."
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadHub();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadHub]);

    const stats = hub.stats || EMPTY_HUB.stats;
    const audienceCounts = hub.audienceCounts || EMPTY_HUB.audienceCounts;
    const automations = Array.isArray(hub.automations) ? hub.automations : [];
    const templates = Array.isArray(hub.templates) ? hub.templates : [];
    const logs = useMemo(() => (Array.isArray(hub.logs) ? hub.logs : []), [hub.logs]);
    const connected = hub.connectedServices || EMPTY_HUB.connectedServices;

    const filteredLogs = useMemo(() => {
        if (logFilter === "ALL") return logs;
        return logs.filter((item) => {
            const rec = String(item.recipientId || "").toUpperCase();
            if (logFilter === "STUDENTS") return rec === "STUDENTS" || rec === "ALL";
            if (logFilter === "CREATORS") return rec === "CREATORS" || rec === "ALL";
            return rec === logFilter;
        });
    }, [logs, logFilter]);

    const applyTemplate = (tpl) => {
        setAudience(tpl.audience || "STUDENTS");
        setSubject(tpl.subject || "");
        setMessage(tpl.message || "");
        setEventType(tpl.eventType || "ADMIN_BROADCAST");
    };

    const handleSendBroadcast = async (e) => {
        e.preventDefault();
        if (!message.trim()) {
            showToast("Please write a short message before sending.", "error");
            return;
        }
        setSending(true);
        const resolvedSubject = subject.trim() || "EduGen AI Announcement";
        const resolvedType =
            eventType ||
            (audience === "STUDENTS"
                ? "STUDENT_ANNOUNCEMENT"
                : audience === "CREATORS"
                ? "CREATOR_UPDATE"
                : "ADMIN_BROADCAST");

        try {
            const created = await sendAdminNotificationBroadcast({
                audience,
                subject: resolvedSubject,
                message: message.trim(),
                eventType: resolvedType
            });
            setSubject("");
            setMessage("");
            await loadHub();
            showToast(
                created?.deliveredViaNotificationService
                    ? `Sent live to ${created.audienceLabel || audience} via Notification Service!`
                    : `Notification queued for ${created?.audienceLabel || audience}.`
            );
        } catch (err) {
            showToast(
                err.message || "Failed to send notification. Check Backoffice & Notification Service.",
                "error"
            );
        } finally {
            setSending(false);
        }
    };

    const handleToggleAutomation = async (trigger) => {
        const nextEnabled = !trigger.enabled;
        try {
            await toggleAdminNotificationAutomation(trigger.id, nextEnabled);
            setHub((prev) => {
                const nextAutos = (prev.automations || []).map((a) =>
                    a.id === trigger.id ? { ...a, enabled: nextEnabled } : a
                );
                const activeCount = nextAutos.filter((a) => a.enabled).length;
                return {
                    ...prev,
                    automations: nextAutos,
                    stats: { ...(prev.stats || {}), activeTriggers: activeCount }
                };
            });
            showToast(`${trigger.title} turned ${nextEnabled ? "on" : "off"}.`);
        } catch (err) {
            showToast(err.message || `Could not update ${trigger.title}.`, "error");
        }
    };

    const handleExportLogs = async () => {
        let csv = await downloadAdminNotificationLogsCsv();
        if (!csv || !csv.trim()) {
            const esc = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
            const rows = [
                ["Subject", "Audience", "Status", "Read", "Sent At", "Message"],
                ...logs.map((l) => [l.subject, l.audienceLabel, l.status, l.read ? "Yes" : "No", l.createdAt, l.message])
            ];
            csv = rows.map((r) => r.map(esc).join(",")).join("\n");
        }
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "edugenai-notification-logs.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showToast("Notification log exported.");
    };

    const selectedAudienceLabel =
        AUDIENCE_OPTIONS.find((a) => a.id === audience)?.label || "All Students";
    const liveLabel =
        source === "loading"
            ? "Connecting..."
            : source === "live"
            ? connected.notificationService
                ? "Live · Notification Service"
                : "Live · Backoffice Queue"
            : "Backend offline";

    return (
        <BackofficeLayout>
            <section className="nm-page">
                <header className="nm-header">
                    <div>
                        <span className="nm-eyebrow">ADMIN PORTAL</span>
                        <h1>Notifications</h1>
                        <p>Send live updates to students and creators, and manage automatic event alerts.</p>
                    </div>

                    <div className="nm-header-actions">
                        <span
                            className={`nm-live-pill ${source !== "live" || !connected.notificationService ? "is-muted" : ""}`}
                            title="Admin UI → API Gateway → Backoffice API → Notification Service"
                        >
                            <span className="nm-live-dot" />
                            {liveLabel}
                        </span>

                        <button
                            type="button"
                            className="nm-icon-btn"
                            onClick={loadHub}
                            disabled={isLoading}
                            title="Refresh notifications"
                        >
                            <RefreshCw size={15} className={isLoading ? "nm-spin" : ""} />
                        </button>

                        <button
                            type="button"
                            className="nm-secondary-btn"
                            onClick={handleExportLogs}
                            disabled={logs.length === 0}
                        >
                            <Download size={15} />
                            Export CSV
                        </button>
                    </div>
                </header>

                {errorMessage && (
                    <div className="nm-offline-banner" role="alert">
                        <AlertCircle size={16} />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {toast && (
                    <div
                        className={`nm-toast ${toast.type === "error" ? "is-error" : ""}`}
                        role="status"
                    >
                        {toast.type === "error" ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
                        <span>{toast.text}</span>
                    </div>
                )}

                {/* Creative Hero: Notification Pulse */}
                <div className="nm-hero">
                    <div className="nm-hero-copy">
                        <span className="nm-hero-kicker">
                            <Sparkles size={13} /> NOTIFICATION PULSE
                        </span>
                        <h2>
                            Reach <strong>{num(audienceCounts.students).toLocaleString()}</strong> students &amp;{" "}
                            <strong>{num(audienceCounts.creators).toLocaleString()}</strong> creators in one click.
                        </h2>

                        <div className="nm-hero-chips">
                            <span className="nm-chip">
                                <Megaphone size={14} />
                                <strong>{num(stats.totalSent)}</strong> messages sent
                            </span>
                            <span className="nm-chip">
                                <Zap size={14} />
                                <strong>{num(stats.activeTriggers)}/{num(stats.totalTriggers)}</strong> auto-alerts active
                            </span>
                            <span className="nm-chip">
                                <BellRing size={14} />
                                Synced directly to Student Bell
                            </span>
                        </div>

                        <div className="nm-arch-strip">
                            <span className={`nm-svc-dot ${connected.notificationService ? "is-on" : ""}`}>
                                <i /> Notification Service
                            </span>
                            <span className={`nm-svc-dot ${connected.userService ? "is-on" : ""}`}>
                                <i /> User Service
                            </span>
                            <span className={`nm-svc-dot ${source === "live" ? "is-on" : ""}`}>
                                <i /> Backoffice BFF
                            </span>
                        </div>
                    </div>

                    <DeliveryRing rate={stats.readRate} delivered={num(stats.delivered)} />
                </div>

                {/* 4 Simple KPI Cards */}
                <div className="nm-kpi-grid">
                    <article className="nm-kpi-card">
                        <div className="nm-kpi-icon violet"><Send size={19} /></div>
                        <div className="nm-kpi-body">
                            <span>Total Sent</span>
                            <strong>{num(stats.totalSent)}</strong>
                            <small>broadcasts &amp; alerts</small>
                        </div>
                    </article>

                    <article className="nm-kpi-card">
                        <div className="nm-kpi-icon green"><CheckCircle2 size={19} /></div>
                        <div className="nm-kpi-body">
                            <span>Delivered</span>
                            <strong>{num(stats.delivered)}</strong>
                            <small>in-app ready</small>
                        </div>
                    </article>

                    <article className="nm-kpi-card">
                        <div className="nm-kpi-icon blue"><Eye size={19} /></div>
                        <div className="nm-kpi-body">
                            <span>Opened</span>
                            <strong>{num(stats.readCount)}</strong>
                            <small>{num(stats.readRate)}% read rate</small>
                        </div>
                    </article>

                    <article className="nm-kpi-card">
                        <div className="nm-kpi-icon pink"><Zap size={19} /></div>
                        <div className="nm-kpi-body">
                            <span>Auto Triggers</span>
                            <strong>{num(stats.activeTriggers)}</strong>
                            <small>of {num(stats.totalTriggers)} configured</small>
                        </div>
                    </article>
                </div>

                {/* 2-Column Creative Workspace */}
                <div className="nm-workspace-grid">
                    {/* Left: Broadcast Studio + Live Student Preview */}
                    <article className="nm-card">
                        <div className="nm-card-head">
                            <div>
                                <span className="nm-eyebrow">BROADCAST STUDIO</span>
                                <h2>Send a quick announcement</h2>
                            </div>
                            <span className="nm-pill-muted">Instant delivery</span>
                        </div>

                        {templates.length > 0 && (
                            <div className="nm-templates-row">
                                {templates.map((tpl) => (
                                    <button
                                        key={tpl.id}
                                        type="button"
                                        className="nm-template-chip"
                                        onClick={() => applyTemplate(tpl)}
                                    >
                                        <Sparkles size={12} />
                                        {tpl.label}
                                    </button>
                                ))}
                            </div>
                        )}

                        <form className="nm-form" onSubmit={handleSendBroadcast}>
                            <div className="nm-audience-pills" role="radiogroup" aria-label="Target audience">
                                {AUDIENCE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        className={audience === opt.id ? "is-active" : ""}
                                        onClick={() => {
                                            setAudience(opt.id);
                                            setEventType(
                                                opt.id === "STUDENTS"
                                                    ? "STUDENT_ANNOUNCEMENT"
                                                    : opt.id === "CREATORS"
                                                    ? "CREATOR_UPDATE"
                                                    : "ADMIN_BROADCAST"
                                            );
                                        }}
                                    >
                                        <Users size={13} />
                                        <span>{opt.label}</span>
                                        <small>{num(audienceCounts[opt.countKey]).toLocaleString()}</small>
                                    </button>
                                ))}
                            </div>

                            <input
                                type="text"
                                className="nm-input"
                                placeholder="Short catchy title (e.g. Weekend Math Challenge!)"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                maxLength={90}
                            />

                            <textarea
                                className="nm-textarea"
                                rows={3}
                                placeholder="Write a warm, simple message learners or creators will immediately understand..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                maxLength={320}
                            />

                            {/* Creative Live Bell Preview */}
                            <div className="nm-live-preview">
                                <div className="nm-preview-badge">
                                    <Bell size={14} />
                                </div>
                                <div className="nm-preview-copy">
                                    <span className="nm-preview-tag">Live preview · {selectedAudienceLabel}</span>
                                    <strong>{subject.trim() || "Your announcement title"}</strong>
                                    <p>{message.trim() || "Type above to preview how this notification appears in the Student Bell."}</p>
                                </div>
                            </div>

                            <div className="nm-form-foot">
                                <span className="nm-char-count">{message.length}/320</span>
                                <button
                                    type="submit"
                                    className="nm-primary-btn"
                                    disabled={sending || !message.trim()}
                                >
                                    <Send size={15} />
                                    {sending ? "Sending..." : `Send to ${selectedAudienceLabel}`}
                                </button>
                            </div>
                        </form>
                    </article>

                    {/* Right: Smart Auto-Triggers */}
                    <article className="nm-card">
                        <div className="nm-card-head">
                            <div>
                                <span className="nm-eyebrow">SMART AUTOMATIONS</span>
                                <h2>Automatic event alerts</h2>
                            </div>
                            <span className="nm-pill-muted">Event-driven</span>
                        </div>

                        {automations.length === 0 ? (
                            <div className="nm-empty">
                                <Zap size={18} />
                                <span>
                                    {isLoading
                                        ? "Loading automatic event alerts..."
                                        : "Connect to Backoffice API to manage automatic event alerts."}
                                </span>
                            </div>
                        ) : (
                            <div className="nm-auto-list">
                                {automations.map((item) => (
                                    <div className="nm-auto-row" key={item.id}>
                                        <div className="nm-auto-copy">
                                            <div className="nm-auto-title-line">
                                                <strong>{item.title}</strong>
                                                <span className="nm-source-tag">{item.sourceService}</span>
                                            </div>
                                            <p>{item.description}</p>
                                        </div>

                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={Boolean(item.enabled)}
                                            className={`nm-switch ${item.enabled ? "is-on" : ""}`}
                                            onClick={() => handleToggleAutomation(item)}
                                        >
                                            <span />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </article>
                </div>

                {/* Bottom: Clean Live Delivery Feed */}
                <article className="nm-card">
                    <div className="nm-card-head">
                        <div>
                            <span className="nm-eyebrow">DELIVERY HISTORY</span>
                            <h2>Latest notifications sent</h2>
                        </div>

                        <div className="nm-filter-pills">
                            {[
                                { id: "ALL", label: "All" },
                                { id: "STUDENTS", label: "Students" },
                                { id: "CREATORS", label: "Creators" }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    className={logFilter === tab.id ? "is-active" : ""}
                                    onClick={() => setLogFilter(tab.id)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="nm-empty">
                            <Bell size={18} />
                            <span>Loading live delivery history...</span>
                        </div>
                    ) : filteredLogs.length === 0 ? (
                        <div className="nm-empty">
                            <Bell size={20} />
                            <span>No live notifications sent yet — compose and send your first broadcast above!</span>
                        </div>
                    ) : (
                        <div className="nm-feed-list">
                            {filteredLogs.slice(0, 12).map((item, idx) => (
                                <div className="nm-feed-row" key={item.eventId || item.id || idx}>
                                    <div className="nm-feed-icon">
                                        <BellRing size={15} />
                                    </div>
                                    <div className="nm-feed-copy">
                                        <strong>{item.subject}</strong>
                                        <p>{item.message}</p>
                                    </div>
                                    <span className="nm-audience-tag">{item.audienceLabel || item.recipientId}</span>
                                    <span className="nm-feed-time">{formatTime(item.createdAt)}</span>
                                    <span className={`nm-status-pill ${item.read ? "is-read" : ""}`}>
                                        {item.read ? "Read" : item.status || "Delivered"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </article>
            </section>
        </BackofficeLayout>
    );
}

export default NotificationManagement;
