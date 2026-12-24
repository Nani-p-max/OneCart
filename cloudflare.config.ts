import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "d3518e3f4453a54f0e1cb78945e60343",
  worker: defineWorker({
    name: "onecart",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-24",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
  }),
});
