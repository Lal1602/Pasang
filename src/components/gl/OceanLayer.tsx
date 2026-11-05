"use client";

import dynamic from "next/dynamic";

/** ogl + the shader load after hydration, in their own chunk. */
const Ocean = dynamic(() => import("./Ocean"), { ssr: false });

export function OceanLayer() {
  return <Ocean />;
}
