"use client";

import { useEffect, useRef } from "react";
import { run } from "./demo";
import { VisQuill } from "@visquill/visquill-gdk";

export default function PreviewStage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clear previous instances if any
    VisQuill.disposeAll();
    containerRef.current.innerHTML = "";

    try {
      run(containerRef.current);
    } catch (error) {
      console.error("Failed to run demo:", error);
    }

    return () => {
      VisQuill.disposeAll();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full" />;
}
