import Dashboard from "@/components/dashboard";
import { getAnalyticsSummary } from "@/lib/actions/analytics";

export default async function Page() {
  const analytics = await getAnalyticsSummary().then(
    (summary) => ({ summary, error: null }),
    (error: unknown) => {
      console.error("Analytics summary error:", error);
      return {
        summary: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  );

  return (
    <Dashboard
      analytics={analytics.summary}
      analyticsError={analytics.error}
    />
  );
}
