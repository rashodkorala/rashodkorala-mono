"use client";

import { useEffect, useState } from "react";
import { paragraphs, type PhotosAbout } from "@rashodkorala/site-content/photos-about";
import { MediaImage } from "@rashodkorala/image";
import { motion } from "framer-motion";
import { fetchAboutText } from "@/lib/about-text";
import ThemeToggle from "../ThemeToggle";

/** `builtText` is what the CMS held at the last deploy. Pages here are static files, so the browser asks for newer text. */
const About = ({ builtText }: { builtText: PhotosAbout }) => {
    const [text, setText] = useState(builtText);

    useEffect(() => {
        const controller = new AbortController();
        fetchAboutText(controller.signal).then(setText, (error: unknown) => {
            if (!controller.signal.aborted) console.error("Could not check for newer About text:", error);
        });
        return () => controller.abort();
    }, []);

    const sectionVariants = {
        hidden: { opacity: 0, y: 50 },
        visible: {
            opacity: 1,
            y: 0,
        },
    };

    return (
        <div className="bg-background text-foreground transition-colors duration-300">
            <motion.section
                className="px-6 md:px-12 lg:px-16 py-12 border-b border-border"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={sectionVariants}
                transition={{ duration: 0.6, ease: "easeOut" }}
            >
                <div className="flex justify-between items-center gap-10 w-full mb-8">
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="text-xs md:text-sm uppercase tracking-[0.35em] md:tracking-[0.45em] text-muted-foreground"
                    >
                        Rashod Korala — Photographer
                    </motion.p>
                    <div className="hidden md:block ml-auto md:ml-0">
                        <ThemeToggle />
                    </div>
                </div>
                <div className="max-w-5xl space-y-8">
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, delay: 0.3 }}
                        className="text-[clamp(3rem,8vw,6.5rem)] leading-[0.95] font-light"
                    >
                        {text.heading}
                    </motion.h1>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.5 }}
                            className="text-lg md:text-xl text-muted-foreground leading-relaxed space-y-4"
                        >
                            {paragraphs(text.intro).map((paragraph, index) => (
                                <span key={index} className="block">{paragraph}</span>
                            ))}
                        </motion.p>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.6 }}
                            className="relative"
                        >
                            <div className="aspect-[4/5] overflow-hidden">
                                <MediaImage
                                    src="/about.jpg"
                                    alt="Rashod Korala - Photographer"
                                    className="w-full h-full object-cover"
                                    width={500}
                                    height={600}
                                    priority
                                />
                            </div>
                        </motion.div>
                    </div>
                </div>
            </motion.section>

            <motion.section
                className="px-6 md:px-12 lg:px-16 py-16 border-b border-border"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={sectionVariants}
                transition={{ duration: 0.6, ease: "easeOut" }}
            >
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="text-xs uppercase tracking-[0.45em] text-muted-foreground mb-10"
                >
                    Expertise
                </motion.p>
                <div className="max-w-5xl space-y-8">
                    <motion.h2
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        className="text-4xl md:text-5xl font-light max-w-3xl leading-tight"
                    >
                        {text.approachHeading}
                    </motion.h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
                        {text.approach.map(({ title, text: description }, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: 0.3 + (index % 3) * 0.1 }}
                                className="space-y-3"
                            >
                                <h3 className="text-lg font-light text-foreground">{title}</h3>
                                <p className="text-muted-foreground leading-relaxed">{description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </motion.section>

            <motion.section
                className="px-6 md:px-12 lg:px-16 py-16 flex flex-col gap-6"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={sectionVariants}
                transition={{ duration: 0.6, ease: "easeOut" }}
            >
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="text-xs uppercase tracking-[0.45em] text-muted-foreground"
                >
                    Connect
                </motion.p>
                <motion.h2
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="text-4xl md:text-5xl font-light max-w-3xl leading-tight"
                >
                    {text.connectHeading}
                </motion.h2>
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="text-lg text-muted-foreground max-w-2xl leading-relaxed"
                >
                    {text.connectText}
                </motion.p>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="flex flex-col sm:flex-row gap-6 text-lg font-light"
                >
                    <a
                        href="/contact"
                        className="underline underline-offset-4 decoration-muted-foreground hover:text-foreground"
                    >
                        Get in Touch
                    </a>
                </motion.div>
            </motion.section>
        </div>
    );
};

export default About;
