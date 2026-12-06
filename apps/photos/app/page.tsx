import Main from "@/components/Pages/Home";
import OpeningAnimation from "@/components/OpeningAnimation";
import { getPhotos } from "@/app/actions/photos";
import { markIntroSeenScript } from "@/utils/opening-intro";

export default async function HomePage() {
    // Read at build time (the page is prerendered), so crawlers get the photos
    // in the HTML. The gallery fetches the current list again in the browser.
    const photos = await getPhotos("all");

    return (
        <>
            <script dangerouslySetInnerHTML={{ __html: markIntroSeenScript }} />
            <OpeningAnimation />
            <Main initialPhotos={photos} />
        </>
    );
}
