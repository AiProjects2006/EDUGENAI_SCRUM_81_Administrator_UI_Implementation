import { fetchBackofficeProgressOverview } from "./backofficeService";

/**
 * Progress analytics routed strictly through API Gateway (:8087) -> Backoffice API (:8086) -> Progress Service (:8088)
 * in accordance with the system architecture diagram.
 */
export const fetchPlatformAnalytics = async () => {
    const data = await fetchBackofficeProgressOverview();
    return {
        data: data || {},
        source: "backoffice"
    };
};
