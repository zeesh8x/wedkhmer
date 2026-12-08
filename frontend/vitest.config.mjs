import { fileURLToPath } from "node:url";
export default { resolve: { alias: { "@shared": fileURLToPath(new URL("../shared", import.meta.url)), "@": fileURLToPath(new URL(".", import.meta.url)) } }, test: { include: ["tests/**/*.test.ts"] } };
