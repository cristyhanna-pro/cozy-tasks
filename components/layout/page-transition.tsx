"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const ease = [0.25, 0.46, 0.45, 0.94] as const;

// Enter-only fade. AnimatePresence mode="wait" held the new page until the old one
// finished its exit animation, which made taps feel dead on mobile.
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease } }}
      style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}
    >
      {children}
    </motion.div>
  );
}
