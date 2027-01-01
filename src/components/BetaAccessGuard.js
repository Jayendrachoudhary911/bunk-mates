import React from "react";

// Beta restriction removed: render wrapped pages directly without gating.
export default function BetaAccessGuard({ children }) {
  return <>{children}</>;
}
