import { PhotosAboutForm } from "@/components/page-content/photos-about-form"
import { getPhotosAbout } from "@/lib/actions/page-content"

export default async function PhotosAboutPage() {
  return <PhotosAboutForm saved={await getPhotosAbout()} />
}
