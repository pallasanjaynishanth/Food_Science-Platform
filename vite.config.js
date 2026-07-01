import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("react-dom") || id.includes("react-router") || id.includes("node_modules/react/")) {
            return "vendor-react";
          }
          if (id.includes("PlatformComponents")) {
            return "platform-components";
          }
        },
      },
    },
  },
});
