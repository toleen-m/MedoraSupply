import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Même raccourci que tsconfig.json ("@/*" -> racine du projet), pour que les tests
// puissent importer "@/lib/..." et "@/app/generated/...".
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
});
