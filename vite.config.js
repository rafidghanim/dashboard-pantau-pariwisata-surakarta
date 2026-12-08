import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "chart.js", "react-chartjs-2", "lucide-react"],
          leaflet: ["leaflet"],
        },
      },
    },
  },
});
