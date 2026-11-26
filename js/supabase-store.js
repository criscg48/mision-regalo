export function createSupabaseStore(projectUrl, publicKey) {
  const url = String(projectUrl || "").replace(/\/+$/, "");
  const key = String(publicKey || "");
  const isConfigured = url.startsWith("https://")
    && key.length > 20
    && !url.includes("YOUR-PROJECT")
    && !key.includes("YOUR_SUPABASE");

  async function request(path, options = {}) {
    if (!isConfigured) {
      throw new Error("Configura la URL y la clave pública de Supabase en supabase-config.js.");
    }

    const headers = new Headers(options.headers || {});
    headers.set("apikey", key);
    if (key.startsWith("eyJ")) headers.set("Authorization", `Bearer ${key}`);
    else headers.delete("Authorization");
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    return fetch(`${url}/rest/v1/${path}`, { ...options, headers });
  }

  async function errorMessage(response) {
    try {
      const body = await response.json();
      if (body.code === "PT409" || body.code === "40001") {
        return "La lista cambió desde otro dispositivo. Recarga la página y vuelve a intentarlo.";
      }
      return body.msg || body.message || body.error_description || body.error || `Supabase respondió ${response.status}.`;
    } catch {
      return `Supabase respondió ${response.status}.`;
    }
  }

  async function loadState() {
    const response = await request("shared_state?id=eq.venues&select=venues,revision,updated_at");
    if (!response.ok) throw new Error(await errorMessage(response));

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1) {
      throw new Error("No se encontró la fila compartida. Ejecuta supabase/schema.sql en el proyecto.");
    }

    const state = rows[0];
    if (!Number.isSafeInteger(Number(state.revision)) || !Array.isArray(state.venues)) {
      throw new Error("Supabase devolvió datos incompletos para la lista.");
    }
    return { ...state, revision: Number(state.revision) };
  }

  async function save(venues, expectedRevision) {
    const response = await request("rpc/save_shared_venues", {
      method: "POST",
      body: JSON.stringify({ expected_revision: expectedRevision, new_venues: venues })
    });
    if (!response.ok) throw new Error(await errorMessage(response));

    const result = await response.json();
    const state = Array.isArray(result) ? result[0] : result;
    if (!state || !Number.isSafeInteger(Number(state.revision))) {
      throw new Error("Supabase no confirmó la revisión guardada.");
    }
    return { ...state, revision: Number(state.revision) };
  }

  return Object.freeze({ isConfigured, loadState, save });
}
