import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" + HashRouter means the app works on GitHub Pages under any repo name.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
