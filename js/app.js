import { DEFAULTS } from "./defaults.js";
import { createSupabaseStore } from "./supabase-store.js";
import { SUPABASE_CONFIG } from "../supabase-config.js";

const STORAGE_KEY = "entre-sitios-venues-v1";
const SUPABASE_URL = String(SUPABASE_CONFIG.url || "").replace(/\/+$/, "");
const SUPABASE_PUBLIC_KEY = String(SUPABASE_CONFIG.anonKey || "");
const supabaseStore = createSupabaseStore(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
const ROUTE_ORIGIN = Object.freeze({
  id: "castilleja-town-hall",
  name: "Ayuntamiento de Castilleja de la Cuesta",
  latitude: 37.3870098,
  longitude: -6.0522313
});
const fields = {
  status: ["Pendiente de visitar", "Visitado", "Favorito", "Descartado"],
  planB: ["Incluido", "Carpa aparte", "Interior", "Revisar / Pendiente de confirmar"],
  outdoor: ["Sí", "No", "Revisar / Pendiente de confirmar"],
  barExtraType: ["person", "fixed", "pending"],
  exclusiveStatus: ["pending", "yes", "no"],
  menuRole: ["base", "addon"]
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const money = value => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const decimalMoney = value => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
const FALLBACK_IMAGE_URL = "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85";
const safeUrl = (value, image = false) => {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch (_) { /* Invalid or empty URL uses the fallback. */ }
  return image ? FALLBACK_IMAGE_URL : "";
};
const defaultsById = Object.fromEntries(DEFAULTS.map(item => [item.id, item]));
const normalizePlace = (item, index) => {
  const base = defaultsById[item.id] || {};
  const exclusiveStatus = fields.exclusiveStatus.includes(item.exclusiveStatus) ? item.exclusiveStatus : null;
  const photoValues = Array.isArray(item.photos) ? item.photos : [item.image || base.image || ""];
  const photos = [...new Set(photoValues
    .map(photo => safeUrl(String(photo || "")))
    .filter(photo => photo && photo !== FALLBACK_IMAGE_URL))].slice(0, 12);
  const primaryImage = photos[0] || safeUrl(String(item.image || base.image || ""), true);
  const number = (key, fallback = 0) => {
    const value = Number(item[key] ?? base[key] ?? fallback);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  const legacyBarRate = number("extraRate");
  const barRates = Array.isArray(item.barRates)
    ? Array.from({ length: 3 }, (_, rateIndex) => {
      const rawRate = item.barRates[rateIndex];
      if (rawRate === null || rawRate === undefined || rawRate === "") return null;
      const rate = Number(rawRate);
      return Number.isFinite(rate) && rate >= 0 ? rate : null;
    })
    : legacyBarRate > 0 ? Array(3).fill(legacyBarRate) : [null, null, null];
  return {
    id: String(item.id || `lugar-${Date.now()}-${index}`),
    name: String(item.name || "Lugar sin nombre").slice(0, 120),
    image: primaryImage,
    photos,
    website: safeUrl(String(item.website || base.website || "")),
    location: String(item.location ?? base.location ?? "").slice(0, 180),
    status: fields.status.includes(item.status) ? item.status : (base.status || fields.status[0]),
    distanceOrigin: item.distanceOrigin === ROUTE_ORIGIN.id ? ROUTE_ORIGIN.id : "",
    distanceKm: item.distanceOrigin === ROUTE_ORIGIN.id ? number("distanceKm") : 0,
    distanceMin: item.distanceOrigin === ROUTE_ORIGIN.id ? number("distanceMin") : 0,
    exclusive: exclusiveStatus ? exclusiveStatus === "yes" : Boolean(item.exclusive ?? base.exclusive),
    exclusiveKnown: exclusiveStatus ? exclusiveStatus !== "pending" : typeof item.exclusiveKnown === "boolean" ? item.exclusiveKnown : (typeof item.exclusive === "boolean" || typeof base.exclusive === "boolean"),
    rent: number("rent"), adultMenu: number("adultMenu"), childMenu: number("childMenu"), minimumSpend: number("minimumSpend"),
    includedHours: number("includedHours"), barRates, extraRate: barRates[0] ?? 0,
    extraType: ["person", "fixed", "pending"].includes(item.extraType) ? item.extraType : (base.extraType || "pending"),
    minimum: number("minimum"), minimumBar: number("minimumBar"),
    outdoor: fields.outdoor.includes(item.outdoor) ? item.outdoor : (base.outdoor || "Revisar / Pendiente de confirmar"),
    availability: String(item.availability ?? base.availability ?? "").slice(0, 180),
    menuSummary: String(item.menuSummary ?? base.menuSummary ?? ""),
    planB: fields.planB.includes(item.planB) ? item.planB : (base.planB || "Revisar / Pendiente de confirmar"),
    partyLimit: String(item.partyLimit ?? base.partyLimit ?? ""),
    providerDj: Boolean(item.providerDj ?? base.providerDj), feeDj: number("feeDj"),
    providerPhoto: Boolean(item.providerPhoto ?? base.providerPhoto), feePhoto: number("feePhoto"),
    providerCatering: Boolean(item.providerCatering ?? base.providerCatering), feeCatering: number("feeCatering"),
    extras: Array.isArray(item.extras) ? item.extras.map((extra, extraIndex) => ({
      id: String(extra?.id || `extra-${index}-${extraIndex}`),
      concept: String(extra?.concept || "").slice(0, 120),
      amount: Number.isFinite(Number(extra?.amount)) && Number(extra.amount) >= 0 ? Number(extra.amount) : 0,
      type: extra?.type === "adult" ? "adult" : "fixed"
    })) : [],
    menuOptions: (Array.isArray(item.menuOptions) ? item.menuOptions : (base.menuOptions || [])).map((menu, menuIndex) => {
      const low = Number.isFinite(Number(menu?.priceMin)) && Number(menu.priceMin) >= 0 ? Number(menu.priceMin) : 0;
      const high = Number.isFinite(Number(menu?.priceMax)) && Number(menu.priceMax) >= 0 ? Math.max(low, Number(menu.priceMax)) : low;
      return {
        id: String(menu?.id || `menu-${index}-${menuIndex}`),
        name: String(menu?.name || "Opción de menú").slice(0, 100),
        group: String(menu?.group || "Banquete").slice(0, 60),
        role: menu?.role === "addon" ? "addon" : "base",
        unit: menu?.unit === "fixed" ? "fixed" : menu?.unit === "guestHour" ? "guestHour" : "adult",
        priceMin: low, priceMax: high, selected: Boolean(menu?.selected),
        description: String(menu?.description || "").slice(0, 1000),
        sourceUrl: safeUrl(String(menu?.sourceUrl || ""))
      };
    }),
    referenceBudget: number("referenceBudget"), referenceGuests: number("referenceGuests"),
    notes: String(item.notes ?? base.notes ?? ""), rating: Math.min(5, Math.max(1, number("rating", base.rating || 3)))
  };
};
let venues = DEFAULTS.map(normalizePlace);
let activeView = "cards";
let toastTimer;
let currentDialogPlace = null;
const cardsView = document.getElementById("cards-view");
const tableView = document.getElementById("table-view");
const dialog = document.getElementById("place-dialog");
const dialogContent = document.getElementById("dialog-content");
const toast = document.getElementById("toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3400);
}
const storageStatus = document.getElementById("storage-status");
let sharedRevision = 0;
let saveQueue = Promise.resolve();

function showStorageWarning(message) {
  storageStatus.textContent = message;
  storageStatus.classList.remove("hidden");
}
function clearStorageWarning() {
  storageStatus.textContent = "";
  storageStatus.classList.add("hidden");
}
function updateLocalBackup(snapshot = venues) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    console.error("No se pudo actualizar la copia local; los datos sí están guardados en Supabase:", error);
    showToast("Guardado en Supabase, pero no se pudo actualizar la copia local del navegador.");
  }
}
function save({ quiet = false } = {}) {
  const snapshot = JSON.parse(JSON.stringify(venues));
  const persist = async () => {
    try {
      const state = await supabaseStore.save(snapshot, sharedRevision);
      sharedRevision = state.revision;
      updateLocalBackup(snapshot);
      return true;
    } catch (error) {
      console.error("No se pudieron guardar los lugares en Supabase:", error);
      if (!quiet) showToast(`No se guardaron los cambios: ${error.message}`);
      return false;
    }
  };
  const pending = saveQueue.then(persist, persist);
  saveQueue = pending.then(() => undefined, () => undefined);
  return pending;
}
async function saveWithRollback(previousVenues) {
  const attempted = JSON.stringify(venues);
  const saved = await save();
  if (!saved && JSON.stringify(venues) === attempted) venues = previousVenues;
  return saved;
}
async function load() {
  let state = await supabaseStore.loadState();
  sharedRevision = state.revision;
  if (state.revision === 0 && state.venues.length === 0) {
    const localRaw = localStorage.getItem(STORAGE_KEY);
    const localVenues = localRaw ? JSON.parse(localRaw) : DEFAULTS;
    if (!Array.isArray(localVenues)) throw new Error("La copia local no contiene una lista de lugares válida.");
    venues = localVenues.map(normalizePlace);
    if (!await save({ quiet: true })) {
      state = await supabaseStore.loadState();
      if (state.revision === 0 && state.venues.length === 0) throw new Error("No se pudo inicializar la lista compartida.");
      sharedRevision = state.revision;
      venues = state.venues.map(normalizePlace);
    }
  } else {
    venues = state.venues.map(normalizePlace);
  }
  updateLocalBackup();
  render();
}
async function startApp() {
  if (!supabaseStore.isConfigured) {
    venues = DEFAULTS.map(normalizePlace);
    render();
    showStorageWarning("Falta configurar Supabase en supabase-config.js. Se muestran ejemplos, pero los cambios todavía no se comparten.");
    return;
  }
  try {
    await load();
    clearStorageWarning();
  } catch (error) {
    console.error("No se pudo cargar la lista compartida:", error);
    venues = DEFAULTS.map(normalizePlace);
    render();
    showStorageWarning(`No se pudo cargar la lista desde Supabase: ${error.message}. Se muestran ejemplos; los cambios no se sincronizarán.`);
  }
}
function scenario() {
  const adults = Number(document.getElementById("adults-number").value);
  return {
    adults: Number.isFinite(adults) ? adults : 35,
    children: Number(document.getElementById("children-number").value) || 0,
    barHours: Number(document.getElementById("bar-hours").value) || 0
  };
}
function estimate(place) {
  const { adults, children, barHours } = scenario();
  const guests = adults + children;
  const selectedMenus = place.menuOptions.filter(menu => menu.selected);
  const pricedMenus = selectedMenus.filter(menu => menu.priceMin > 0 || menu.priceMax > 0);
  const foodMenus = pricedMenus.filter(menu => menu.unit !== "guestHour");
  const baseMenus = foodMenus.filter(menu => menu.role === "base");
  const baseLow = baseMenus.length ? baseMenus.reduce((sum, menu) => sum + menu.priceMin, 0) : place.adultMenu;
  const baseHigh = baseMenus.length ? baseMenus.reduce((sum, menu) => sum + menu.priceMax, 0) : place.adultMenu;
  const addonGroups = new Map();
  foodMenus.filter(menu => menu.role === "addon").forEach(menu => {
    const group = `${menu.group || "Otros"}|${menu.unit}`;
    const prices = addonGroups.get(group) || [];
    prices.push(menu);
    addonGroups.set(group, prices);
  });
  let addonLow = 0;
  let addonHigh = 0;
  let addonAdultLow = 0;
  let addonAdultHigh = 0;
  addonGroups.forEach(options => {
    const low = Math.min(...options.map(menu => menu.priceMin));
    const high = Math.max(...options.map(menu => menu.priceMax));
    if (options[0].unit === "fixed") {
      addonLow += low;
      addonHigh += high;
    } else {
      addonAdultLow += low;
      addonAdultHigh += high;
    }
  });
  const adultRateLow = baseLow + addonAdultLow;
  const adultRateHigh = baseHigh + addonAdultHigh;
  const foodNet = adults * adultRateLow + children * place.childMenu + addonLow;
  const foodNetMax = adults * adultRateHigh + children * place.childMenu + addonHigh;
  const extraCount = Math.max(0, barHours - place.includedHours);
  const applicableBarRates = place.barRates.slice(0, Math.min(extraCount, 3));
  const venueBarRateTotal = applicableBarRates.reduce((sum, rate) => sum + (rate ?? 0), 0);
  const unpricedBarHours = Math.max(0, extraCount - applicableBarRates.length)
    + applicableBarRates.filter(rate => rate === null).length;
  const venueBarNet = place.extraType === "pending"
    ? 0
    : place.extraType === "fixed"
      ? venueBarRateTotal
      : venueBarRateTotal * guests;
  const barGroups = new Map();
  pricedMenus.filter(menu => menu.role === "addon" && menu.unit === "guestHour").forEach(menu => {
    const group = menu.group || "Barra libre";
    const options = barGroups.get(group) || [];
    options.push(menu);
    barGroups.set(group, options);
  });
  let menuBarRateLow = 0;
  let menuBarRateHigh = 0;
  barGroups.forEach(options => {
    menuBarRateLow += Math.min(...options.map(menu => menu.priceMin));
    menuBarRateHigh += Math.max(...options.map(menu => menu.priceMax));
  });
  const barNet = venueBarNet + extraCount * guests * menuBarRateLow;
  const barNetMax = venueBarNet + extraCount * guests * menuBarRateHigh;
  const foodAndBarNet = foodNet + barNet;
  const foodAndBarNetMax = foodNetMax + barNetMax;
  const minimumSpendAdjustmentNet = Math.max(0, place.minimumSpend - foodAndBarNet);
  const minimumSpendAdjustmentNetMax = Math.max(0, place.minimumSpend - foodAndBarNetMax);
  const minimumSpendAdjustment = minimumSpendAdjustmentNet;
  const minimumSpendAdjustmentMax = minimumSpendAdjustmentNetMax;
  const venueNet = place.rent;
  const foodAndBar = Math.max(foodAndBarNet, place.minimumSpend);
  const foodAndBarMax = Math.max(foodAndBarNetMax, place.minimumSpend);
  const venueCost = venueNet;
  const fees = place.feeDj + place.feePhoto + place.feeCatering;
  const extraBreakdown = place.extras.map(extra => ({
    ...extra,
    subtotal: extra.amount * (extra.type === "adult" ? adults : 1)
  }));
  const extrasSubtotal = extraBreakdown.reduce((sum, extra) => sum + extra.subtotal, 0);
  const total = foodAndBar + venueCost + fees + extrasSubtotal;
  const totalMax = foodAndBarMax + venueCost + fees + extrasSubtotal;
  const pendingMenuPrices = selectedMenus.some(menu => menu.priceMin === 0 && menu.priceMax === 0);
  const needsMenuPrice = place.adultMenu === 0 && !baseMenus.length;
  const barRatePending = extraCount > 0
    && (place.extraType === "pending" || unpricedBarHours > 0);
  return {
    adults, children, guests, barHours, foodNet, foodNetMax, adultRateLow, adultRateHigh, barNet, venueNet, fees,
    minimumSpendAdjustment, minimumSpendAdjustmentMax,
    menuBarRateLow, menuBarRateHigh, barNetMax,
    extraCount, unpricedBarHours, barRatePending, extraBreakdown, extrasSubtotal, total, totalMax,
    perGuest: guests ? total / guests : 0, perGuestMax: guests ? totalMax / guests : 0,
    hasMenuRange: total !== totalMax, pendingMenuPrices, needsMenuPrice
  };
}
function moneyRange(low, high) {
  return low === high ? money(low) : `${money(low)}–${money(high)}`;
}
function decimalMoneyRange(low, high) {
  return low === high ? decimalMoney(low) : `${decimalMoney(low)}–${decimalMoney(high)}`;
}
function barRateSummary(place) {
  const unit = place.extraType === "pending"
    ? "tipo de cobro pendiente"
    : place.extraType === "person" ? "por persona / hora" : "importe fijo por hora";
  const rates = place.barRates.map((rate, index) =>
    `Hora ${index + 1}: ${rate === null ? "pendiente" : decimalMoney(rate)}`
  ).join(" · ");
  return `${rates} (${unit})`;
}
function barRateWarning(place, estimateData) {
  const pending = [];
  if (estimateData.unpricedBarHours) {
    pending.push(`${estimateData.unpricedBarHours} ${estimateData.unpricedBarHours === 1 ? "hora extra sin tarifa" : "horas extra sin tarifa"}`);
  }
  if (place.extraType === "pending") pending.push("tipo de cobro pendiente");
  return `⚠ ${pending.join(" y ")}; el coste real de la barra puede ser superior`;
}
function statusClass(status) { return `status-${status.toLowerCase().replaceAll(" ", "-")}`; }
function statusPill(status) { return `<span class="status ${statusClass(status)}">${esc(status)}</span>`; }
function photoCarouselContent(place) {
  const photos = place.photos.length ? place.photos : [place.image];
  return `<img data-photo-image src="${esc(safeUrl(photos[0], true))}" alt="Fotografía 1 de ${photos.length} de ${esc(place.name)}">
    ${photos.length > 1 ? `<button class="photo-nav prev" type="button" data-action="photo-prev" data-id="${esc(place.id)}" aria-label="Foto anterior">‹</button><button class="photo-nav next" type="button" data-action="photo-next" data-id="${esc(place.id)}" aria-label="Foto siguiente">›</button><span class="photo-count" data-photo-count aria-live="polite">1 / ${photos.length}</span>` : ""}`;
}
function availability(place, estimateData) {
  const { guests } = estimateData;
  if (place.minimum && guests < place.minimum) return `<div class="warning">⚠ Faltan ${place.minimum - guests} invitados para alcanzar el mínimo de ${place.minimum}.</div>`;
  if (place.minimumBar && estimateData.extraCount > 0 && guests < place.minimumBar) return `<div class="warning">⚠ La barra libre exige ${place.minimumBar} personas; faltan ${place.minimumBar - guests} para el escenario actual.</div>`;
  if (!place.minimum) return `<div class="warning">⚠ Mínimo de banquete por confirmar.</div>`;
  return `<div class="warning ok">✓ Los invitados cumplen los mínimos indicados.</div>`;
}
function venueCard(place) {
  const result = estimate(place);
  const mapUrl = place.website;
  return `<article class="venue-card" data-card-id="${esc(place.id)}">
    <div class="venue-photo photo-carousel" data-photo-gallery="card" data-photo-index="0">${photoCarouselContent(place)}<span class="photo-label">${esc(place.name)}</span></div>
    <div class="card-main">
      <div class="card-meta">${statusPill(place.status)}<span class="rating" aria-label="Valoración: ${place.rating} de 5">${"★".repeat(place.rating)}<span class="rating-empty">${"★".repeat(5 - place.rating)}</span></span></div>
      <h2 class="venue-title">${esc(place.name)}</h2>
      <p class="venue-location">${esc(place.location || "Ubicación por añadir")}</p>
      <div class="card-facts">
        <span title="Ruta en coche desde ${ROUTE_ORIGIN.name}">↗ ${place.distanceOrigin === ROUTE_ORIGIN.id ? `${place.distanceKm} km · ${place.distanceMin} min desde el Ayuntamiento` : "Ruta por calcular desde el Ayuntamiento"}</span>
        <span>${place.exclusiveKnown ? (place.exclusive ? "✦ Exclusivo" : "◌ No exclusivo") : "◌ Exclusividad por confirmar"}</span>
      </div>
      <div class="price-box">
        <div class="price-top"><span>Coste estimado</span><strong>${moneyRange(result.total, result.totalMax)}</strong></div>
        <div class="price-bottom"><span>Coste real por invitado</span><strong>${decimalMoneyRange(result.perGuest, result.perGuestMax)} / persona</strong></div>
        ${result.extrasSubtotal ? `<div class="price-extra">Incluye ${decimalMoney(result.extrasSubtotal)} en gastos extra</div>` : ""}
        ${result.pendingMenuPrices ? `<div class="price-extra">Hay menús seleccionados sin precio confirmado</div>` : ""}
        ${result.needsMenuPrice && !result.pendingMenuPrices ? `<div class="price-extra">Precio del menú pendiente; el total no incluye el banquete</div>` : ""}
        ${result.barRatePending ? `<div class="price-extra">${barRateWarning(place, result)}</div>` : ""}
      </div>
      ${availability(place, result)}
      <div class="card-actions">
        <button type="button" class="text-button" data-action="details" data-id="${esc(place.id)}">Ver ficha completa →</button>
        <div class="small-actions">
          ${mapUrl ? `<a class="small-icon" href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir web del lugar">↗</a>` : ""}
          <button type="button" class="small-icon" data-action="edit" data-id="${esc(place.id)}" aria-label="Editar ${esc(place.name)}">✎</button>
        </div>
      </div>
    </div>
  </article>`;
}
function renderTable() {
  if (!venues.length) { tableView.innerHTML = emptyState(); return; }
  const rows = [
    ["Presupuesto estimado", place => `<span class="compare-total">${moneyRange(estimate(place).total, estimate(place).totalMax)}</span>`],
    ["Coste por invitado", place => decimalMoneyRange(estimate(place).perGuest, estimate(place).perGuestMax)],
    ["Gastos extra", place => decimalMoney(estimate(place).extrasSubtotal)],
    ["Estado", place => statusPill(place.status)],
    ["Ruta en coche desde el Ayuntamiento", place => place.distanceOrigin === ROUTE_ORIGIN.id ? `${place.distanceKm} km · ${place.distanceMin} min` : "Por calcular"],
    ["Mínimo de banquete / barra", place => `${place.minimum ? `${place.minimum} invitados` : "Sin mínimo"} / ${place.minimumBar ? `${place.minimumBar} invitados` : "No indicado"}`],
    ["Alquiler del espacio", place => money(place.rent)],
    ["Mínimo de comida y bebida", place => place.minimumSpend ? money(place.minimumSpend) : "No indicado"],
    ["Menú adulto / infantil", place => `${moneyRange(estimate(place).adultRateLow, estimate(place).adultRateHigh)} / ${money(place.childMenu)}`],
    ["Barra incluida", place => `${place.includedHours} h`],
    ["Tarifas por hora extra", place => {
      const result = estimate(place);
      return `${barRateSummary(place)}${result.barRatePending ? `<div class="price-extra">${barRateWarning(place, result)}</div>` : ""}`;
    }],
    ["Plan B", place => esc(place.planB)],
    ["Espacio exterior", place => esc(place.outdoor)],
    ["Exclusividad", place => place.exclusiveKnown ? (place.exclusive ? "Sí" : "No") : "Por confirmar"],
    ["Fecha / disponibilidad anotada", place => esc(place.availability || "Por confirmar")]
  ];
  tableView.innerHTML = `<table class="comparison"><thead><tr><th>Detalle</th>${venues.map(place => `<th><div class="compare-name">${esc(place.name)}</div><button class="text-button" type="button" data-action="details" data-id="${esc(place.id)}">Ver ficha →</button>`).join("")}</tr></thead><tbody>${rows.map(([label, render]) => `<tr><th>${esc(label)}</th>${venues.map(place => `<td>${render(place)}</td>`).join("")}</tr>`).join("")}<tr><th>Aforo en escenario</th>${venues.map(place => `<td>${availability(place, estimate(place))}</td>`).join("")}</tr></tbody></table>`;
}
function emptyState() {
  return `<div class="empty-state"><div class="eyebrow">Una lista a vuestra medida</div><h2>Aún no hay lugares guardados</h2><p>Añadid el primer espacio para empezar a comparar presupuestos.</p><button class="btn btn-primary" type="button" data-action="add">＋ Añadir lugar</button></div>`;
}
function render() {
  const resultCount = venues.length;
  document.getElementById("venue-count").textContent = resultCount;
  document.getElementById("view-count").textContent = `${resultCount} ${resultCount === 1 ? "lugar guardado" : "lugares guardados"}`;
  cardsView.innerHTML = resultCount ? venues.map(venueCard).join("") : emptyState();
  renderTable();
  const minimumHeader = tableView.querySelector("tbody tr:last-child th");
  if (minimumHeader) minimumHeader.textContent = "Mínimos de invitados";
  cardsView.classList.toggle("hidden", activeView !== "cards");
  tableView.classList.toggle("hidden", activeView !== "table");
  document.getElementById("cards-tab").classList.toggle("active", activeView === "cards");
  document.getElementById("table-tab").classList.toggle("active", activeView === "table");
  document.getElementById("cards-tab").setAttribute("aria-selected", String(activeView === "cards"));
  document.getElementById("table-tab").setAttribute("aria-selected", String(activeView === "table"));
  const { adults, children, barHours } = scenario();
  document.getElementById("adults-output").textContent = adults;
  document.getElementById("children-output").textContent = children;
  document.getElementById("guest-summary").textContent = `${adults + children} invitados`;
  document.getElementById("scenario-hours-label").textContent = `${barHours} ${barHours === 1 ? "hora de barra libre" : "horas de barra libre"}`;
  const form = dialogContent.querySelector("#place-form");
  if (dialog.open && form) {
    updateExtraSubtotal(form);
    updateMenuPreview(form);
  }
}
function field(name, label, value, type = "text", options = {}) {
  const required = options.required ? "required" : "";
  const full = options.full ? " full" : "";
  const min = options.min !== undefined ? `min="${options.min}"` : "";
  const max = options.max !== undefined ? `max="${options.max}"` : "";
  const step = options.step !== undefined ? `step="${options.step}"` : "";
  const readonly = options.readonly ? "readonly" : "";
  const hint = options.hint ? `<small>${esc(options.hint)}</small>` : "";
  if (type === "select") return `<div class="field${full}"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}" ${required}>${options.values.map(option => `<option value="${esc(option)}" ${value === option ? "selected" : ""}>${esc(options.labels?.[option] || option)}</option>`).join("")}</select>${hint}</div>`;
  if (type === "textarea") return `<div class="field${full}"><label for="f-${name}">${esc(label)}</label><textarea id="f-${name}" name="${name}" ${required}>${esc(value)}</textarea>${hint}</div>`;
  if (type === "checkbox") return `<div class="field${full}"><label class="inline-check"><input id="f-${name}" name="${name}" type="checkbox" ${value ? "checked" : ""}> ${esc(label)}</label>${hint}</div>`;
  return `<div class="field${full}"><label for="f-${name}">${esc(label)}</label><input class="text-input" id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${min} ${max} ${step} ${readonly} ${required}>${hint}</div>`;
}
function extraRow(extra = {}) {
  return `<div class="extra-row">
    <input class="text-input" name="extraConcept" type="text" maxlength="120" placeholder="Concepto (p. ej. alquiler carpa)" value="${esc(extra.concept || "")}" aria-label="Concepto del gasto extra">
    <input class="text-input" name="extraAmount" type="number" min="0" step="0.01" value="${Number(extra.amount) || 0}" placeholder="Importe (€)" aria-label="Cantidad o importe del gasto extra en euros">
    <select name="extraType" aria-label="Tipo de cálculo del gasto extra">
      <option value="fixed" ${extra.type !== "adult" ? "selected" : ""}>Importe fijo (€)</option>
      <option value="adult" ${extra.type === "adult" ? "selected" : ""}>Por adulto (€ x nº adultos)</option>
    </select>
    <button class="extra-remove" type="button" data-action="remove-extra" aria-label="Eliminar gasto extra">Eliminar</button>
  </div>`;
}
function photoRow(url = "") {
  return `<div class="photo-row">
    <input class="text-input" name="photoUrl" type="url" value="${esc(url)}" placeholder="https://…" aria-label="URL de una foto adicional">
    <button class="photo-remove" type="button" data-action="remove-photo" aria-label="Eliminar foto">Eliminar</button>
  </div>`;
}
function updateExtraSubtotal(form) {
  const adults = scenario().adults;
  const subtotal = [...form.querySelectorAll(".extra-row")].reduce((sum, row) => {
    const amount = Math.max(0, Number(row.querySelector('[name="extraAmount"]').value) || 0);
    return sum + amount * (row.querySelector('[name="extraType"]').value === "adult" ? adults : 1);
  }, 0);
  const output = form.querySelector("#form-extra-subtotal");
  if (output) output.textContent = decimalMoney(subtotal);
}
function addExtraRow(form, extra = {}) {
  const rows = form.querySelector("#extra-rows");
  rows.querySelector(".extras-empty")?.remove();
  rows.insertAdjacentHTML("beforeend", extraRow(extra));
  updateExtraSubtotal(form);
}
function menuOptionRow(menu = {}) {
  return `<div class="menu-option-row" data-menu-id="${esc(menu.id || "")}">
    <label class="menu-option-toggle"><input type="checkbox" name="menuSelected" ${menu.selected ? "checked" : ""}> Elegir</label>
    <div class="menu-option-fields">
      <input class="text-input" name="menuName" type="text" maxlength="100" placeholder="Nombre del menú" value="${esc(menu.name || "")}" aria-label="Nombre del menú">
      <input class="text-input" name="menuGroup" type="text" maxlength="60" placeholder="Grupo (p. ej. Banquete)" value="${esc(menu.group || "Banquete")}" aria-label="Grupo de menús">
      <select name="menuRole" aria-label="Tipo de opción">
        <option value="base" ${menu.role !== "addon" ? "selected" : ""}>Menú principal (sustituye el precio adulto)</option>
        <option value="addon" ${menu.role === "addon" ? "selected" : ""}>Suplemento (se suma al menú principal)</option>
      </select>
      <select name="menuUnit" aria-label="Unidad del precio">
        <option value="adult" ${menu.unit !== "fixed" && menu.unit !== "guestHour" ? "selected" : ""}>€ por adulto</option>
        <option value="fixed" ${menu.unit === "fixed" ? "selected" : ""}>€ fijo total</option>
        <option value="guestHour" ${menu.unit === "guestHour" ? "selected" : ""}>€ por persona y hora</option>
      </select>
      <input class="text-input" name="menuPriceMin" type="number" min="0" step="0.01" value="${Number(menu.priceMin) || 0}" placeholder="Importe mínimo (€)" aria-label="Importe mínimo">
      <input class="text-input" name="menuPriceMax" type="number" min="0" step="0.01" value="${Number(menu.priceMax) || 0}" placeholder="Importe máximo (€)" aria-label="Importe máximo">
      <input class="text-input menu-source" name="menuSourceUrl" type="url" value="${esc(menu.sourceUrl || "")}" placeholder="URL del PDF o fuente" aria-label="URL de la fuente del menú">
      <textarea name="menuDescription" maxlength="1000" placeholder="Descripción / notas del menú" aria-label="Descripción del menú">${esc(menu.description || "")}</textarea>
    </div>
    <button class="menu-remove" type="button" data-action="remove-menu" aria-label="Eliminar opción de menú">Eliminar</button>
  </div>`;
}
function readMenuOptions(form) {
  return [...form.querySelectorAll(".menu-option-row")].map((row, index) => {
    const priceMin = Math.max(0, Number(row.querySelector('[name="menuPriceMin"]').value) || 0);
    const priceMax = Math.max(priceMin, Number(row.querySelector('[name="menuPriceMax"]').value) || 0);
    return {
      id: row.dataset.menuId || `menu-${Date.now()}-${index}`,
      name: row.querySelector('[name="menuName"]').value.trim() || "Opción de menú",
      group: row.querySelector('[name="menuGroup"]').value.trim() || "Banquete",
      role: row.querySelector('[name="menuRole"]').value === "addon" ? "addon" : "base",
      unit: ["fixed", "guestHour"].includes(row.querySelector('[name="menuUnit"]').value) ? row.querySelector('[name="menuUnit"]').value : "adult",
      priceMin, priceMax,
      selected: row.querySelector('[name="menuSelected"]').checked,
      description: row.querySelector('[name="menuDescription"]').value.trim(),
      sourceUrl: safeUrl(row.querySelector('[name="menuSourceUrl"]').value.trim())
    };
  });
}
function updateMenuPreview(form) {
  const output = form.querySelector("#menu-price-preview");
  if (!output) return;
  const current = currentDialogPlace || normalizePlace({}, 0);
  const estimateData = estimate({
    ...current,
    adultMenu: Math.max(0, Number(form.elements["adultMenu"].value) || 0),
    childMenu: Math.max(0, Number(form.elements["childMenu"].value) || 0),
    menuOptions: readMenuOptions(form)
  });
  const barPreview = estimateData.menuBarRateHigh
    ? ` · barra libre seleccionada ${decimalMoneyRange(estimateData.menuBarRateLow, estimateData.menuBarRateHigh)} / persona y hora`
    : "";
  const barHoursPreview = ` · ${estimateData.extraCount} h cobrables de ${estimateData.barHours} h deseadas`;
  output.textContent = `${decimalMoneyRange(estimateData.adultRateLow, estimateData.adultRateHigh)} / adulto · ${decimalMoneyRange(estimateData.foodNet, estimateData.foodNetMax)} de menú para el escenario actual (IVA incluido)${barPreview}${barHoursPreview}.`;
}
function addMenuOptionRow(form, menu = {}) {
  const rows = form.querySelector("#menu-options");
  rows.querySelector(".menus-empty")?.remove();
  rows.insertAdjacentHTML("beforeend", menuOptionRow(menu));
  const inserted = rows.lastElementChild;
  if (menu.id) inserted.dataset.menuId = menu.id;
  configureMenuUnit(inserted);
  updateMenuPreview(form);
}
function configureMenuUnit(row) {
  const baseMenu = row.querySelector('[name="menuRole"]').value === "base";
  const unit = row.querySelector('[name="menuUnit"]');
  if (baseMenu) unit.value = "adult";
  unit.querySelector('[value="fixed"]').disabled = baseMenu;
  unit.querySelector('[value="guestHour"]').disabled = baseMenu;
}
function openForm(place = null) {
  currentDialogPlace = place;
  document.getElementById("dialog-title").textContent = place ? "Editar lugar" : "Añadir un lugar";
  const p = place || normalizePlace({}, 0);
  const provider = (name, label) => `<div class="provider-row"><label class="inline-check"><input type="checkbox" name="provider${name}" ${p[`provider${name}`] ? "checked" : ""}> Proveedor externo de ${label}</label><input class="text-input" name="fee${name}" type="number" min="0" step="1" value="${p[`fee${name}`]}" aria-label="Canon de ${label} (€)"></div>`;
  dialogContent.innerHTML = `<form id="place-form" data-distance-origin="${esc(p.distanceOrigin)}">
    ${place ? "" : `<section class="lookup-tool">
      <h3>Autocompletar por nombre</h3>
      <p class="tool-description">Busca el nombre y la ubicación en OpenStreetMap. Para completar datos de Bodas.net, abre la búsqueda de la ficha y pega su texto en el importador; la web bloquea la lectura automática desde esta página.</p>
      <div class="lookup-controls">
        <input id="lookup-name" class="text-input" type="search" placeholder="Nombre del restaurante, finca o masía" aria-label="Nombre del lugar para buscar">
        <button class="btn btn-primary" type="button" data-action="lookup">Buscar y rellenar datos</button>
      </div>
      <div id="lookup-results" class="lookup-results" aria-live="polite"></div>
      <div class="lookup-links">
        <a id="lookup-web-link" href="#" target="_blank" rel="noopener noreferrer" class="text-button hidden">Buscar ficha de Bodas.net en Google ↗</a>
        <a id="lookup-photo-link" href="#" target="_blank" rel="noopener noreferrer" class="text-button hidden">Ver imágenes indexadas de Bodas.net ↗</a>
      </div>
      <div class="pdf-tool lookup-import">
        <button class="btn" type="button" data-action="toggle-bodas-import">＋ Importar datos de Bodas.net</button>
        <div id="bodas-import-panel" class="hidden">
          <p class="tool-description tool-description--spaced">En Bodas.net, copia el texto público de la ficha y pégalo aquí. Se rellenarán solo los datos que podamos identificar; comprueba los campos resaltados.</p>
          <div class="field field--compact"><label for="bodas-profile-url">URL de la ficha (opcional)</label><input id="bodas-profile-url" class="text-input" type="url" placeholder="https://www.bodas.net/..."></div>
          <textarea id="bodas-profile-text" placeholder="Pega aquí el texto de la ficha de Bodas.net…"></textarea>
          <button class="btn btn-primary" type="button" data-action="parse-bodas-text">Rellenar desde el texto</button>
        </div>
      </div>
    </section>`}
    <section class="pdf-tool">
      <button class="btn" type="button" data-action="toggle-menu-text">＋ Cargar / pegar texto de menú PDF</button>
      <div id="menu-text-panel" class="hidden">
        <p class="tool-description tool-description--spaced">Pega el texto copiado del PDF. Si encuentra apartados “MENÚ …”, añadirá opciones editables con precios solo cuando aparezcan claramente en el texto.</p>
        <div class="field field--compact"><label for="menu-pdf-url">URL del PDF (opcional)</label><input id="menu-pdf-url" class="text-input" type="url" placeholder="https://…"></div>
        <textarea id="menu-pdf-text" placeholder="Pega el texto del menú aquí…"></textarea>
        <button class="btn btn-primary" type="button" data-action="parse-menu-text">Ordenar texto en campos</button>
      </div>
    </section>
    <fieldset class="form-section"><legend>El espacio</legend><div class="form-grid">
      ${field("name", "Nombre del lugar", p.name, "text", { required: true })}
      ${field("status", "Estado", p.status, "select", { values: fields.status })}
      ${field("image", "Foto principal (URL)", p.photos[0] || (p.image === FALLBACK_IMAGE_URL ? "" : p.image), "url", { full: true, hint: "Usa imágenes propias o con permiso de uso. Si la dejas vacía, se mostrará una foto de ejemplo." })}
      <fieldset class="photo-fieldset full"><legend>Carrusel de fotos</legend>
        <p class="tool-description">Añade hasta 12 URLs de imágenes que tengas permiso de usar. La búsqueda de Bodas.net abre resultados para que puedas revisar la ficha; la web no permite importar sus fotos automáticamente.</p>
        <div id="photo-rows">${p.photos.slice(1).length ? p.photos.slice(1).map(photoRow).join("") : photoRow("")}</div>
        <button class="btn" type="button" data-action="add-photo">＋ Añadir foto</button>
      </fieldset>
      ${field("website", "Enlace web o Google Maps", p.website, "url", { full: true })}
      ${field("location", "Ubicación / dirección", p.location)}
      ${field("distanceKm", `Distancia en coche desde ${ROUTE_ORIGIN.name} (km)`, p.distanceOrigin === ROUTE_ORIGIN.id ? p.distanceKm : "", "number", { min: 0, step: "0.1", readonly: true })}
      ${field("distanceMin", `Tiempo estimado en coche desde ${ROUTE_ORIGIN.name} (min)`, p.distanceOrigin === ROUTE_ORIGIN.id ? p.distanceMin : "", "number", { min: 0, step: 1, readonly: true })}
      <div class="field full"><button class="btn" type="button" data-action="calculate-route">Calcular distancia y tiempo desde el Ayuntamiento</button><small id="route-status" aria-live="polite">${p.distanceOrigin === ROUTE_ORIGIN.id ? "Ruta orientativa; comprueba el destino y el tráfico." : "Indica una ubicación para calcular la ruta desde el Ayuntamiento."}</small><small>Geocodificación y ruta: OpenStreetMap / OSRM.</small></div>
      ${field("minimum", "Mínimo de invitados para banquete", p.minimum, "number", { min: 0, step: 1 })}
      ${field("exclusiveStatus", "Exclusividad del espacio", p.exclusiveKnown ? (p.exclusive ? "yes" : "no") : "pending", "select", { values: fields.exclusiveStatus, labels: { pending: "Revisar / Pendiente de confirmar", yes: "Sí", no: "No" } })}
      ${field("outdoor", "Espacios exteriores / jardín", p.outdoor, "select", { values: fields.outdoor })}
    </div></fieldset>
    <fieldset class="form-section"><legend>Economía y barra libre</legend><div class="form-grid">
      <p class="form-note full">Todos los importes se consideran precios finales con IVA incluido.</p>
      ${field("rent", "Alquiler del espacio (€)", p.rent, "number", { min: 0, step: "0.01" })}
      ${field("minimumSpend", "Gasto mínimo de comida y bebida (€)", p.minimumSpend, "number", { min: 0, step: "0.01", hint: "Es un mínimo total, no un suplemento: solo se añade la diferencia si el menú y la barra no lo alcanzan." })}
      ${field("adultMenu", "Menú adulto (€/persona)", p.adultMenu, "number", { min: 0, step: "0.01" })}
      ${field("childMenu", "Menú infantil (€/persona)", p.childMenu, "number", { min: 0, step: "0.01" })}
      ${field("includedHours", "Horas de barra libre incluidas", p.includedHours, "number", { min: 0, max: 24, step: 1, hint: "Se descuentan de las horas elegidas en la calculadora global." })}
      ${field("minimumBar", "Mínimo de personas para barra libre", p.minimumBar, "number", { min: 0, step: 1 })}
      <div class="bar-rate-fields full">
        ${p.barRates.map((rate, index) => field(`barRate${index + 1}`, `Hora extra ${index + 1} (€)`, rate ?? "", "number", { min: 0, step: "0.01" })).join("")}
      </div>
      ${field("barExtraType", "Cómo se cobra cada hora adicional", p.extraType, "select", { values: fields.barExtraType })}
      <p class="form-note full">Configura el precio de cada hora extra por separado. Las horas sin tarifa confirmada no se incluyen en el cálculo; solo se pueden configurar hasta 3.</p>
    </div></fieldset>
    <fieldset class="form-section"><legend>Gastos Extra / Suplementos</legend>
      <p class="form-note">Añade partidas fijas o importes por adulto. Se consideran importes finales con IVA incluido.</p>
      <div class="extras-header"><span>Concepto</span><span>Cantidad / Importe (€)</span><span>Tipo de cálculo</span><span></span></div>
      <div id="extra-rows">${p.extras.length ? p.extras.map(extraRow).join("") : `<p class="extras-empty tool-description">Todavía no hay suplementos.</p>`}</div>
      <button class="btn" type="button" data-action="add-extra">＋ Añadir gasto extra</button>
      <div class="extra-subtotal"><span>Subtotal de gastos extra</span><strong id="form-extra-subtotal">${decimalMoney(estimate(p).extrasSubtotal)}</strong></div>
    </fieldset>
    <fieldset class="form-section"><legend>Opciones de menú</legend>
      <p class="form-note">Los menús principales marcados se suman entre sí y sustituyen el menú adulto base; los suplementos se añaden. Las alternativas del mismo grupo de suplementos se muestran como rango (por ejemplo, tarifas de barra); los grupos distintos se suman. Los precios a 0 quedan pendientes y no alteran el presupuesto.</p>
      <div id="menu-options" class="menu-options">${p.menuOptions.length ? p.menuOptions.map(menuOptionRow).join("") : `<p class="menus-empty tool-description">Todavía no hay opciones de menú.</p>`}</div>
      <button class="btn" type="button" data-action="add-menu">＋ Añadir opción de menú</button>
      <div id="menu-price-preview" class="menu-preview"></div>
    </fieldset>
    <fieldset class="form-section"><legend>Gastronomía y logística</legend><div class="form-grid">
      ${field("availability", "Disponibilidad / fecha", p.availability, "text")}
      ${field("menuSummary", "Resumen del menú (cóctel, platos, recena, bodega)", p.menuSummary, "textarea", { full: true })}
      ${field("planB", "Plan B en caso de lluvia", p.planB, "select", { values: fields.planB })}
      ${field("partyLimit", "Hora límite de fiesta", p.partyLimit, "time")}
      ${field("referenceBudget", "Presupuesto de referencia aportado (€)", p.referenceBudget, "number", { min: 0, step: "0.01", hint: "Solo informativo; no se suma automáticamente al presupuesto estimado." })}
      ${field("referenceGuests", "Nº de personas de esa referencia", p.referenceGuests, "number", { min: 0, step: 1 })}
      <div class="field full"><label>Proveedores externos y posibles cánones (€)</label>
        ${provider("Dj", "DJ")}${provider("Photo", "fotografía")}${provider("Catering", "catering")}
      </div>
    </div></fieldset>
    <fieldset class="form-section"><legend>Vuestra impresión</legend><div class="form-grid">
      ${field("rating", "Valoración (1–5)", p.rating, "number", { min: 1, max: 5, step: 1 })}
      ${field("notes", "Notas personales", p.notes, "textarea", { full: true })}
    </div></fieldset>
    <div class="dialog-footer"><button class="btn" type="button" data-action="close">Cancelar</button><button class="btn btn-primary" type="submit">Guardar lugar</button></div>
  </form>`;
  const extraType = dialogContent.querySelector("#f-barExtraType");
  if (extraType) {
    extraType.options[0].textContent = "Por persona / hora";
    extraType.options[1].textContent = "Importe fijo / hora";
    extraType.options[2].textContent = "Revisar / Pendiente de confirmar";
  }
  dialog.showModal();
  if (!place) dialogContent.querySelector("#lookup-name").focus();
  else dialogContent.querySelector('[name="name"]').focus();
  const form = dialogContent.querySelector("#place-form");
  form.querySelectorAll(".menu-option-row").forEach(configureMenuUnit);
  updateExtraSubtotal(form);
  updateMenuPreview(form);
  if (place && p.location && p.distanceOrigin !== ROUTE_ORIGIN.id) void calculateRouteForForm(form);
}
function detailItem(label, value) {
  return `<div class="detail-item"><span>${esc(label)}</span><strong>${esc(value || "No indicado")}</strong></div>`;
}
function openDetails(place) {
  currentDialogPlace = place;
  const result = estimate(place);
  document.getElementById("dialog-title").textContent = "Ficha completa";
  const providers = [
    place.providerDj ? `DJ (${money(place.feeDj)})` : "",
    place.providerPhoto ? `Fotografía (${money(place.feePhoto)})` : "",
    place.providerCatering ? `Catering (${money(place.feeCatering)})` : ""
  ].filter(Boolean).join(", ");
  const menuTotal = result.foodNet;
  const menuTotalMax = result.foodNetMax;
  const barTotal = result.barNet;
  const barTotalMax = result.barNetMax;
  const venueTotal = place.rent;
  const menuBarDescription = result.menuBarRateHigh
    ? ` · Opciones de menú seleccionadas: ${decimalMoneyRange(result.menuBarRateLow, result.menuBarRateHigh)} por persona y hora`
    : "";
  const menuOptions = place.menuOptions.length
    ? place.menuOptions.map(menu => {
      const unit = menu.unit === "fixed" ? "fijo total" : menu.unit === "guestHour" ? "por persona y hora" : "por adulto";
      return `<div class="detail-extra-line"><span>${menu.selected ? "✓ " : ""}${esc(menu.name)} · ${esc(menu.group)}${menu.role === "addon" ? " · suplemento" : " · principal"}</span><strong>${menu.priceMin || menu.priceMax ? `${decimalMoneyRange(menu.priceMin, menu.priceMax)} · ${unit}` : "Precio pendiente"}</strong>${menu.sourceUrl ? `<a href="${esc(menu.sourceUrl)}" target="_blank" rel="noopener noreferrer">Fuente ↗</a>` : ""}${menu.description ? `<p class="tool-description">${esc(menu.description)}</p>` : ""}</div>`;
    }).join("")
    : `<p class="tool-description">No hay opciones de menú registradas.</p>`;
  const extraLines = result.extraBreakdown.length
    ? result.extraBreakdown.map(extra => `<div class="detail-extra-line"><span>${esc(extra.concept || "Suplemento sin concepto")} · ${extra.type === "adult" ? `${decimalMoney(extra.amount)} × ${result.adults} adultos` : "importe fijo"}</span><strong>${decimalMoney(extra.subtotal)}</strong></div>`).join("")
    : `<p class="tool-description">No hay gastos extra registrados.</p>`;
  dialogContent.innerHTML = `<div class="detail-hero photo-carousel" data-photo-gallery="detail" data-photo-index="0">${photoCarouselContent(place)}<h2>${esc(place.name)}</h2></div>
    <div class="detail-topline">${statusPill(place.status)}<span class="rating" aria-label="Valoración ${place.rating} de 5">${"★".repeat(place.rating)}<span class="rating-empty">${"★".repeat(5-place.rating)}</span></span></div>
    ${place.website ? `<p><a class="detail-link" href="${esc(place.website)}" target="_blank" rel="noopener noreferrer">Abrir web o mapa ↗</a></p>` : ""}
    <section class="detail-block"><h3>Economía desglosada · ${result.guests} invitados</h3>
      <div class="detail-budget">
        <div class="budget-row"><span>Menús (${result.adults} adultos + ${result.children} niños)</span><strong>${decimalMoneyRange(menuTotal, menuTotalMax)}</strong></div>
        <div class="budget-row"><span>Barra libre (${result.extraCount} h cobrables de ${result.barHours} elegidas)</span><strong>${decimalMoneyRange(barTotal, barTotalMax)}</strong></div>
        <div class="budget-row"><span>Alquiler del espacio</span><strong>${decimalMoney(venueTotal)}</strong></div>
        ${place.minimumSpend ? `<div class="budget-row"><span>Ajuste para alcanzar el mínimo de comida y bebida</span><strong>${decimalMoneyRange(result.minimumSpendAdjustment, result.minimumSpendAdjustmentMax)}</strong></div>` : ""}
        <div class="budget-row"><span>Cánones de proveedores</span><strong>${decimalMoney(result.fees)}</strong></div>
        <div class="budget-row"><span>Subtotal de Gastos Extra / Suplementos</span><strong>${decimalMoney(result.extrasSubtotal)}</strong></div>
        <div class="budget-row total"><span>Coste total estimado</span><strong>${decimalMoneyRange(result.total, result.totalMax)}</strong></div>
        <div class="budget-row"><span>Coste real por invitado</span><strong>${decimalMoneyRange(result.perGuest, result.perGuestMax)}</strong></div>
      </div>${availability(place, result)}
      <p class="detail-note">Tarifas de barra libre: ${barRateSummary(place)}${menuBarDescription} · ${place.includedHours} h incluidas · ${result.extraCount} h cobrables de ${result.barHours} h elegidas</p>
      ${result.barRatePending ? `<p class="detail-note">${barRateWarning(place, result)}.</p>` : ""}
    </section>
    <section class="detail-block"><h3>Gastos Extra / Suplementos</h3>
      <div class="detail-budget"><div class="detail-extra-list">${extraLines}</div>
        <div class="budget-row total"><span>Subtotal</span><strong>${decimalMoney(result.extrasSubtotal)}</strong></div>
      </div>
      <p class="tool-description">Los importes se consideran finales con IVA incluido.</p>
    </section>
    <section class="detail-block"><h3>Gastronomía</h3><div class="detail-grid">
      ${detailItem("Menú adulto considerado", `${decimalMoneyRange(result.adultRateLow, result.adultRateHigh)} / persona`)}${detailItem("Menú infantil", `${decimalMoney(place.childMenu)} / persona`)}
      ${detailItem("Resumen del menú", place.menuSummary)}${detailItem("Tratamiento de precios", "Todos los importes se consideran con IVA incluido")}
    </div><div class="detail-extra-list">${menuOptions}</div>
      ${result.pendingMenuPrices ? `<p class="warning">⚠ Hay opciones seleccionadas sin precio confirmado; no se incluyen en el cálculo.</p>` : result.needsMenuPrice ? `<p class="warning">⚠ No hay precio de menú adulto confirmado; el presupuesto no incluye el coste del banquete.</p>` : ""}
    </section>
    <section class="detail-block"><h3>Logística</h3><div class="detail-grid">
      ${detailItem("Ubicación", place.location)}${detailItem(`Ruta en coche desde ${ROUTE_ORIGIN.name}`, place.distanceOrigin === ROUTE_ORIGIN.id ? `${place.distanceKm} km · ${place.distanceMin} min` : "Por calcular")}
      ${detailItem("Mínimo de banquete", place.minimum ? `${place.minimum} invitados` : "Sin mínimo")}
      ${detailItem("Mínimo de barra libre", place.minimumBar ? `${place.minimumBar} invitados` : "")}
      ${detailItem("Mínimo de comida y bebida", place.minimumSpend ? decimalMoney(place.minimumSpend) : "")}
      ${detailItem("Disponibilidad", place.availability)}${detailItem("Exclusividad del espacio", place.exclusiveKnown ? (place.exclusive ? "Sí" : "No") : "Revisar / Pendiente de confirmar")}
      ${detailItem("Espacios exteriores / jardín", place.outdoor)}${detailItem("Plan B", place.planB)}
      ${detailItem("Hora límite", place.partyLimit)}${detailItem("Proveedores externos", providers)}
    </div></section>
    ${place.referenceBudget ? `<section class="detail-block"><h3>Referencia de presupuesto</h3><p>${decimalMoney(place.referenceBudget)} para ${place.referenceGuests || "número de"} personas · informativo; no se suma al cálculo.</p></section>` : ""}
    <section class="detail-block"><h3>Notas personales</h3><div class="detail-item"><strong>${esc(place.notes || "Todavía no hay notas.")}</strong></div></section>
    <div class="dialog-footer">
      <button class="btn btn-danger" type="button" data-action="delete" data-id="${esc(place.id)}">Eliminar</button>
      <button class="btn" type="button" data-action="close">Cerrar</button>
      <button class="btn btn-primary" type="button" data-action="edit" data-id="${esc(place.id)}">Editar lugar</button>
    </div>`;
  dialog.showModal();
}
let lookupFeatures = [];
function markAutofilled(form, name, message, tag = "Revisar") {
  const control = form.querySelector(`[name="${name}"]`);
  const wrapper = control?.closest(".field");
  if (!wrapper) return;
  wrapper.classList.add("auto-filled");
  const label = wrapper.querySelector("label");
  if (label) {
    let badge = label.querySelector(".review-tag");
    if (!badge) {
      label.insertAdjacentHTML("beforeend", `<span class="review-tag">${esc(tag)}</span>`);
      badge = label.querySelector(".review-tag");
    }
    badge.textContent = tag;
  }
  let note = wrapper.querySelector("small");
  if (!note) {
    note = document.createElement("small");
    note.dataset.originalHint = "";
    wrapper.append(note);
  } else if (note.dataset.originalHint === undefined) {
    note.dataset.originalHint = note.textContent;
  }
  note.textContent = message;
}
function clearAutofillMark(control) {
  const wrapper = control.closest(".field");
  if (!wrapper?.classList.contains("auto-filled")) return;
  wrapper.classList.remove("auto-filled");
  wrapper.querySelector(".review-tag")?.remove();
  const note = wrapper.querySelector("small");
  if (note?.dataset.originalHint !== undefined) {
    if (note.dataset.originalHint) note.textContent = note.dataset.originalHint;
    else note.remove();
  } else {
    note?.remove();
  }
}
async function calculateRouteForForm(form, knownCoordinates = null) {
  const location = form.elements["location"].value.trim();
  const button = form.querySelector('[data-action="calculate-route"]');
  const status = form.querySelector("#route-status");
  if (!location || /revisar|pendiente|por confirmar/i.test(location)) {
    status.textContent = "Escribe una dirección o localidad para calcular la ruta.";
    return;
  }
  const requestId = String((Number(form.dataset.routeRequest) || 0) + 1);
  form.dataset.routeRequest = requestId;
  form.dataset.distanceOrigin = "";
  form.dataset.routePending = "true";
  form.elements["distanceKm"].value = "";
  form.elements["distanceMin"].value = "";
  button.disabled = true;
  status.textContent = "Calculando ruta en coche…";
  try {
    let coordinates = knownCoordinates;
    if (!Array.isArray(coordinates) || coordinates.length !== 2 || !coordinates.every(Number.isFinite)) {
      const destinationQuery = `${form.elements["name"].value.trim()}, ${location}`;
      const geocodeUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(destinationQuery)}&limit=5`;
      const geocodeResponse = await fetch(geocodeUrl, { headers: { Accept: "application/json" } });
      if (!geocodeResponse.ok) throw new Error(`El servicio de ubicación respondió ${geocodeResponse.status}.`);
      const geocodeData = await geocodeResponse.json();
      coordinates = geocodeData.features?.[0]?.geometry?.coordinates;
    }
    if (!Array.isArray(coordinates) || coordinates.length !== 2 || !coordinates.every(Number.isFinite)) {
      throw new Error("No se encontró una ubicación que permita calcular la ruta.");
    }
    const [longitude, latitude] = coordinates;
    const routeUrl = `https://router.project-osrm.org/route/v1/driving/${ROUTE_ORIGIN.longitude},${ROUTE_ORIGIN.latitude};${longitude},${latitude}?overview=false&steps=false`;
    const routeResponse = await fetch(routeUrl, { headers: { Accept: "application/json" } });
    if (!routeResponse.ok) throw new Error(`El servicio de rutas respondió ${routeResponse.status}.`);
    const routeData = await routeResponse.json();
    const route = routeData.code === "Ok" ? routeData.routes?.[0] : null;
    if (!route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
      throw new Error("No se encontró una ruta en coche para esa dirección.");
    }
    if (form.dataset.routeRequest !== requestId || form.elements["location"].value.trim() !== location) return;
    const distanceKm = Math.round(route.distance / 100) / 10;
    const distanceMin = Math.round(route.duration / 60);
    clearAutofillMark(form.elements["distanceKm"]);
    clearAutofillMark(form.elements["distanceMin"]);
    form.elements["distanceKm"].value = distanceKm;
    form.elements["distanceMin"].value = distanceMin;
    form.dataset.distanceOrigin = ROUTE_ORIGIN.id;
    status.textContent = `Ruta orientativa desde ${ROUTE_ORIGIN.name}; comprueba el destino y el tráfico.`;
    if (currentDialogPlace?.location === location) {
      const savedPlace = venues.find(place => place.id === currentDialogPlace.id);
      if (savedPlace) {
        const previousVenues = JSON.parse(JSON.stringify(venues));
        Object.assign(savedPlace, { distanceKm, distanceMin, distanceOrigin: ROUTE_ORIGIN.id });
        await saveWithRollback(previousVenues);
        render();
      }
    }
  } catch (error) {
    if (form.dataset.routeRequest !== requestId) return;
    console.error("No se pudo calcular la ruta desde el Ayuntamiento:", error);
    status.textContent = `No se pudo calcular: ${error.message}`;
    showToast(`No se pudo calcular la distancia y el tiempo: ${error.message}`);
  } finally {
    if (form.dataset.routeRequest === requestId) {
      form.dataset.routePending = "false";
      button.disabled = false;
    }
  }
}
function fillFromFeature(feature, form) {
  const properties = feature.properties || {};
  const name = properties.name || form.elements["name"].value.trim();
  const location = [
    [properties.street, properties.housenumber].filter(Boolean).join(" "),
    properties.postcode,
    properties.city || properties.town || properties.village || properties.municipality,
    properties.state,
    properties.country
  ].filter(Boolean).join(", ");
  const coordinates = feature.geometry?.coordinates;
  const query = coordinates?.length === 2 ? `${coordinates[1]},${coordinates[0]}` : name;
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const officialWebsite = safeUrl(properties.website || properties.url || "");
  form.elements["name"].value = name;
  form.elements["location"].value = location || "Revisar / Pendiente de confirmar";
  form.elements["website"].value = officialWebsite || mapLink;
  markAutofilled(form, "name", "Nombre coincidente en resultados públicos.", "Encontrado");
  markAutofilled(form, "location", location ? "Ubicación aproximada del resultado público; confirma la dirección." : "No se encontró una dirección; pendiente de confirmar.");
  markAutofilled(form, "website", officialWebsite ? "Enlace publicado en datos abiertos; confirma que sea el oficial." : "Enlace de búsqueda en Google Maps; no es una web oficial.", officialWebsite ? "Encontrado" : "Mapa");
  markLookupPendingFields(form);
  updateLookupWebLink(name);
  if (coordinates?.length === 2) void calculateRouteForForm(form, coordinates);
}
function markLookupPendingFields(form) {
  const pending = [
    ["image", "Foto no encontrada; añade URLs autorizadas en el carrusel de fotos."],
    ["distanceKm", `Ruta en coche desde ${ROUTE_ORIGIN.name}; pulsa calcular para actualizarla.`],
    ["distanceMin", `Tiempo aproximado en coche desde ${ROUTE_ORIGIN.name}; pulsa calcular para actualizarlo.`],
    ["minimum", "Mínimo de invitados no encontrado; confirma con el espacio."],
    ["exclusiveStatus", "Exclusividad no confirmada; consulta las condiciones del espacio."],
    ["rent", "Precio no encontrado; 0 = pendiente, no significa gratuito."],
    ["minimumSpend", "Gasto mínimo de comida y bebida no encontrado; confirma con el espacio."],
    ["adultMenu", "Precio no encontrado; introduce el precio real antes de tomar decisiones."],
    ["childMenu", "Precio no encontrado; introduce el precio real antes de tomar decisiones."],
    ["includedHours", "Horas incluidas no publicadas; confirma con el espacio."],
    ["minimumBar", "Mínimo de personas para barra libre pendiente de confirmar."],
    ["barRate1", "Precio de la primera hora extra no publicado; confirma con el espacio."],
    ["barRate2", "Precio de la segunda hora extra no publicado; confirma con el espacio."],
    ["barRate3", "Precio de la tercera hora extra no publicado; confirma con el espacio."],
    ["barExtraType", "Tipo de cobro pendiente de confirmar."],
    ["planB", "Plan B por lluvia no publicado; confirma espacios interiores o carpa."],
    ["outdoor", "Espacios exteriores no confirmados en los datos públicos consultados."],
    ["partyLimit", "Hora límite no publicada; confirma con el espacio."],
    ["menuSummary", "No se encontró un menú público; puedes pegar el texto de un PDF en el bloque superior."],
    ["providerDj", "No se encontraron condiciones de proveedores; pregunta por DJ, fotografía, catering y posibles cánones."]
  ];
  pending.forEach(([name, note]) => markAutofilled(form, name, note));
}
function updateLookupWebLink(query) {
  const link = dialogContent.querySelector("#lookup-web-link");
  const photoLink = dialogContent.querySelector("#lookup-photo-link");
  if (!link || !photoLink) return;
  if (!query) {
    link.classList.add("hidden");
    photoLink.classList.add("hidden");
    link.removeAttribute("href");
    photoLink.removeAttribute("href");
    return;
  }
  link.href = `https://www.google.com/search?q=${encodeURIComponent(`site:bodas.net "${query}" bodas`)}`;
  photoLink.href = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`site:bodas.net "${query}"`)}`;
  link.classList.remove("hidden");
  photoLink.classList.remove("hidden");
}
async function searchVenue() {
  const form = dialogContent.querySelector("#place-form");
  const query = dialogContent.querySelector("#lookup-name").value.trim();
  const button = dialogContent.querySelector('[data-action="lookup"]');
  const results = dialogContent.querySelector("#lookup-results");
  if (!query) { showToast("Escribe el nombre del lugar que quieres buscar."); return; }
  button.disabled = true;
  button.textContent = "Buscando…";
  results.textContent = "Consultando resultados públicos de OpenStreetMap…";
  updateLookupWebLink(query);
  try {
    const endpoint = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`;
    const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`El servicio de búsqueda respondió ${response.status}.`);
    const data = await response.json();
    lookupFeatures = Array.isArray(data.features) ? data.features : [];
    if (!lookupFeatures.length) throw new Error("No se encontraron resultados públicos con ese nombre.");
    fillFromFeature(lookupFeatures[0], form);
    results.innerHTML = `<p class="tool-description">Se rellenó el primer resultado. Si no corresponde al sitio correcto, elige otro:</p>${lookupFeatures.map((feature, index) => {
      const properties = feature.properties || {};
      const label = properties.name || query;
      const address = properties.city || properties.town || properties.village || properties.state || properties.country || properties.label || "Ubicación sin detalle";
      return `<button class="lookup-result" type="button" data-action="use-lookup" data-index="${index}">${index === 0 ? "✓ " : ""}${esc(label)} · ${esc(address)}</button>`;
    }).join("")}`;
    showToast("Ubicación encontrada. Revisa los campos marcados: precios y condiciones no se han podido verificar.");
  } catch (error) {
    console.error("No se pudo completar la búsqueda pública del lugar:", error);
    lookupFeatures = [];
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    form.elements["name"].value = query;
    form.elements["location"].value = "Revisar / Pendiente de confirmar";
    form.elements["website"].value = mapLink;
    markAutofilled(form, "name", "Nombre introducido por ti; no se pudo verificar online.", "Revisar");
    markAutofilled(form, "location", "No se pudo consultar la ubicación; pendiente de confirmar.");
    markAutofilled(form, "website", "Enlace de búsqueda en Google Maps.", "Mapa");
    markLookupPendingFields(form);
    dialogContent.querySelector("#lookup-results").textContent = "No se pudo acceder al buscador público. El nombre y el enlace de Maps están preparados; el resto queda pendiente de confirmar.";
    updateLookupWebLink(query);
    showToast(`Búsqueda sin resultados verificables: ${error.message}`);
  } finally {
    button.disabled = false;
    button.textContent = "Buscar y rellenar datos";
  }
}
function parseMenuPrice(line) {
  const match = line.match(/(?:€\s*([\d.]+(?:,\d{1,2})?)|([\d.]+(?:,\d{1,2})?)\s*€)/i);
  if (!match) return null;
  const raw = match[1] || match[2];
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw.replace(/\.(?=\d{3}$)/, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}
function importMenuText(form) {
  const text = dialogContent.querySelector("#menu-pdf-text").value.trim();
  if (!text) { showToast("Pega primero el texto copiado del PDF del menú."); return; }
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const sourceUrl = safeUrl(dialogContent.querySelector("#menu-pdf-url").value.trim());
  const menuSummary = form.elements["menuSummary"];
  menuSummary.value = text.slice(0, 4000);
  markAutofilled(form, "menuSummary", "Texto completo copiado del PDF. Revísalo y edítalo si hace falta.", "Texto importado");
  const parsed = [];
  const headings = lines.map((line, index) => {
    const match = line.match(/^(?:MEN[ÚU]\s+)(.{2,100})$/i);
    if (!match) return null;
    const title = match[1].replace(/[\s:–-]+$/, "").trim()
      .toLocaleLowerCase("es")
      .replace(/(^|[\s-])([a-záéíóúñ])/g, (_, separator, letter) => separator + letter.toLocaleUpperCase("es"));
    return { index, name: `Menú ${title}` };
  }).filter(Boolean);
  const isCocktailSource = /cocktail|c[oó]ctel/i.test(sourceUrl);
  const existingMenus = readMenuOptions(form);
  headings.forEach((heading, headingIndex) => {
    const end = headings[headingIndex + 1]?.index ?? lines.length;
    const sectionLines = lines.slice(heading.index + 1, end);
    const price = [lines[heading.index], ...sectionLines].map(parseMenuPrice).find(amount => amount !== null) ?? null;
    const role = isCocktailSource || /c[oó]ctel|cocktail/i.test(heading.name) ? "addon" : "base";
    const group = role === "addon" ? "Cóctel" : "Banquete";
    const normalizedName = heading.name.toLocaleLowerCase("es");
    const existing = existingMenus.find(menu => menu.name.toLocaleLowerCase("es") === normalizedName);
    if (existing) {
      if (price !== null) existing.priceMin = existing.priceMax = price;
      if (sourceUrl) existing.sourceUrl = sourceUrl;
      existing.group = group;
      existing.role = role;
    } else {
      existingMenus.push({
        id: `menu-${Date.now()}-${headingIndex}`, name: heading.name, group, role,
        priceMin: price ?? 0, priceMax: price ?? 0, selected: false,
        description: sectionLines.join("\n").slice(0, 1000), sourceUrl
      });
    }
    parsed.push(price === null ? `${heading.name} (precio pendiente)` : `${heading.name} (${money(price)})`);
  });
  if (headings.length) {
    form.querySelector("#menu-options").innerHTML = "";
    existingMenus.forEach(menu => addMenuOptionRow(form, menu));
    markAutofilled(form, "adultMenu", "Se han añadido opciones editables abajo; selecciona las que quieras comparar. No se asigna un precio base automáticamente.");
  }
  const patterns = [
    { name: "adultMenu", match: /men[uú]\s*(?:de\s*)?adult|adult[oa]s?/i, exclude: /niñ|infantil/i, label: "menú adulto" },
    { name: "childMenu", match: /men[uú]\s*(?:de\s*)?(?:niñ|infantil)|niñ[oa]s?|infantil/i, exclude: /adult/i, label: "menú infantil" },
    { name: "rent", match: /alquiler\s+(?:del\s+)?(?:espacio|sal[oó]n|finca)|alquiler\s+de\s+espacio/i, label: "alquiler del espacio" },
    { name: "barRate1", match: /hora\s+extra.*barra|barra.*hora\s+extra|hora\s+adicional/i, label: "primera hora extra" }
  ];
  const barLine = lines.find(line => /hora\s+extra.*barra|barra.*hora\s+extra|hora\s+adicional/i.test(line));
  patterns.forEach(pattern => {
    const line = pattern.name === "barRate1" ? barLine : lines.find(candidate => pattern.match.test(candidate) && !pattern.exclude?.test(candidate));
    const amount = line ? parseMenuPrice(line) : null;
    if (amount !== null) {
      form.elements[pattern.name].value = amount;
      markAutofilled(form, pattern.name, `Importe interpretado del texto (${line}). Compruébalo.`, "Texto importado");
      parsed.push(pattern.label);
    } else {
      markAutofilled(form, pattern.name, "No se encontró este dato en el texto pegado; pendiente de confirmar.");
    }
  });
  const includedLine = lines.find(line => /barra libre/i.test(line) && /inclu|incluid|incluye/i.test(line));
  const includedHours = includedLine?.match(/(\d{1,2})\s*(?:horas?|h)\b/i);
  if (includedHours) {
    form.elements["includedHours"].value = Number(includedHours[1]);
    markAutofilled(form, "includedHours", `Horas interpretadas del texto (${includedLine}). Compruébalas.`, "Texto importado");
    parsed.push("horas incluidas");
  } else {
    markAutofilled(form, "includedHours", "No se encontraron horas incluidas en el texto; pendiente de confirmar.");
  }
  if (barLine && /por\s+(?:persona|adulto)|persona\s*\/\s*hora/i.test(barLine)) {
    form.elements["barExtraType"].value = "person";
    markAutofilled(form, "barExtraType", `Cobro por persona interpretado del texto (${barLine}). Compruébalo.`, "Texto importado");
    parsed.push("tipo de hora extra");
  } else if (barLine && /importe\s+fijo|fijo\s+por\s+hora/i.test(barLine)) {
    form.elements["barExtraType"].value = "fixed";
    markAutofilled(form, "barExtraType", `Importe fijo interpretado del texto (${barLine}). Compruébalo.`, "Texto importado");
    parsed.push("tipo de hora extra");
  } else {
    markAutofilled(form, "barExtraType", "No se pudo determinar si la hora extra es por persona o fija; pendiente de confirmar.");
  }
  if (!barLine) {
    markAutofilled(form, "barExtraType", "No se encontró el tipo de cobro de la hora extra; pendiente de confirmar.");
  }
  updateExtraSubtotal(form);
  updateMenuPreview(form);
  showToast(parsed.length
    ? `Texto ordenado. Datos detectados: ${parsed.join(", ")}. Revisa los campos resaltados.`
    : "Texto añadido como resumen; no se detectaron importes con formato reconocible. Revisa los campos resaltados.");
}
function importBodasText(form) {
  const text = dialogContent.querySelector("#bodas-profile-text").value.trim();
  const profileUrlInput = dialogContent.querySelector("#bodas-profile-url").value.trim();
  if (!text) { showToast("Pega primero el texto público de la ficha de Bodas.net."); return; }
  if (profileUrlInput) {
    const validUrl = safeUrl(profileUrlInput);
    const hostname = validUrl ? new URL(validUrl).hostname.toLowerCase() : "";
    if (!validUrl || (hostname !== "bodas.net" && !hostname.endsWith(".bodas.net"))) {
      showToast("La URL de la ficha debe pertenecer a bodas.net.");
      dialogContent.querySelector("#bodas-profile-url").focus();
      return;
    }
    form.elements["website"].value = validUrl;
    markAutofilled(form, "website", "Enlace de ficha Bodas.net proporcionado; confirma que corresponde al lugar.", "Bodas.net");
  }

  markLookupPendingFields(form);
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const parsed = [];
  const assign = (name, value, note) => {
    form.elements[name].value = value;
    markAutofilled(form, name, note, "Bodas.net");
    parsed.push(name);
  };
  const locationLine = lines.find(line => /^(?:direcci[oó]n|ubicaci[oó]n|localidad|situado en)\s*[:\-]/i.test(line));
  if (locationLine) {
    const location = locationLine.replace(/^[^:\-]+[:\-]\s*/i, "");
    if (location) assign("location", location, "Ubicación interpretada del texto de Bodas.net; compruébala.");
  } else if (form.elements["location"].value && form.elements["location"].value !== "Revisar / Pendiente de confirmar") {
    markAutofilled(form, "location", "Ubicación encontrada en OpenStreetMap; comprueba que coincide con la ficha.", "Encontrado");
  }

  const banquetMinimumText = lines.filter(line => !/barra\s+libre/i.test(line)).join("\n");
  const minimumMatch = banquetMinimumText.match(/(?:m[ií]nimo\s+(?:de\s+)?(?:invitados|personas|comensales)?|m[ií]n\.\s*(?:invitados|personas)?)\s*[:\-]?\s*(\d{2,4})/i)
    || banquetMinimumText.match(/m[ií]nimo.{0,30}?(\d{2,4})\s*(?:invitados|personas|comensales|pax)/i);
  if (minimumMatch) assign("minimum", Number(minimumMatch[1]), "Mínimo interpretado del texto de Bodas.net; compruébalo.");

  const barMinimumMatch = text.match(/(?:barra\s+libre.{0,50}m[ií]nimo|m[ií]nimo.{0,50}barra\s+libre)\D{0,12}(\d{2,4})\s*(?:personas|pax)?/i);
  if (barMinimumMatch) assign("minimumBar", Number(barMinimumMatch[1]), "Mínimo de barra libre interpretado del texto de Bodas.net; compruébalo.");

  if (/sin\s+exclusividad|no\s+exclusiv[oa]|no\s+(?:ofrece|dispone\s+de|tiene|incluye)\s+exclusividad/i.test(text)) {
    form.elements["exclusiveStatus"].value = "no";
    markAutofilled(form, "exclusiveStatus", "La ficha indica que no es exclusivo; confirma las condiciones.", "Bodas.net");
    parsed.push("exclusive");
  } else if (/exclusividad|espacio\s+exclusivo/i.test(text)) {
    form.elements["exclusiveStatus"].value = "yes";
    markAutofilled(form, "exclusiveStatus", "La ficha menciona exclusividad; confirma qué espacios incluye.", "Bodas.net");
    parsed.push("exclusive");
  }

  if (/sin\s+(?:jard[ií]n|terraza|espacio exterior)|no\s+dispone\s+de\s+(?:jard[ií]n|terraza)/i.test(text)) {
    assign("outdoor", "No", "La ficha indica que no dispone de ese espacio exterior; compruébalo.");
  } else if (/jard[ií]n|terraza|espacios?\s+exteriores|al\s+aire\s+libre/i.test(text)) {
    assign("outdoor", "Sí", "La ficha menciona zona exterior; confirma disponibilidad y uso.");
  }

  const planLine = lines.find(line => /plan\s*b|lluvia|carpa/i.test(line));
  if (planLine) {
    if (/carpa/i.test(planLine) && /aparte|adicional|extra/i.test(planLine)) assign("planB", "Carpa aparte", "Plan B interpretado del texto; confirma el coste de la carpa.");
    else if (/interior|sal[oó]n/i.test(planLine)) assign("planB", "Interior", "Plan B interior interpretado del texto; compruébalo.");
    else if (/incluid|incluye/i.test(planLine)) assign("planB", "Incluido", "Plan B interpretado como incluido; compruébalo.");
  }

  const partyMatch = text.match(/(?:hora\s+l[ií]mite(?:\s+de\s+fiesta)?|fiesta\s+hasta|horario\s+hasta|hasta\s+las)\s*[:\-]?\s*(\d{1,2})(?::(\d{2}))?\s*(?:h|horas)?/i);
  if (partyMatch) assign("partyLimit", `${partyMatch[1].padStart(2, "0")}:${partyMatch[2] || "00"}`, "Hora límite interpretada del texto; compruébala con el espacio.");

  const adultLine = lines.find(line => /men[uú].*adult|adult.*men[uú]|precio.*persona/i.test(line) && !/infantil|niñ/i.test(line));
  const childLine = lines.find(line => /men[uú].*(?:infantil|niñ)|infantil|niñ[oa]s?/i.test(line));
  const rentLine = lines.find(line => /alquiler\s+(?:del\s+)?(?:espacio|sal[oó]n|finca)|canon\s+(?:del\s+)?espacio/i.test(line));
  const barLine = lines.find(line => /hora\s+extra.*barra|barra.*hora\s+extra|hora\s+adicional/i.test(line));
  const adultAmount = adultLine ? parseMenuPrice(adultLine) : null;
  const childAmount = childLine ? parseMenuPrice(childLine) : null;
  const rentAmount = rentLine ? parseMenuPrice(rentLine) : null;
  const barAmount = barLine ? parseMenuPrice(barLine) : null;
  if (adultAmount !== null) assign("adultMenu", adultAmount, `Precio interpretado (${adultLine}); se considera precio final con IVA incluido.`);
  if (childAmount !== null) assign("childMenu", childAmount, `Precio interpretado (${childLine}); se considera precio final con IVA incluido.`);
  if (rentAmount !== null) assign("rent", rentAmount, `Alquiler interpretado (${rentLine}); se considera importe final con IVA incluido.`);
  const spendLine = lines.find(line => /(?:gasto|consumo).{0,30}m[ií]nimo|m[ií]nimo.{0,30}(?:gasto|consumo)/i.test(line) && /comida|bebida|restauraci[oó]n/i.test(line));
  const spendAmount = spendLine ? parseMenuPrice(spendLine) : null;
  if (spendAmount !== null) assign("minimumSpend", spendAmount, `Mínimo de comida/bebida interpretado (${spendLine}); se considera final con IVA incluido, confirma qué conceptos cubre.`);
  if (barAmount !== null) assign("barRate1", barAmount, `Primera hora extra interpretada (${barLine}); comprueba el importe.`);
  if (barLine && /por\s+(?:persona|adulto)|persona\s*\/\s*hora/i.test(barLine)) {
    form.elements["barExtraType"].value = "person";
    markAutofilled(form, "barExtraType", "La ficha indica un cobro por persona; compruébalo.", "Bodas.net");
    parsed.push("barExtraType");
  } else if (barLine && /importe\s+fijo|fijo\s+por\s+hora/i.test(barLine)) {
    form.elements["barExtraType"].value = "fixed";
    markAutofilled(form, "barExtraType", "La ficha indica un importe fijo; compruébalo.", "Bodas.net");
    parsed.push("barExtraType");
  }
  const hoursLine = lines.find(line => /barra libre/i.test(line) && /inclu|incluid|incluye/i.test(line));
  const includedHours = hoursLine?.match(/(\d{1,2})\s*(?:horas?|h)\b/i);
  if (includedHours) assign("includedHours", Number(includedHours[1]), "Horas incluidas interpretadas; compruébalas.");
  const lookupName = dialogContent.querySelector("#lookup-name").value.trim();
  if (lookupName && (!form.elements["name"].value || form.elements["name"].value === "Lugar sin nombre")) {
    form.elements["name"].value = lookupName;
    markAutofilled(form, "name", "Nombre tomado de la búsqueda; confirma que corresponde a esta ficha.", "Bodas.net");
  }
  form.elements["menuSummary"].value = text.slice(0, 4000);
  markAutofilled(form, "menuSummary", "Texto de la ficha guardado como resumen; revisa y elimina lo que no sea útil.", "Bodas.net");
  parsed.push("menuSummary");
  updateExtraSubtotal(form);
  updateMenuPreview(form);
  void calculateRouteForForm(form);
  showToast(parsed.length
    ? `Ficha de Bodas.net importada. Campos rellenados: ${parsed.join(", ")}. Revisa los resaltados.`
    : "Texto importado como resumen; no se pudieron identificar más datos con seguridad. Revisa los campos pendientes.");
}
function closeDialog() { dialog.close(); }
function exportData() {
  try {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), venues }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "entre-sitios-copia.json";
    anchor.click();
    URL.revokeObjectURL(url);
    showToast("Copia de seguridad descargada.");
  } catch (error) {
    console.error("No se pudieron exportar los lugares:", error);
    showToast("No se pudo crear el archivo de copia de seguridad.");
  }
}
function importData(file) {
  const reader = new FileReader();
  reader.onerror = () => showToast("No se pudo leer el archivo seleccionado.");
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const imported = Array.isArray(parsed) ? parsed : parsed.venues;
      if (!Array.isArray(imported) || imported.some(item => !item || typeof item !== "object" || typeof item.name !== "string")) {
        throw new Error("El archivo no contiene una lista válida de lugares.");
      }
      const previousVenues = JSON.parse(JSON.stringify(venues));
      venues = imported.map(normalizePlace);
      if (await saveWithRollback(previousVenues)) {
        render();
        closeDialog();
        showToast(`${venues.length} lugares importados correctamente.`);
      } else render();
    } catch (error) {
      console.error("No se pudieron importar los lugares:", error);
      showToast(`No se pudo importar el archivo: ${error.message}`);
    }
  };
  reader.readAsText(file);
}
async function submitForm(form) {
  if (form.dataset.routePending === "true") {
    showToast("Espera a que termine el cálculo de la ruta antes de guardar.");
    return;
  }
  const data = new FormData(form);
  const numericKeys = ["distanceKm", "distanceMin", "minimum", "minimumBar", "rent", "minimumSpend", "adultMenu", "childMenu", "includedHours", "feeDj", "feePhoto", "feeCatering", "referenceBudget", "referenceGuests", "rating"];
  const value = Object.fromEntries(data.entries());
  value.barRates = [1, 2, 3].map(index => {
    const rawRate = form.elements[`barRate${index}`].value.trim();
    return rawRate === "" ? null : Number(rawRate);
  });
  value.extraRate = value.barRates[0] ?? 0;
  value.extraType = value.barExtraType;
  delete value.barExtraType;
  ["barRate1", "barRate2", "barRate3"].forEach(key => delete value[key]);
  value.distanceOrigin = form.dataset.distanceOrigin === ROUTE_ORIGIN.id ? ROUTE_ORIGIN.id : "";
  numericKeys.forEach(key => { value[key] = Number(value[key] || 0); });
  value.exclusiveKnown = value.exclusiveStatus !== "pending";
  value.exclusive = value.exclusiveStatus === "yes";
  ["providerDj", "providerPhoto", "providerCatering"].forEach(key => { value[key] = form.elements[key].checked; });
  const extraRows = [...form.querySelectorAll(".extra-row")];
  const incompleteExtra = extraRows.find(row => {
    const amount = Number(row.querySelector('[name="extraAmount"]').value) || 0;
    return amount > 0 && !row.querySelector('[name="extraConcept"]').value.trim();
  });
  if (incompleteExtra) {
    showToast("Añade un concepto para cada gasto extra con importe.");
    incompleteExtra.querySelector('[name="extraConcept"]').focus();
    return;
  }
  value.extras = extraRows.map(row => ({
    id: `extra-${crypto.randomUUID?.() || Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    concept: row.querySelector('[name="extraConcept"]').value.trim(),
    amount: Math.max(0, Number(row.querySelector('[name="extraAmount"]').value) || 0),
    type: row.querySelector('[name="extraType"]').value === "adult" ? "adult" : "fixed"
  })).filter(extra => extra.concept || extra.amount > 0);
  const invalidMenuUrl = [...form.querySelectorAll('[name="menuSourceUrl"]')].find(input => input.value.trim() && !safeUrl(input.value.trim()));
  if (invalidMenuUrl) {
    showToast("El enlace de la fuente de menú debe comenzar por http:// o https://.");
    invalidMenuUrl.focus();
    return;
  }
  value.menuOptions = readMenuOptions(form);
  if (!value.name.trim()) { showToast("Indica el nombre del lugar."); return; }
  const photoUrls = [String(value.image || "").trim(), ...[...form.querySelectorAll('[name="photoUrl"]')].map(input => input.value.trim())].filter(Boolean);
  if (photoUrls.length > 12) { showToast("El carrusel admite un máximo de 12 fotos."); return; }
  const invalidPhotoUrl = photoUrls.find(url => !safeUrl(url));
  if (invalidPhotoUrl) {
    showToast("Cada foto debe tener una URL http:// o https:// válida.");
    form.querySelector('[name="photoUrl"]:invalid')?.focus();
    return;
  }
  value.photos = [...new Set(photoUrls.map(url => safeUrl(url)))];
  value.image = value.photos[0] || "";
  const urlFields = ["image", "website"];
  for (const key of urlFields) {
    if (value[key] && !safeUrl(value[key], key === "image")) {
      showToast(`El enlace de ${key === "image" ? "la foto" : "la web o mapa"} debe comenzar por http:// o https://.`);
      form.elements[key].focus();
      return;
    }
  }
  const place = normalizePlace({ ...value, id: currentDialogPlace?.id || `lugar-${crypto.randomUUID?.() || Date.now()}` }, venues.length);
  const previousVenues = JSON.parse(JSON.stringify(venues));
  if (currentDialogPlace) venues = venues.map(item => item.id === currentDialogPlace.id ? place : item);
  else venues.push(place);
  if (await saveWithRollback(previousVenues)) {
    render();
    closeDialog();
    showToast(currentDialogPlace ? "Los cambios se han guardado." : "El lugar se ha añadido a vuestra lista.");
  } else render();
}
async function removePlace(id) {
  const place = venues.find(item => item.id === id);
  if (!place || !window.confirm(`¿Eliminar "${place.name}" de vuestra lista? Esta acción no se puede deshacer.`)) return;
  const previousVenues = JSON.parse(JSON.stringify(venues));
  venues = venues.filter(item => item.id !== id);
  if (await saveWithRollback(previousVenues)) { render(); closeDialog(); showToast("Lugar eliminado."); }
  else render();
}
function moveCarousel(action, id, button) {
  const place = venues.find(item => item.id === id);
  const gallery = button?.closest(".photo-carousel");
  if (!place || !gallery) return;
  const photos = place.photos.length ? place.photos : [place.image];
  if (photos.length < 2) return;
  const direction = action === "photo-next" ? 1 : -1;
  const current = Number(gallery.dataset.photoIndex) || 0;
  const index = (current + direction + photos.length) % photos.length;
  gallery.dataset.photoIndex = index;
  const image = gallery.querySelector("[data-photo-image]");
  image.src = safeUrl(photos[index], true);
  image.alt = `Fotografía ${index + 1} de ${photos.length} de ${place.name}`;
  gallery.querySelector("[data-photo-count]").textContent = `${index + 1} / ${photos.length}`;
}
function handleAction(action, id, index, button) {
  if (action === "close") closeDialog();
  if (action === "add") openForm();
  if (action === "lookup") searchVenue();
  if (action === "calculate-route") void calculateRouteForForm(dialogContent.querySelector("#place-form"));
  if (action === "photo-prev" || action === "photo-next") moveCarousel(action, id, button);
  if (action === "add-photo") {
    const form = dialogContent.querySelector("#place-form");
    const rows = form.querySelector("#photo-rows");
    if (rows.querySelectorAll(".photo-row").length >= 11) { showToast("El carrusel admite un máximo de 12 fotos, incluida la principal."); return; }
    rows.insertAdjacentHTML("beforeend", photoRow());
    rows.querySelector(".photo-row:last-child [name=\"photoUrl\"]").focus();
  }
  if (action === "remove-photo") button?.closest(".photo-row")?.remove();
  if (action === "use-lookup") {
    const feature = lookupFeatures[Number(index)];
    if (feature) fillFromFeature(feature, dialogContent.querySelector("#place-form"));
  }
  if (action === "add-extra") {
    const form = dialogContent.querySelector("#place-form");
    addExtraRow(form);
    form.querySelector(".extra-row:last-child [name=\"extraConcept\"]").focus();
  }
  if (action === "remove-extra") {
    const form = dialogContent.querySelector("#place-form");
    button?.closest(".extra-row")?.remove();
    if (!form.querySelector(".extra-row")) form.querySelector("#extra-rows").innerHTML = `<p class="extras-empty tool-description">Todavía no hay suplementos.</p>`;
    updateExtraSubtotal(form);
  }
  if (action === "add-menu") {
    const form = dialogContent.querySelector("#place-form");
    addMenuOptionRow(form, { name: "", group: "Banquete", role: "base" });
    form.querySelector(".menu-option-row:last-child [name=\"menuName\"]").focus();
  }
  if (action === "remove-menu") {
    const form = dialogContent.querySelector("#place-form");
    button?.closest(".menu-option-row")?.remove();
    if (!form.querySelector(".menu-option-row")) form.querySelector("#menu-options").innerHTML = `<p class="menus-empty tool-description">Todavía no hay opciones de menú.</p>`;
    updateMenuPreview(form);
  }
  if (action === "toggle-menu-text") dialogContent.querySelector("#menu-text-panel")?.classList.toggle("hidden");
  if (action === "parse-menu-text") importMenuText(dialogContent.querySelector("#place-form"));
  if (action === "toggle-bodas-import") dialogContent.querySelector("#bodas-import-panel")?.classList.toggle("hidden");
  if (action === "parse-bodas-text") importBodasText(dialogContent.querySelector("#place-form"));
  if (action === "details") { const place = venues.find(item => item.id === id); if (place) openDetails(place); }
  if (action === "edit") { const place = venues.find(item => item.id === id); if (place) openForm(place); }
  if (action === "delete") removePlace(id);
}

document.getElementById("add-button").addEventListener("click", () => openForm());
document.getElementById("add-button-secondary").addEventListener("click", () => openForm());
document.getElementById("export-button").addEventListener("click", exportData);
document.getElementById("import-button").addEventListener("click", () => document.getElementById("import-file").click());
document.getElementById("cards-tab").addEventListener("click", () => { activeView = "cards"; render(); });
document.getElementById("table-tab").addEventListener("click", () => { activeView = "table"; render(); });
document.querySelectorAll("#adults-range, #adults-number, #children-range, #children-number, #bar-hours").forEach(control => {
  control.addEventListener("input", event => {
    if (event.target.id.endsWith("-range")) document.getElementById(event.target.id.replace("-range", "-number")).value = event.target.value;
    if (event.target.id.endsWith("-number")) {
      const min = Number(event.target.min), max = Number(event.target.max);
      if (event.target.value === "") return;
      event.target.value = Math.min(max, Math.max(min, Number(event.target.value)));
      document.getElementById(event.target.id.replace("-number", "-range")).value = event.target.value;
    }
    render();
  });
  control.addEventListener("change", () => {
    if (control.id === "bar-hours") { render(); return; }
    const number = control.id.endsWith("-range") ? document.getElementById(control.id.replace("-range", "-number")) : control;
    const min = Number(number.min), max = Number(number.max);
    number.value = Math.min(max, Math.max(min, Number(number.value || min)));
    document.getElementById(number.id.replace("-number", "-range")).value = number.value;
    render();
  });
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) closeDialog();
  const button = event.target.closest("[data-action]");
  if (button) handleAction(button.dataset.action, button.dataset.id, button.dataset.index, button);
});
dialogContent.addEventListener("input", event => {
  const control = event.target;
  if (control.id === "lookup-name") updateLookupWebLink(control.value.trim());
  const form = control.closest("#place-form");
  if (!form) return;
  clearAutofillMark(control);
  if (control.name === "location") {
    form.dataset.routeRequest = String((Number(form.dataset.routeRequest) || 0) + 1);
    form.dataset.distanceOrigin = "";
    form.dataset.routePending = "false";
    form.querySelector('[data-action="calculate-route"]').disabled = false;
    form.elements["distanceKm"].value = "";
    form.elements["distanceMin"].value = "";
    form.querySelector("#route-status").textContent = "La ubicación ha cambiado; vuelve a calcular la ruta.";
  }
  if (control.closest(".extra-row")) updateExtraSubtotal(form);
  if (control.closest(".menu-option-row") || control.name === "adultMenu" || control.name === "childMenu") updateMenuPreview(form);
});
dialogContent.addEventListener("change", event => {
  const form = event.target.closest("#place-form");
  if (form) {
    clearAutofillMark(event.target);
    if (event.target.name === "menuRole") configureMenuUnit(event.target.closest(".menu-option-row"));
    if (event.target.closest(".menu-option-row") || event.target.name === "adultMenu" || event.target.name === "childMenu") updateMenuPreview(form);
  }
});
dialogContent.addEventListener("keydown", event => {
  if (event.target.id === "lookup-name" && event.key === "Enter") {
    event.preventDefault();
    searchVenue();
  }
});
dialog.addEventListener("submit", event => {
  if (event.target.id === "place-form") { event.preventDefault(); submitForm(event.target); }
});
dialog.querySelector(".dialog-close").addEventListener("click", closeDialog);
document.addEventListener("click", event => {
  const button = event.target.closest("#cards-view [data-action], #table-view [data-action]");
  if (button) handleAction(button.dataset.action, button.dataset.id, button.dataset.index, button);
});
document.getElementById("import-file").addEventListener("change", event => {
  const file = event.target.files[0];
  if (file) importData(file);
  event.target.value = "";
});
[cardsView, tableView, dialogContent].forEach(container => container.addEventListener("error", event => {
  if (event.target instanceof HTMLImageElement) event.target.classList.add("image-load-failed");
}, true));
void startApp();
