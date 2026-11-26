export const DEFAULTS = [
  {
    id: "finca-olivar", name: "Finca El Olivar", image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85",
    website: "https://example.com", location: "Alcalá de Henares · Madrid", status: "Favorito",
    distanceKm: 0, distanceMin: 0, exclusive: true, rent: 5200,
    adultMenu: 112, childMenu: 48, includedHours: 3, extraRate: 14, extraType: "person",
    minimum: 100, outdoor: "Sí", menuSummary: "Cóctel de bienvenida, tres entrantes, principal a elegir, tarta nupcial y recena. Bodega con vinos de la región.",
    planB: "Interior", partyLimit: "04:00", providerDj: true, feeDj: 450, providerPhoto: false, feePhoto: 0,
    providerCatering: true, feeCatering: 300, notes: "Nos encantó el jardín de olivos y la luz al atardecer. Preguntar por prueba de menú en primavera.", rating: 5
  },
  {
    id: "mirador", name: "Restaurante Mirador", image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=85",
    website: "https://example.com", location: "Sitges · Barcelona", status: "Pendiente de visitar",
    distanceKm: 0, distanceMin: 0, exclusive: false, rent: 0,
    adultMenu: 158, childMenu: 62, includedHours: 4, extraRate: 850, extraType: "fixed",
    minimum: 80, outdoor: "Sí", menuSummary: "Menú mediterráneo todo incluido: aperitivo junto al mar, pescado o carne, postre, bodega y café.",
    planB: "Interior", partyLimit: "03:30", providerDj: false, feeDj: 0, providerPhoto: false, feePhoto: 0,
    providerCatering: false, feeCatering: 0, notes: "Sin alquiler de espacio. Vistas al mar; consultar opción de ceremonia civil en la terraza.", rating: 4
  },
  {
    id: "masia-santa-clara", name: "Masía Santa Clara", image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=85",
    website: "https://example.com", location: "Sant Cugat del Vallès · Barcelona", status: "Visitado",
    distanceKm: 0, distanceMin: 0, exclusive: true, rent: 2800,
    adultMenu: 139, childMenu: 55, includedHours: 2, extraRate: 12, extraType: "person",
    minimum: 120, outdoor: "Sí", menuSummary: "Cóctel en el patio, menú de temporada, bodega a escoger y recena de mini hamburguesas.",
    planB: "Carpa aparte", partyLimit: "05:00", providerDj: false, feeDj: 0, providerPhoto: true, feePhoto: 250,
    providerCatering: false, feeCatering: 0, notes: "Espacio precioso y muy amplio. La carpa tiene un coste adicional; pedir presupuesto cerrado.", rating: 4
  },
  {
    id: "fontecruz-los-seises", name: "FONTECRUZ Los Seises", image: "",
    website: "https://www.marriott.com/en-us/hotels/svqtx-los-seises-sevilla-a-tribute-portfolio-hotel/overview/",
    location: "Sevilla, España", status: "Pendiente de visitar",
    distanceKm: 0, distanceMin: 0, exclusive: false, exclusiveKnown: false, rent: 0,
    adultMenu: 0, childMenu: 0, includedHours: 0, extraRate: 0, extraType: "pending",
    minimum: 20, minimumBar: 35, outdoor: "Revisar / Pendiente de confirmar",
    availability: "21/08 · año por confirmar",
    menuSummary: "La pareja indicó elegir entre Menú Alegrías y Menú Mesa. Los platos, bebidas, recena e inclusiones no se han podido verificar en los PDF enlazados. Importe orientativo aportado: 5.460 € para 35 personas (156 €/persona); confirmar qué incluye.",
    planB: "Revisar / Pendiente de confirmar", partyLimit: "",
    providerDj: false, feeDj: 0, providerPhoto: false, feePhoto: 0, providerCatering: false, feeCatering: 0,
    menuOptions: [
      { id: "fontecruz-alegrias", name: "Menú Alegrías", group: "Banquete", role: "base", priceMin: 0, priceMax: 0, selected: false, description: "Nombre aportado. Platos, bebidas, recena e inclusiones pendientes de leer y confirmar en el PDF.", sourceUrl: "https://cdn0.bodas.net/solic/4/8/6/9/7/1-menu-banquete_48697_6b040ed0f004a.pdf" },
      { id: "fontecruz-mesa", name: "Menú Mesa", group: "Banquete", role: "base", priceMin: 0, priceMax: 0, selected: false, description: "Nombre aportado. Platos, bebidas, recena e inclusiones pendientes de leer y confirmar en el PDF.", sourceUrl: "https://cdn0.bodas.net/solic/4/8/6/9/7/1-menu-banquete_48697_6b040ed0f004a.pdf" },
      { id: "fontecruz-sevillanas", name: "Menú Sevillanas", group: "Cóctel", role: "addon", priceMin: 50, priceMax: 50, selected: false, description: "Precio visible: 50 € y duración indicada de 45 minutos a 1 hora. El listado de bocados y lo incluido no se ha podido verificar.", sourceUrl: "https://cdn0.bodas.net/solic/4/8/6/9/7/dossier-cocktail-pdf_48697_6b040ede4406f.pdf" }
    ],
    referenceBudget: 5460, referenceGuests: 35,
    notes: "Disponibilidad indicada para el 21/08 (año por confirmar). Banquete mínimo 20 personas; barra libre mínimo 35. El presupuesto de 5.460 € / 35 personas es una estimación aportada por la pareja, no un precio verificado del hotel. Confirmar precios, exclusividad, Plan B y horario.",
    rating: 3
  },
  {
    id: "hotel-alfonso-xiii", name: "Hotel Alfonso XIII", image: "",
    website: "", location: "Sevilla, España", status: "Pendiente de visitar",
    distanceKm: 0, distanceMin: 0, exclusive: false, exclusiveKnown: false, rent: 0,
    adultMenu: 0, childMenu: 0, includedHours: 0, extraRate: 0, extraType: "pending",
    minimum: 0, minimumBar: 0,
    outdoor: "Revisar / Pendiente de confirmar", availability: "21/08 · año por confirmar",
    menuSummary: "Sin más información aportada; contenido y precio del menú pendientes de confirmar.",
    planB: "Revisar / Pendiente de confirmar", partyLimit: "",
    providerDj: false, feeDj: 0, providerPhoto: false, feePhoto: 0, providerCatering: false, feeCatering: 0,
    notes: "Disponibilidad indicada para el 21/08 (año por confirmar). No hay más información confirmada.",
    rating: 3
  },
  {
    id: "robles-castilleja", name: "Robles Castilleja", image: "",
    website: "", location: "Castilleja, Sevilla · dirección por confirmar", status: "Pendiente de visitar",
    distanceKm: 0, distanceMin: 0, exclusive: false, exclusiveKnown: false, rent: 0,
    adultMenu: 0, childMenu: 0, includedHours: 0, extraRate: 0, extraType: "pending",
    minimum: 0, minimumBar: 0,
    outdoor: "Revisar / Pendiente de confirmar", availability: "21/08 · año por confirmar",
    menuSummary: "Sin más información aportada; contenido y precio del menú pendientes de confirmar.",
    planB: "Revisar / Pendiente de confirmar", partyLimit: "",
    providerDj: false, feeDj: 0, providerPhoto: false, feePhoto: 0, providerCatering: false, feeCatering: 0,
    notes: "Disponibilidad indicada para el 21/08 (año por confirmar). Nota personal recibida: “es muy pesada”; confirmar a qué se refiere.",
    rating: 3
  },
  {
    id: "torre-sevilla", name: "Torre Sevilla", image: "",
    website: "https://www.eurostarstorresevilla.com/", location: "Plaza Alcalde Alfredo Sánchez Monteseirín, 2, Edificio Torre Sevilla, 41092 Sevilla", status: "Pendiente de visitar",
    distanceKm: 0, distanceMin: 0, exclusive: false, exclusiveKnown: false, rent: 4500,
    adultMenu: 0, childMenu: 0, includedHours: 0, extraRate: 0, extraType: "pending",
    minimum: 30, minimumBar: 30,
    minimumSpend: 4000, outdoor: "Revisar / Pendiente de confirmar",
    availability: "21/08/2027",
    menuSummary: "Menús de gala 1–3 (95/100/105 € por persona, IVA incluido), con cóctel de bienvenida de 45 minutos, primer plato, principal a elegir común para todos, postre, bodega y cava. Banquete mínimo 30 personas.",
    planB: "Revisar / Pendiente de confirmar", partyLimit: "",
    providerDj: false, feeDj: 0, providerPhoto: false, feePhoto: 0, providerCatering: false, feeCatering: 0,
    menuOptions: [
      { id: "torre-sevilla-gala-1", name: "Menú de gala 1", group: "Menú de gala", role: "base", unit: "adult", priceMin: 95, priceMax: 95, selected: false, description: "Cóctel: gazpacho de fresa, quesos, tosta de anchoa, tataki de atún, foie, adobo, quiches, langostino al coco, croquetas, risotto y burger. Primero: ensalada templada de pulpo. Principal común a elegir: corvina o carrillera al oloroso. Cheesecake de frutos rojos. Incluye bebidas, café, infusiones y cava. Cóctel 45 min; mínimo 30; IVA incluido.", sourceUrl: "https://www.eurostarstorresevilla.com/" },
      { id: "torre-sevilla-gala-2", name: "Menú de gala 2", group: "Menú de gala", role: "base", unit: "adult", priceMin: 100, priceMax: 100, selected: true, description: "Cóctel: salmorejo con uva, anchoa y sardina, ensaladilla de gambas, ragout, empanada, vol-au-vent de salmón, tortillitas, croquetas de cola de toro, gambón, pita de cordero y empanadilla. Primero: tarantelo de atún rojo. Principal común a elegir: lubina o presa ibérica. Milhoja de chocolate con helado de caramelo. Incluye bebidas, café, infusiones y cava. Cóctel 45 min; mínimo 30; IVA incluido.", sourceUrl: "https://www.eurostarstorresevilla.com/" },
      { id: "torre-sevilla-gala-3", name: "Menú de gala 3", group: "Menú de gala", role: "base", unit: "adult", priceMin: 105, priceMax: 105, selected: false, description: "Cóctel: salmorejo, ensaladilla de pulpo, ragout, empanada, guacamole con salmón, buñuelos, croquetas, gambón y pita de cordero. Primero: crema de carabineros y cigalas. Principal común a elegir: rodaballo o cordero a baja temperatura. Torrija caramelizada con sorbete de mandarina. Incluye bebidas, café, infusiones y cava. Cóctel 45 min; mínimo 30; IVA incluido.", sourceUrl: "https://www.eurostarstorresevilla.com/" },
      { id: "torre-sevilla-jamon", name: "Estación de jamón ibérico", group: "Adicionales", role: "addon", unit: "fixed", priceMin: 715, priceMax: 715, selected: false, description: "Un jamón cortado a la vista, aproximadamente 30–35 platos. IVA incluido. Confirmar con el hotel si cuenta dentro del gasto mínimo de comida y bebida.", sourceUrl: "https://www.eurostarstorresevilla.com/" },
      { id: "torre-sevilla-barra-estandar", name: "Barra libre de copas estándar", group: "Barra libre", role: "addon", unit: "guestHour", priceMin: 17, priceMax: 17, selected: false, description: "17 € por persona y hora, IVA incluido; mínimo 30 personas. Marcas estándar, no premium.", sourceUrl: "https://www.eurostarstorresevilla.com/" },
      { id: "torre-sevilla-barra-vino", name: "Barra libre de cerveza y vino", group: "Barra libre", role: "addon", unit: "guestHour", priceMin: 13, priceMax: 13, selected: false, description: "13 € por persona y hora, IVA incluido; mínimo 30 personas. Vino blanco y tinto y cerveza; no incluye copas largas.", sourceUrl: "https://www.eurostarstorresevilla.com/" }
    ],
    referenceBudget: 8500, referenceGuests: 35,
    notes: "Disponibilidad indicada para el 21/08/2027. Terraza: 4.500 €. Gasto mínimo de comida y bebida: 4.000 € (se calcula como mínimo, no se suma dos veces al menú). Estimación aportada: 8.500 € para 35 personas. Los importes se consideran con IVA incluido; confirmar si la estación de jamón de 715 € cuenta dentro del gasto mínimo. No ofrecen decoración de bodas. Banquete y barra libre mínimo 30 personas. Contacto: sales@eurostarstorresevilla.com · 954 466 022 (ext. 3).",
    rating: 3
  }
];
