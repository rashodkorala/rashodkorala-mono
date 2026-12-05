"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "./ui/button";

const subscribeNever = () => () => {};

const ThemeToggle = () => {
    const { theme, setTheme } = useTheme();
    // The theme is only known in the browser, so render nothing on the server.
    const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);

    if (!mounted) return null;

    const isDark = theme === "dark";

    const handleToggle = () => {
        setTheme(isDark ? "light" : "dark");
    };

    return (
        <Button variant="ghost" size="lg" onClick={handleToggle} className="text-xs uppercase tracking-[0.35em]">
            {isDark ? `Light` : `Dark`}
        </Button>

    );
};

export default ThemeToggle;

