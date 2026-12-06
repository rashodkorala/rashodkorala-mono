"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { hasSeenIntro, rememberIntroSeen } from "@/utils/opening-intro";

const subscribeNever = () => () => {};

/**
 * Plays once per browser session over the home page. The page underneath is
 * already rendered, so crawlers get the gallery and the intro fades out onto it.
 */
const OpeningAnimation = () => {
    // The server cannot know, so it renders the intro and the inline script in
    // app/page.tsx hides it before paint for visitors who have seen it.
    const seenBefore = useSyncExternalStore(subscribeNever, hasSeenIntro, () => false);
    const [finished, setFinished] = useState(false);
    const playing = !seenBefore && !finished;
    const [animationStage, setAnimationStage] = useState<'first' | 'second' | 'third' | 'complete'>('first');

    const completeIntro = useCallback(() => {
        rememberIntroSeen();
        setFinished(true);
    }, []);

    useEffect(() => {
        if (!playing) return;
        const firstTimer = setTimeout(() => setAnimationStage('second'), 2000);
        const secondTimer = setTimeout(() => setAnimationStage('third'), 4500);
        const thirdTimer = setTimeout(() => setAnimationStage('complete'), 7500);
        const endTimer = setTimeout(() => completeIntro(), 8500);

        return () => {
            clearTimeout(firstTimer);
            clearTimeout(secondTimer);
            clearTimeout(thirdTimer);
            clearTimeout(endTimer);
        };
    }, [playing, completeIntro]);

    return (
        <AnimatePresence>
            {playing && (
                <motion.div
                    key="opening-intro"
                    data-opening-intro
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                    className="fixed inset-0 z-[9999] bg-background flex items-center justify-center"
                >
                    <button
                        type="button"
                        onClick={completeIntro}
                        className="absolute top-5 right-5 md:top-8 md:right-8 text-xs md:text-sm tracking-[0.08em] uppercase text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Skip intro
                    </button>
                    <div className="relative font-light">
                        <AnimatePresence mode="wait">

                            {/* Stage 1 */}
                            {animationStage === 'first' && (
                                <motion.div
                                    key="first"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.8, ease: "easeInOut" }}
                                    className="text-center"
                                >
                                    <p className="text-[clamp(2.5rem,8vw,6rem)] leading-[0.95] tracking-tight font-extralight">
                                        Photos
                                    </p>
                                    <p className="text-[clamp(1rem,2vw,1.5rem)] text-muted-foreground mt-4 tracking-wide font-light">
                                        by Rashod Korala
                                    </p>
                                </motion.div>
                            )}

                            {/* Stage 2 */}
                            {animationStage === 'second' && (
                                <motion.div
                                    key="second"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.8, ease: "easeInOut" }}
                                    className="text-center max-w-3xl px-6"
                                >
                                    <p className="text-[clamp(1.5rem,4vw,2.5rem)] font-light tracking-tight leading-[1.2]">
                                        The world, as I see it.
                                    </p>
                                </motion.div>
                            )}

                            {/* Stage 3 */}
                            {animationStage === 'third' && (
                                <motion.div
                                    key="third"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.8, ease: "easeInOut" }}
                                    className="text-center max-w-3xl px-6"
                                >
                                    <p className="text-[clamp(1.125rem,2vw,1.35rem)] text-muted-foreground leading-relaxed font-light">
                                        Where light meets memory, and fleeting atmospheres become something to hold.
                                        Each frame captures not just what was seen, but how it felt to be there,
                                        in that particular light, at that particular moment.
                                    </p>
                                </motion.div>
                            )}

                        </AnimatePresence>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default OpeningAnimation;