/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly FIREBASE_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare var process: {
  env: {
    FIREBASE_API_KEY?: string;
  };
};
