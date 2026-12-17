import { CvForm } from "@/components/page-content/cv-form"
import { getCv } from "@/lib/actions/page-content"

export default async function CvPage() {
  return <CvForm saved={await getCv()} />
}
