import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    // Photos arrive from Lightroom already sized, so next/image would only resize them again.
    files: ["components/PhotoGallery.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  { ignores: [".next/**", "dist/**", ".vinext/**", ".cloudflare/**", "next-env.d.ts"] },
];

export default eslintConfig;
