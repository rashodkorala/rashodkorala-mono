"use server";

import { CONTACT_FIELD_LIMITS, type ContactForm } from "@/lib/contact-form";

/** Anyone can call this action with anything, so it accepts only the form's own fields, filled in and not too long. */
function parseContactForm(data: unknown): ContactForm | null {
    if (typeof data !== "object" || data === null) return null;
    const given = data as Record<string, unknown>;
    const form: ContactForm = { name: "", email: "", subject: "", message: "" };
    for (const field of Object.keys(CONTACT_FIELD_LIMITS) as (keyof ContactForm)[]) {
        const value = given[field];
        if (typeof value !== "string" || !value.trim() || value.length > CONTACT_FIELD_LIMITS[field]) return null;
        form[field] = value;
    }
    return /^[^\s@]+@[^\s@]+$/.test(form.email) ? form : null;
}

export async function submitContactForm(data: ContactForm): Promise<{ success: boolean; message: string }> {
    const form = parseContactForm(data);
    if (!form) {
        return { success: false, message: "Please fill in every field and check your email address." };
    }

    const accessKey = process.env.CONTACT_FORM_KEY;
    if (!accessKey) {
        console.error("CONTACT_FORM_KEY is not configured");
        return { success: false, message: "Contact form is not configured." };
    }

    try {
        const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                ...form,
                access_key: accessKey,
                from_name: "A message from Photos by Rashod Korala's website",
            }),
        });

        // Web3Forms replies { success, message } for both accepted and rejected submissions.
        const result = (await response.json()) as { success?: unknown; message?: unknown };
        return {
            success: result.success === true,
            message: typeof result.message === "string" ? result.message : "Failed to send message. Please try again.",
        };
    } catch (error) {
        console.error("Contact form submission error:", error);
        return { success: false, message: "Failed to send message. Please try again." };
    }
}
