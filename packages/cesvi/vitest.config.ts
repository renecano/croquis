import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Las pruebas que reconstruyen casos completos tardan unos segundos solas; con todos los paquetes
    // en paralelo en una laptop de 8 GB pasaban el límite de 5 s. El límite no cambia lo que se prueba.
    testTimeout: 60_000,
  },
});
