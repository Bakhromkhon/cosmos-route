/* Pure route resolution/progress helpers, shared by the app and regression tests. */
(function (root) {
  "use strict";
  const LEGACY_STEPS = ["facade", "entrance", "security", "lockers", "changing",
    "swedish-corridor", "laundry", "swedish-lift", "guest-door", "restaurant"];
  function resolve(catalog, id) {
    const route = catalog.routes.find(item => item.id === id);
    if (!route) throw new Error("Unknown route: " + id);
    return {
      ...route,
      object: { ...catalog.object, ...route },
      steps: route.steps.map((entry, index) => {
        const key = typeof entry === "string" ? entry : entry.ref;
        const step = catalog.stepLibrary[key];
        if (!step) throw new Error("Unknown step: " + key);
        return { ...step, ...(entry.overrides || {}), badge: String(index + 1) };
      })
    };
  }
  function progressKey(id) { return "cosmos-route-v2:" + id; }
  function restoreIndex(steps, record) {
    const index = steps.findIndex(step => step.id === record?.stepId);
    return index < 0 ? 0 : index;
  }
  function migrate(read, write) {
    const key = progressKey("swedish-line");
    if (read(key) !== null) return;
    const index = read("green-route-current-step");
    if (!Number.isInteger(index) || index < 0 || index >= LEGACY_STEPS.length) return;
    write(key, { stepId: LEGACY_STEPS[index], complete: read("green-route-complete") === true });
  }
  root.CosmosRoutes = { resolve, progressKey, restoreIndex, migrate };
})(typeof window !== "undefined" ? window : globalThis);
