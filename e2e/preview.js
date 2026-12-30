import { preview } from "vite";
import { URL } from "node:url";

export default async function startPreview(config) {
  const url = new URL(config.projects[0].use.baseURL);
  const server = await preview({
    preview: { host: url.hostname, port: Number(url.port), strictPort: true },
  });
  return async () => {
    await server.close();
  };
}
