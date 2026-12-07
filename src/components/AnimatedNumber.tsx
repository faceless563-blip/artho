import React, { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { formatPoisha } from "../utils/money";

interface AnimatedNumberProps {
  valuePoisha: number;
  showPlus?: boolean;
  className?: string;
  testId?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  valuePoisha,
  showPlus,
  className,
  testId,
}) => {
  const motionVal = useMotionValue(valuePoisha);
  const springVal = useSpring(motionVal, { stiffness: 380, damping: 32 });
  const displayVal = useTransform(springVal, (latest) =>
    formatPoisha(Math.round(latest), { showPlus }),
  );

  useEffect(() => {
    motionVal.set(valuePoisha);
  }, [valuePoisha, motionVal]);

  return (
    <motion.span data-testid={testId} className={className}>
      {displayVal}
    </motion.span>
  );
};
