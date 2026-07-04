import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-dom") || id.includes("node_modules/react-router") || id.includes("node_modules/react/")) return "vendor-react";
          if (id.includes("node_modules/xlsx")) return "vendor-xlsx";
          if (id.includes("PlatformComponents")) return "platform-components";
          if (id.includes("src/admin/")) return "admin";
        },
      },
    },
  },
});
