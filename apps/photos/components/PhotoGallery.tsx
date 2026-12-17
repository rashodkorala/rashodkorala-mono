import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { CATEGORY_LABELS, fetchPhotos, photoSrcSet, photoUrl, type Category, type Photo } from "@/lib/photos";

const CARD_RATIO = 3 / 4;
/** Cards fade in one by one up to here, then together, so a long gallery is never blank for seconds. */
const LAST_STAGGERED_CARD = 11;
const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

type LoadState = { status: "loading" } | { status: "failed" } | { status: "ready"; photos: Photo[] };

function shuffle(photos: Photo[]): Photo[] {
    const shuffled = [...photos];
    for (let last = shuffled.length - 1; last > 0; last--) {
        const other = Math.floor(Math.random() * (last + 1));
        [shuffled[last], shuffled[other]] = [shuffled[other], shuffled[last]];
    }
    return shuffled;
}

const altText = (photo: Photo) => photo.caption ?? photo.title ?? "Photograph by Rashod Korala";

/**
 * The card widths of the grid below, after the page's sidebar, padding and gaps.
 * A card crops to 3:4, so a wider photo is drawn wider than its card and needs a larger file.
 */
function cardSizes({ files }: Photo): string {
    const { width, height } = files[0];
    const scale = Math.max(1, width / height / CARD_RATIO).toFixed(2);
    return [
        `(max-width: 639px) calc((100vw - 48px) * ${scale})`,
        `(max-width: 1023px) calc((50vw - 36px) * ${scale})`,
        `(max-width: 1279px) calc((33.3vw - 165px) * ${scale})`,
        `calc((25vw - 130px) * ${scale})`,
    ].join(", ");
}

const PhotoGallery = () => {
    const [load, setLoad] = useState<LoadState>({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    const [category, setCategory] = useState<Category | "all">("all");
    const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
    const closePhoto = useCallback(() => setSelectedPhoto(null), []);

    useEffect(() => {
        const controller = new AbortController();
        fetchPhotos(controller.signal).then(
            (photos) => setLoad({ status: "ready", photos: shuffle(photos) }),
            (error: unknown) => {
                if (controller.signal.aborted) return;
                console.error("Could not load the photos:", error);
                setLoad({ status: "failed" });
            },
        );
        return () => controller.abort();
    }, [attempt]);

    if (load.status === "loading") {
        return (
            <div role="status" aria-label="Loading photos" className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-foreground" />
            </div>
        );
    }

    if (load.status === "failed") {
        return (
            <div role="alert" className="flex flex-col items-center justify-center gap-4 min-h-[400px] text-center">
                <p className="text-muted-foreground">The photos could not be loaded.</p>
                <Button
                    variant="outline"
                    onClick={() => {
                        setLoad({ status: "loading" });
                        setAttempt((current) => current + 1);
                    }}
                >
                    Try again
                </Button>
            </div>
        );
    }

    const usedCategories = CATEGORIES.filter((name) => load.photos.some((photo) => photo.categories.includes(name)));
    const photos = category === "all" ? load.photos : load.photos.filter((photo) => photo.categories.includes(category));

    return (
        <div className="space-y-8">
            {usedCategories.length > 0 && (
                <div className="flex justify-end w-full">
                    <div className="flex items-center gap-3 text-xs uppercase tracking-[0.35em] text-muted-foreground">
                        <span id="gallery-filter">Filter</span>
                        <Select value={category} onValueChange={(value) => setCategory(value as Category | "all")}>
                            <SelectTrigger className="w-40" aria-labelledby="gallery-filter">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                {usedCategories.map((name) => (
                                    <SelectItem key={name} value={name}>
                                        {CATEGORY_LABELS[name]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}

            <motion.div
                // Replays the entrance when the category changes.
                key={category}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                initial="hidden"
                animate="visible"
            >
                {photos.map((photo, index) => (
                    <motion.button
                        type="button"
                        key={photo.id}
                        variants={{
                            hidden: { opacity: 0, scale: 0.9, y: 20 },
                            visible: {
                                opacity: 1,
                                scale: 1,
                                y: 0,
                                transition: {
                                    duration: 0.5,
                                    ease: "easeOut",
                                    delay: Math.min(index, LAST_STAGGERED_CARD) * 0.1,
                                },
                            },
                        }}
                        whileHover={{ scale: 1.02, y: -5, transition: { duration: 0.2 } }}
                        className="group relative block w-full cursor-pointer overflow-hidden aspect-[3/4] shadow-md hover:shadow-xl transition-shadow duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
                        onClick={() => setSelectedPhoto(photo)}
                    >
                        <img
                            src={photoUrl(photo.files[0].path)}
                            srcSet={photoSrcSet(photo)}
                            sizes={cardSizes(photo)}
                            alt={altText(photo)}
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                    </motion.button>
                ))}
            </motion.div>

            <AnimatePresence>
                {selectedPhoto && <PhotoViewer key={selectedPhoto.id} photo={selectedPhoto} onClose={closePhoto} />}
            </AnimatePresence>
        </div>
    );
};

function PhotoViewer({ photo, onClose }: { photo: Photo; onClose: () => void }) {
    const largest = photo.files[photo.files.length - 1];

    useEffect(() => {
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [onClose]);

    return (
        <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={altText(photo)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.figure
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="relative"
                onClick={(event) => event.stopPropagation()}
            >
                <img
                    src={photoUrl(largest.path)}
                    srcSet={photoSrcSet(photo)}
                    sizes={`min(calc(100vw - 2rem), calc((100dvh - 2rem) * ${(largest.width / largest.height).toFixed(3)}))`}
                    width={largest.width}
                    height={largest.height}
                    alt={altText(photo)}
                    className="block w-auto h-auto max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)]"
                />
                {(photo.title || photo.caption) && (
                    <motion.figcaption
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-4"
                    >
                        {photo.title && <h3 className="text-xl font-semibold">{photo.title}</h3>}
                        {photo.caption && <p className={photo.title ? "mt-2" : undefined}>{photo.caption}</p>}
                    </motion.figcaption>
                )}
                <button
                    type="button"
                    autoFocus
                    aria-label="Close photo"
                    className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-black/40 text-white text-2xl leading-none hover:bg-black/60 transition-colors focus-visible:outline-2 focus-visible:outline-white"
                    onClick={onClose}
                >
                    ×
                </button>
            </motion.figure>
        </motion.div>
    );
}

export default PhotoGallery;
