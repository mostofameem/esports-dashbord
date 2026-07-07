/**
 * ChampionCelebration — fires a confetti burst + animated trophy reveal.
 *
 * Renders nothing visible if `champion` is null. Uses `canvas-confetti` for the
 * burst (skipped if the user prefers reduced motion) and Framer Motion for the
 * trophy pop-in. Fires once per champion id (so re-renders don't spam).
 */
import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

interface ChampionCelebrationProps {
  champion: {
    playerId: number;
    name: string;
    avatarUrl: string | null;
  } | null;
}

export function ChampionCelebration({ champion }: ChampionCelebrationProps) {
  const lastFiredId = useRef<number | null>(null);

  useEffect(() => {
    if (!champion) {
      lastFiredId.current = null;
      return;
    }
    if (lastFiredId.current === champion.playerId) return;
    lastFiredId.current = champion.playerId;

    if (typeof window === "undefined") return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) return;

    const colors = ["#d4af37", "#f5d77a", "#ffffff", "#22d3ee"];
    const burst = () =>
      confetti({
        particleCount: 80,
        spread: 70,
        startVelocity: 45,
        origin: { y: 0.4 },
        colors,
        ticks: 220,
      });
    burst();
    const t1 = setTimeout(() => burst(), 220);
    const t2 = setTimeout(() => burst(), 480);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [champion]);

  if (!champion) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none mx-auto mb-6 flex justify-center"
      initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.05 }}
    >
      <div className="relative">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{
            duration: 2.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-gold/20 text-gold shadow-[0_0_40px_rgba(212,175,55,0.45)]"
        >
          <Trophy className="h-10 w-10" />
        </motion.div>
      </div>
    </motion.div>
  );
}
