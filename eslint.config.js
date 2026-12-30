import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
  { ignores: ["dist/**", "test-results/**", "playwright-report/**"] },
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["e2e/*.js"],
    languageOptions: {
      globals: {
        Buffer: "readonly",
        structuredClone: "readonly",
        console: "readonly",
        document: "readonly",
        innerWidth: "readonly",
        IDBObjectStore: "readonly",
        indexedDB: "readonly",
        DOMException: "readonly",
      },
    },
  },
);
