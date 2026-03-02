"use client";

import Lottie from "lottie-react";
import successAnimation from "@/public/lottie/success.json";

export function LottieSuccess({ className }: { className?: string }) {
  return <Lottie animationData={successAnimation} loop={false} className={className} />;
}
