import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/** False during server render and hydration, true once running in the browser. */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}
