import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/oasa": {
        target: "http://telematics.oasa.gr",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/oasa/, ""),
      },
    },
  },
});
