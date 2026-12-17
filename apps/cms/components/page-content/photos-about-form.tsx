"use client"

import { photosAboutSchema, type PhotosAbout } from "@rashodkorala/site-content/photos-about"
import { FormSection, ItemList, TextField } from "@/components/page-content/fields"
import { PageForm } from "@/components/page-content/page-form"
import { savePhotosAbout } from "@/lib/actions/page-content"

export function PhotosAboutForm({ saved }: { saved: PhotosAbout }) {
  return (
    <PageForm
      title="Photos About"
      description="The About page on photos.rashodkorala.com. Saving updates the site right away."
      saved={saved}
      schema={photosAboutSchema}
      onSave={savePhotosAbout}
    >
      {(text, update) => (
        <>
          <FormSection title="Introduction">
            <TextField label="Heading" required value={text.heading} onChange={(value) => update("heading", value)} />
            <TextField
              label="Text"
              required
              rows={14}
              value={text.intro}
              onChange={(value) => update("intro", value)}
              hint="A blank line starts a new paragraph."
            />
          </FormSection>

          <FormSection title="Expertise">
            <TextField
              label="Heading"
              required
              value={text.approachHeading}
              onChange={(value) => update("approachHeading", value)}
            />
            <ItemList
              items={text.approach}
              onChange={(items) => update("approach", items)}
              itemName="kind of photography"
              newItem={{ title: "", text: "" }}
            >
              {(item, change) => (
                <>
                  <TextField label="Name" required value={item.title} onChange={(title) => change({ ...item, title })} />
                  <TextField
                    label="Description"
                    required
                    rows={2}
                    value={item.text}
                    onChange={(description) => change({ ...item, text: description })}
                  />
                </>
              )}
            </ItemList>
          </FormSection>

          <FormSection title="Connect">
            <TextField
              label="Heading"
              required
              value={text.connectHeading}
              onChange={(value) => update("connectHeading", value)}
            />
            <TextField
              label="Text"
              required
              rows={5}
              value={text.connectText}
              onChange={(value) => update("connectText", value)}
            />
          </FormSection>
        </>
      )}
    </PageForm>
  )
}
