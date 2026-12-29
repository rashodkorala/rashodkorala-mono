import PageShell from "@/src/components/page-shell";
import { getAboutContent } from "@/lib/supabase/about";
import { getCv } from "@/lib/supabase/cv";
import CVContent, { type CvView } from "@/src/components/cv/CVContent";

/** Both CV pages read the same saved CV; `view` only decides how much of it is opened. */
export default async function CvPage({ view }: { view: CvView }) {
  const [cv, { links }] = await Promise.all([getCv(), getAboutContent()]);
  return (
    <PageShell>
      <CVContent cv={cv} links={links.filter((link) => link.onCv)} view={view} />
    </PageShell>
  );
}
