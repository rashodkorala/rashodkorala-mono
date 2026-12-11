import Dashboard from "@/components/dashboard";
import { getPhotos } from "@/lib/actions/photos";
import { getAnalyticsSummary } from "@/lib/actions/analytics";

export default async function Page() {
  const [photos, analytics] = await Promise.all([
    getPhotos().catch(() => []),
    getAnalyticsSummary().then(
      (summary) => ({ summary, error: null }),
      (error: unknown) => {
        console.error("Analytics summary error:", error);
        return {
          summary: null,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    ),
  ]);

  return (
    <Dashboard
      photosCount={photos.length}
      analytics={analytics.summary}
      analyticsError={analytics.error}
    />
  );
}
