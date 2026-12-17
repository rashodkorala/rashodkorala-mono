/** The public storage that apps/lightroom-sync fills. Local dev can point at the sync's test storage. */
const PHOTO_FILES_URL = process.env.NEXT_PUBLIC_PHOTO_FILES_URL || "https://photo-files.rashodkorala.com";

export const CATEGORY_LABELS = {
    architecture: "Architecture",
    nature: "Nature",
    street: "Street",
    travel: "Travel",
    wildlife: "Wildlife",
    night: "Night",
    abstract: "Abstract",
    interior_spaces: "Interior Spaces",
} as const;
export type Category = keyof typeof CATEGORY_LABELS;

/** One entry of photos.json, as apps/lightroom-sync/src/sync.ts writes it. */
export interface Photo {
    id: string;
    title: string | null;
    caption: string | null;
    categories: Category[];
    /** The same photo at several sizes, smallest first. */
    files: { path: string; width: number; height: number }[];
}

/** Throws when the list cannot be read, so the gallery never mistakes an outage for having no photos. */
export async function fetchPhotos(signal: AbortSignal): Promise<Photo[]> {
    const response = await fetch(photoUrl("photos.json"), { signal });
    if (!response.ok) throw new Error(`The photo list answered ${response.status}`);
    const body: { photos?: Photo[] } = await response.json();
    if (!Array.isArray(body.photos)) throw new Error("The photo list has an unexpected shape");
    return body.photos;
}

export function photoUrl(path: string): string {
    return `${PHOTO_FILES_URL}/${path}`;
}

export function photoSrcSet(photo: Photo): string {
    return photo.files.map((file) => `${photoUrl(file.path)} ${file.width}w`).join(", ");
}
