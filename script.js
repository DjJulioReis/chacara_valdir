const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const reservationCard = document.querySelector("#reservation-card");
const reservationMessage = document.querySelector("#reservation-message");
const simulateRequestButton = document.querySelector("#simulate-request");
const serviceType = document.querySelector("#service-type");
const serviceFieldsets = document.querySelectorAll("[data-service-fields]");
const tableOptions = document.querySelectorAll("[data-table]");
const publicGalleryFilters = document.querySelectorAll("[data-public-gallery-filter]");
const publicGalleryGrid = document.querySelector("#public-gallery-grid");
let publicGalleryItems = [];
const suiteCheckin = document.querySelector("#suite-checkin");
const suiteCheckout = document.querySelector("#suite-checkout");
const eventCardGrid = document.querySelector("#event-card-grid");
const upcomingEventCardGrid = document.querySelector("#upcoming-event-card-grid");
const upcomingEventsEmpty = document.querySelector("#upcoming-events-empty");
let selectedTable = null;

function localDateString(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function setMinimumDate(input) {
  input.min = localDateString();
}

function formatDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function createEventCard(eventRecord, isPast = false) {
  const article = document.createElement("article");
  article.className = "event-card";

  const link = document.createElement("a");
  link.className = "event-card-link";
  link.href = `evento.html?id=${encodeURIComponent(eventRecord.id)}`;
  link.setAttribute("aria-label", `Ver detalhes do evento ${eventRecord.title}`);

  const imageFrame = document.createElement("div");
  imageFrame.className = "event-card-image";
  const image = document.createElement("img");
  image.src = eventRecord.image;
  image.alt = eventRecord.imageAlt;
  image.loading = "lazy";
  imageFrame.append(image);
  if (isPast) {
    const pastBadge = document.createElement("span");
    pastBadge.className = "event-past-badge";
    pastBadge.textContent = "Edição anterior";
    imageFrame.append(pastBadge);
  }
  if (eventRecord.isDemo) {
    const demoBadge = document.createElement("span");
    demoBadge.className = "event-demo-badge";
    demoBadge.textContent = "DEMONSTRAÇÃO";
    imageFrame.append(demoBadge);
  }

  const content = document.createElement("div");
  content.className = "event-card-content";
  const date = document.createElement("p");
  date.className = "event-card-date";
  date.textContent = formatDate(eventRecord.date);
  const dateNote = document.createElement("p");
  dateNote.className = eventRecord.isDemo ? "event-card-note event-card-demo-note" : "event-card-note";
  dateNote.textContent = eventRecord.isDemo
    ? "DEMONSTRAÇÃO · nome, data e valores fictícios."
    : eventRecord.dateNote || "";
  const organizerType = document.createElement("span");
  organizerType.className = `event-organizer-tag event-organizer-${eventRecord.organizerType}`;
  organizerType.textContent = eventRecord.organizerType === "third-party" ? "Evento de terceiro" : "Evento da chácara";
  const title = document.createElement("h3");
  title.textContent = eventRecord.title;
  const organizer = document.createElement("p");
  organizer.className = "event-card-organizer";
  organizer.textContent = `Organização: ${eventRecord.organizerName}`;
  const summary = document.createElement("p");
  summary.className = "event-card-summary";
  summary.textContent = eventRecord.description;
  const details = document.createElement("span");
  details.className = "event-card-details";
  details.textContent = "Ver detalhes, valores e opções";
  content.append(date);
  if (dateNote.textContent) content.append(dateNote);
  content.append(organizerType, title, organizer, summary);

  if (eventRecord.prices.length) {
    const price = document.createElement("p");
    price.className = eventRecord.isDemo ? "event-card-price event-card-demo-note" : "event-card-price";
    const listedPrices = eventRecord.prices
      .map((item) => `${item.label}: ${item.value}`)
      .join(" · ");
    price.textContent = eventRecord.isDemo ? `DEMONSTRAÇÃO · ${listedPrices}` : `Valores informativos: ${listedPrices}`;
    content.append(price);
  }

  content.append(details);

  link.append(imageFrame, content);
  article.append(link);
  return article;
}

function renderPublicEventCards() {
  const today = localDateString();
  const publishedEvents = window.chacaraEvents.filter((eventRecord) => eventRecord.published);
  const upcomingEvents = publishedEvents
    .filter((eventRecord) => eventRecord.date >= today)
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(0, 4);
  const pastEvents = publishedEvents
    .filter((eventRecord) => eventRecord.date < today)
    .sort((first, second) => second.date.localeCompare(first.date));

  upcomingEventCardGrid.replaceChildren(...upcomingEvents.map((eventRecord) => createEventCard(eventRecord)));
  eventCardGrid.replaceChildren(...pastEvents.map((eventRecord) => createEventCard(eventRecord, true)));
  upcomingEventCardGrid.hidden = upcomingEvents.length === 0;
  upcomingEventsEmpty.hidden = upcomingEvents.length > 0;
}

function createPublicGalleryCard(item) {
  const card = document.createElement("figure");
  card.className = "public-gallery-card";
  card.dataset.publicGalleryItem = item.mediaType === "video" ? "video" : "photo";

  const imageFrame = document.createElement("div");
  imageFrame.className = item.mediaType === "video"
    ? "public-gallery-image public-gallery-video"
    : "public-gallery-image";
  const image = document.createElement("img");
  image.src = item.image;
  image.alt = item.imageAlt;
  image.loading = "lazy";
  imageFrame.append(image);

  if (item.mediaType === "video") {
    const play = document.createElement("span");
    play.className = "public-video-play";
    play.setAttribute("aria-hidden", "true");
    play.textContent = "▶";
    imageFrame.append(play);
  }

  const label = document.createElement("span");
  label.className = "public-media-label";
  label.textContent = item.mediaType === "video" ? "Vídeo · exemplo" : "Foto · ilustração";
  imageFrame.append(label);

  const caption = document.createElement("figcaption");
  const title = document.createElement("strong");
  title.textContent = item.title;
  const description = document.createElement("small");
  description.textContent = item.description;
  caption.append(title, description);

  const eventRecord = window.chacaraEvents.find((event) => event.id === item.eventId && event.published);
  if (eventRecord) {
    const eventLink = document.createElement("a");
    eventLink.className = "public-gallery-related-link";
    eventLink.href = `evento.html?id=${encodeURIComponent(eventRecord.id)}`;
    eventLink.textContent = `Ver evento relacionado: ${eventRecord.title}`;
    caption.append(eventLink);
  }

  card.append(imageFrame, caption);
  return card;
}

function renderPublicGallery() {
  publicGalleryGrid.replaceChildren(...window.chacaraGalleryItems
    .filter((item) => item.published)
    .map(createPublicGalleryCard));
  publicGalleryItems = publicGalleryGrid.querySelectorAll("[data-public-gallery-item]");
}

function activeServiceFields(service) {
  return service.startsWith("pesque-") ? "fishing" : service;
}

function updateServiceFields() {
  const activeFields = activeServiceFields(serviceType.value);

  suiteCheckout.setCustomValidity("");
  serviceFieldsets.forEach((fieldset) => {
    const isActive = fieldset.dataset.serviceFields === activeFields;
    fieldset.hidden = !isActive;
    fieldset.disabled = !isActive;
  });
  reservationMessage.textContent = "";
}

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  primaryNav.classList.toggle("is-open", !isExpanded);
});

primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
    menuToggle.focus();
  }
});

simulateRequestButton.addEventListener("click", () => {
  suiteCheckout.setCustomValidity("");
  const activeInputs = reservationCard.querySelectorAll("input:not(:disabled), select:not(:disabled)");
  for (const input of activeInputs) {
    if (!input.reportValidity()) return;
  }

  const service = serviceType.value;
  let summary;

  if (service === "table") {
    if (!selectedTable) {
      reservationMessage.textContent = "Escolha uma mesa no mapa demonstrativo para continuar.";
      tableOptions[0].focus();
      return;
    }

    const meal = document.querySelector("#table-period").selectedOptions[0].textContent;
    summary = `mesa ${selectedTable}, ${document.querySelector("#table-guests").value} pessoa(s), ${meal.toLowerCase()}, data ${formatDate(document.querySelector("#table-date").value)}`;
  } else if (service.startsWith("pesque-")) {
    const serviceLabel = service === "pesque-solte" ? "pesque-solte" : "pesque-pague";
    summary = `${serviceLabel}, ${document.querySelector("#fishing-guests").value} pessoa(s), data ${formatDate(document.querySelector("#fishing-date").value)}`;
  } else if (service === "suite") {
    if (suiteCheckout.value <= suiteCheckin.value) {
      suiteCheckout.setCustomValidity("Escolha um check-out posterior ao check-in.");
      suiteCheckout.reportValidity();
      return;
    }
    summary = `hospedagem para ${document.querySelector("#suite-guests").value} pessoa(s), check-in ${formatDate(suiteCheckin.value)} e check-out ${formatDate(suiteCheckout.value)}`;
  } else {
    summary = `locação para "${document.querySelector("#event-kind").value}", cerca de ${document.querySelector("#event-guests").value} pessoa(s), data ${formatDate(document.querySelector("#event-date").value)}`;
  }

  reservationMessage.textContent = `Protótipo: resumo de ${summary}. Nenhuma solicitação foi enviada ou salva; preço, regras e disponibilidade não foram consultados.`;
});

serviceType.addEventListener("change", updateServiceFields);

renderPublicGallery();

publicGalleryFilters.forEach((button) => {
  button.addEventListener("click", () => {
    publicGalleryFilters.forEach((filter) => {
      const isActive = filter === button;
      filter.classList.toggle("active", isActive);
      filter.setAttribute("aria-pressed", String(isActive));
    });

    publicGalleryItems.forEach((item) => {
      item.hidden = button.dataset.publicGalleryFilter !== "all"
        && item.dataset.publicGalleryItem !== button.dataset.publicGalleryFilter;
    });
  });
});

tableOptions.forEach((button) => {
  button.addEventListener("click", () => {
    selectedTable = button.dataset.table;
    tableOptions.forEach((option) => {
      option.setAttribute("aria-pressed", String(option === button));
    });
    reservationMessage.textContent = `Mesa demonstrativa ${selectedTable} selecionada. Isso não reserva a mesa.`;
  });
});

suiteCheckin.addEventListener("change", () => {
  suiteCheckout.setCustomValidity("");
  if (!suiteCheckin.value) return;

  const nextDay = new Date(`${suiteCheckin.value}T12:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const minimumCheckout = new Date(nextDay.getTime() - nextDay.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
  suiteCheckout.min = minimumCheckout;

  if (suiteCheckout.value && suiteCheckout.value < minimumCheckout) {
    suiteCheckout.value = minimumCheckout;
  }
});

suiteCheckout.addEventListener("input", () => suiteCheckout.setCustomValidity(""));

document.querySelectorAll(".request-card input[type='date']").forEach(setMinimumDate);
document.querySelector("#current-year").textContent = String(new Date().getFullYear());
updateServiceFields();
renderPublicEventCards();
