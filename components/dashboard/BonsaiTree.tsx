"use client";

import { useEffect, useRef } from "react";
import { motion, useAnimation, useReducedMotion } from "framer-motion";

interface BonsaiTreeProps {
  completionRate?: number;
  pulse?: number;
  reducedMotion?: boolean;
  className?: string;
}

export function BonsaiTree({
  completionRate = 0,
  pulse,
  reducedMotion: appReducedMotion = false,
  className,
}: BonsaiTreeProps) {
  const systemReducedMotion = useReducedMotion();
  const shouldBeStill = systemReducedMotion || appReducedMotion;

  const bloomControls = useAnimation();
  const swayL = useAnimation();
  const swayR = useAnimation();
  const swayT = useAnimation();
  const prevPulse = useRef<number | undefined>(undefined);

  // Sway idle loop via Framer Motion (evita problemas de CSS transform-origin em SVG)
  useEffect(() => {
    if (shouldBeStill) {
      swayL.stop();
      swayR.stop();
      swayT.stop();
      return;
    }

    const loop = async (ctrl: ReturnType<typeof useAnimation>, yAmt: number, dur: number, delay: number) => {
      await new Promise(r => setTimeout(r, delay));
      while (true) {
        await ctrl.start({ y: -yAmt, transition: { duration: dur / 2, ease: "easeInOut" } });
        await ctrl.start({ y: 0,     transition: { duration: dur / 2, ease: "easeInOut" } });
      }
    };

    loop(swayL, 4, 4.5, 0);
    loop(swayR, 3, 5.2, 800);
    loop(swayT, 2.5, 6.0, 1400);

    return () => {
      swayL.stop();
      swayR.stop();
      swayT.stop();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldBeStill]);

  // Bloom ao completar tarefa
  useEffect(() => {
    if (!pulse || pulse === prevPulse.current || shouldBeStill) return;
    prevPulse.current = pulse;
    bloomControls.start({
      scale: [1, 1.12, 1.04, 1],
      transition: { duration: 0.6, ease: "easeOut" },
    });
  }, [pulse, bloomControls, shouldBeStill]);

  const fo = (base: number) => base + (completionRate / 100) * 0.2;

  return (
    <motion.svg
      viewBox="0 0 140 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      whileHover={shouldBeStill ? undefined : { scale: 1.04 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
    >
      {/* Vaso */}
      <ellipse cx="70"  cy="162" rx="25" ry="8"  fill="#8B7355" opacity={0.5}  />
      <ellipse cx="58"  cy="158" rx="18" ry="10" fill="#9C8464" opacity={0.45} />
      <ellipse cx="82"  cy="160" rx="15" ry="8"  fill="#7A6448" opacity={0.45} />

      {/* Tronco */}
      <path d="M70 170 L65 130 L60 100 L70 80 L80 100 L75 130 Z" fill="#5C4033" opacity={0.7} />

      {/* Cluster esquerdo — sway Y independente */}
      <motion.g animate={swayL}>
        <motion.g animate={bloomControls}>
          <ellipse cx="45" cy="75" rx="38" ry="30" fill="#4A6741" opacity={fo(0.75)} />
          <ellipse cx="40" cy="65" rx="28" ry="22" fill="#5A7D4E" opacity={fo(0.65)} />
        </motion.g>
      </motion.g>

      {/* Cluster direito — sway Y fase oposta */}
      <motion.g animate={swayR}>
        <motion.g animate={bloomControls}>
          <ellipse cx="95"  cy="80" rx="35" ry="28" fill="#3D5C35" opacity={fo(0.75)} />
          <ellipse cx="100" cy="70" rx="25" ry="20" fill="#4F7044" opacity={fo(0.65)} />
        </motion.g>
      </motion.g>

      {/* Cluster topo — sway Y mais sutil */}
      <motion.g animate={swayT}>
        <motion.g animate={bloomControls}>
          <ellipse cx="70" cy="55" rx="30" ry="25" fill="#6B9460" opacity={fo(0.70)} />
        </motion.g>
      </motion.g>

      {/* Folhinhas caindo — só quando animação ativa */}
      {!shouldBeStill && (
        <>
          <motion.ellipse
            cx={52} cy={62} rx={3} ry={2} fill="#5A7D4E"
            animate={{ y: [0, 68], x: [0, -8], opacity: [0, 0.5, 0.3, 0] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: "easeIn", delay: 0 }}
          />
          <motion.ellipse
            cx={90} cy={52} rx={3} ry={2} fill="#4A6741"
            animate={{ y: [0, 68], x: [0, -8], opacity: [0, 0.5, 0.3, 0] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: "easeIn", delay: 2.8 }}
          />
          <motion.ellipse
            cx={70} cy={58} rx={2.5} ry={2} fill="#6B9460"
            animate={{ y: [0, 68], x: [0, -8], opacity: [0, 0.5, 0.3, 0] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: "easeIn", delay: 5.1 }}
          />
        </>
      )}
    </motion.svg>
  );
}
