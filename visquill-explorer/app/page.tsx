"use client";

import PreviewStage from "@/components/DataLensDemo/PreviewStage";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col min-h-0 bg-white">
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="px-4 py-3 border-b border-gray-200 flex justify-between items-center shrink-0 shadow-sm z-10"
      >
        <div className="flex items-baseline gap-3 min-w-0">
          <h2 className="text-base font-semibold text-gray-900 whitespace-nowrap m-0 tracking-tight">Data Lens</h2>
          <span className="text-sm text-gray-500 whitespace-nowrap">Lenses / Data Lens</span>
        </div>
      </motion.header>
      <section className="flex-1 p-0 min-h-0 overflow-hidden relative">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          className="flex flex-col h-full w-full bg-transparent"
        >
          <PreviewStage />
        </motion.div>
      </section>
    </main>
  );
}
