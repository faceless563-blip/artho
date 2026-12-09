import React, { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { DisplayCurrencyCode } from "../types/ledger";
import { formatMultiCurrencyMinor, formatPoishaCompact } from "../utils/money";

interface AnimatedNumberProps {
  valuePoisha: number;
  currency?: DisplayCurrencyCode;
  compact?: boolean;
  showPlus?: boolean;
  className?: string;
  style?: React.CSSProperties;
  "data-testid"?: string;
  testId?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  valuePoisha,
  currency = "BDT",
  compact = false,
  showPlus,
  className,
  style,
  "data-testid": dataTestId,
  testId,
}) => {
  const motionVal = useMotionValue(valuePoisha);
  const springVal = useSpring(motionVal, { stiffness: 320, damping: 30 });
  const displayVal = useTransform(springVal, (latest) => {
    const rounded = Math.round(latest);
    if (compact && currency === "BDT") {
      return formatPoishaCompact(rounded);
    }
    return formatMultiCurrencyMinor(rounded, currency, { showPlus });
  });

  useEffect(() => {
    motionVal.set(valuePoisha);
  }, [valuePoisha, motionVal]);

  return (
    <motion.span
      data-testid={dataTestId ?? testId}
      className={className}
      style={style}
    >
      {displayVal}
    </motion.span>
  );
};
