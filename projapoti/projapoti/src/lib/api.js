const envApiUrl = import.meta.env.VITE_API_URL;
export const API_URL =
  envApiUrl !== undefined
    ? envApiUrl.replace(/\/$/, "")
    : import.meta.env.DEV
      ? "http://127.0.0.1:8000"
      : "";

