export interface ContactForm {
    name: string;
    email: string;
    subject: string;
    message: string;
}

/** The most characters each field accepts, in the form and on the server. */
export const CONTACT_FIELD_LIMITS: Record<keyof ContactForm, number> = {
    name: 100,
    email: 254,
    subject: 200,
    message: 5000,
};
