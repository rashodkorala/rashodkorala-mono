"use client";

import Main from "@/components/Pages/Home";
import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

const subscribeNever = () => () => {};
const readHasSeenIntro = () => sessionStorage.getItem("hasSeenOpeningAnimation") === "true";

export default function HomePage() {
    const router = useRouter();
    // null on the server, where sessionStorage does not exist.
    const hasSeenIntro = useSyncExternalStore(subscribeNever, readHasSeenIntro, () => null);

    useEffect(() => {
        if (hasSeenIntro === false) router.replace("/intro");
    }, [hasSeenIntro, router]);

    if (!hasSeenIntro) return null;

    return <Main />;
}
