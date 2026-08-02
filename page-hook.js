(() => {
  let pendingAvatarKey = null;

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.source !== "netflix-avatar-catalog") return;
    if (event.data.type === "set-avatar") pendingAvatarKey = event.data.key || null;
    if (event.data.type === "apply-avatar" && event.data.key) applyAvatar(event.data.key);
    if (event.data.type === "load-avatar-images") loadAvatarImages();
  });

  async function loadAvatarImages() {
    try {
      const html = await fetch(window.location.href, { credentials: "include" }).then((response) => response.text());
      const authURL = html.match(/"authURL"\s*:\s*"([^"]+)"/)?.[1];
      const buildId = html.match(/"BUILD_IDENTIFIER"\s*:\s*"([^"]+)"/)?.[1] || "vb47f9d50";
      if (!authURL) return;
      const path = '["avatars","nrdp","byCategory",{"from":0,"to":100},"avatarItem",{"from":0,"to":100},["url","avatarName","avatarKey"]]';
      const response = await fetch(`/nq/website/memberapi/${buildId}/pathEvaluator?path=${encodeURIComponent(path)}&authURL=${encodeURIComponent(authURL)}`, { credentials: "include", headers: { Accept: "application/json" } });
      const data = await response.json();
      const root = data.value || data.jsonGraph;
      const items = root?.avatars?.nrdp?.byCategory;
      const images = {};
      for (const category of Object.values(items || {})) {
        for (const item of Object.values(category?.avatarItem || {})) {
          const key = item?.avatarKey?.value || item?.avatarKey;
          const url = item?.url?.value || item?.url;
          const id = typeof key === "string" ? key.split("|")[1] : null;
          if (id && typeof url === "string" && url.startsWith("https://")) images[id] = url;
        }
      }
      window.postMessage({ source: "netflix-avatar-catalog", type: "avatar-images", images }, "*");
    } catch { /* The community cache remains available when Netflix changes this endpoint. */ }
  }

  async function applyAvatar(avatarKey) {
    try {
      const profileId = window.location.pathname.match(/\/settings\/profile\/edit\/([^/]+)/)?.[1];
      if (!profileId) throw new Error("Otwórz stronę edycji profilu Netflixa.");
      const nameInput = document.querySelector('input[name="profile-name"], input[aria-label*="Nazwa profilu"], input');
      const requestId = crypto.randomUUID();
      const body = {
        operationName: "updateProfileInfo",
        variables: { id: profileId, name: nameInput?.value || "User", gender: "UNSPECIFIED", avatarKey },
        extensions: { persistedQuery: { id: "b5e136b3-ff3d-4952-ac70-0f11acc5ac8f", version: 102 } }
      };
      const response = await fetch("https://web.prod.cloud.netflix.com/graphql", {
        method: "POST", credentials: "include",
        headers: {
          "accept": "*/*", "content-type": "application/json",
          "x-netflix.context.app-version": "v614875f3",
          "x-netflix.context.is-inapp-browser": "false",
          "x-netflix.context.locales": navigator.language?.toLowerCase() || "en-us",
          "x-netflix.context.operation-name": "updateProfileInfo",
          "x-netflix.context.ui-flavor": "akira",
          "x-netflix.request.attempt": "1",
          "x-netflix.request.client.context": '{"appstate":"foreground"}',
          "x-netflix.request.id": requestId.replace(/-/g, ""),
          "x-netflix.request.originating.url": window.location.href,
          "x-netflix.request.toplevel.uuid": requestId
        },
        body: JSON.stringify(body)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.errors?.length) throw new Error(result.errors?.map((error) => error.message).join(", ") || "Netflix odrzucił zmianę avatara.");
      window.postMessage({ source: "netflix-avatar-catalog", type: "avatar-applied", key: avatarKey }, "*");
    } catch (error) {
      window.postMessage({ source: "netflix-avatar-catalog", type: "avatar-error", message: error.message || "Nie udało się zapisać avatara." }, "*");
    }
  }

  const swapAvatar = (input) => {
    if (!pendingAvatarKey || typeof input !== "string" || !input.includes("updateProfileInfo")) return input;
    try {
      const body = JSON.parse(input);
      const variables = body.variables || {};
      if (!body.operationName?.includes("updateProfileInfo") && !JSON.stringify(body).includes("updateProfileInfo")) return input;
      const replace = (value) => {
        if (!value || typeof value !== "object") return false;
        for (const key of Object.keys(value)) {
          if (key === "avatarKey" || key === "userAvatarName") {
            value[key] = pendingAvatarKey;
            return true;
          }
          if (replace(value[key])) return true;
        }
        return false;
      };
      if (!replace(variables)) return input;
      pendingAvatarKey = null;
      window.postMessage({ source: "netflix-avatar-catalog", type: "avatar-applied" }, "*");
      return JSON.stringify(body);
    } catch {
      return input;
    }
  };

  const originalFetch = window.fetch;
  window.fetch = function (resource, options) {
    const url = typeof resource === "string" ? resource : resource?.url;
    if (pendingAvatarKey && url?.includes("graphql") && options?.body) {
      options = { ...options, body: swapAvatar(options.body) };
    }
    return originalFetch.call(this, resource, options);
  };
})();
