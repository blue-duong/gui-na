import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

/* Khi deploy lên GitHub Pages ở đường dẫn con (ví dụ "/ten-repo/"), Vite cần
   biết base đó để tạo đúng URL cho asset. Workflow deploy truyền vào qua biến
   môi trường VITE_BASE; còn chạy local thì mặc định là "/". */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    base: env.VITE_BASE || "/",
    plugins: [react()],
    server: {
      port: 5173,
    },
  };
});
