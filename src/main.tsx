import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexReactClient } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { convexApi } from "./lib/convexApi";
import { App } from "./App";
import "lenis/dist/lenis.css";
import "./styles/tokens.css";
import "./styles/app.css";

const convexUrl =
  import.meta.env.VITE_CONVEX_URL || "https://placeholder.convex.cloud";

const convex = new ConvexReactClient(convexUrl);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexAuthProvider
      client={convex}
      api={{
        refreshSession: convexApi.auth.refreshSession,
        signOut: convexApi.auth.signOut,
        isAuthenticated: convexApi.auth.isAuthenticated,
      }}
    >
      <App />
    </ConvexAuthProvider>
  </StrictMode>,
);
