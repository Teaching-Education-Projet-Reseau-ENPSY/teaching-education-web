import { kernelFetch, type KernelClientOptions } from "../kernelClient";

const BASE_PATH = "/api/notifications";

function resolve(path = "") {
  if (!path || path === "/") return BASE_PATH;
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

export const notificationClient = {
  get<T>(path = "", options: KernelClientOptions = {}) {
    return kernelFetch<T>(resolve(path), options);
  },
  post<T>(path = "", body: unknown, options: KernelClientOptions = {}) {
    return kernelFetch<T>(resolve(path), { ...options, method: "POST", body: JSON.stringify(body) });
  }
};
