const eventId = new URLSearchParams(window.location.search).get("id");
const eventRecord = window.chacaraEvents.find((event) => event.id === eventId && event.published);
const eventDetail = document.querySelector("#event-detail");
const notFound = document.querySelector("#event-not-found");
const eventHistoryNotice = document.querySelector("#event-history-notice");
const eventDemoNotice = document.querySelector("#event-demo-notice");

function localDateString() {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function createDetailRow(title, description, value = "") {
  const row = document.createElement("article");
  row.className = "event-detail-row";
  const heading = document.createElement("h3");
  heading.textContent = title;
  row.append(heading);

  if (value) {
    const amount = document.createElement("strong");
    amount.textContent = value;
    row.append(amount);
  }

  if (description) {
    const copy = document.createElement("p");
    copy.textContent = description;
    row.append(copy);
  }
  return row;
}

function renderDetails(target, items, getValues, emptyText) {
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "event-detail-empty";
    empty.textContent = emptyText;
    target.append(empty);
    return;
  }

  target.replaceChildren(...items.map((item) => createDetailRow(...getValues(item))));
}

function renderTables(target, items, emptyText) {
  renderDetails(target, items, (item) => [item.label, item.description], emptyText);
}

function createSeatMapLegendItem(colorClass, label) {
  const item = document.createElement("span");
  item.className = "seat-map-legend-item";
  const swatch = document.createElement("span");
  swatch.className = `seat-map-swatch ${colorClass}`;
  swatch.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = label;
  item.append(swatch, text);
  return item;
}

function renderSeatMap(event, isPastEvent) {
  const map = document.querySelector("#event-seat-map");
  const freeNote = document.querySelector("#event-seat-free-note");
  const requestDialog = document.querySelector("#seat-request-dialog");
  const requestFeedback = document.querySelector("#seat-request-feedback");
  const isPaid = event.admissionType !== "free";
  if (requestDialog.open) {
    requestDialog.onclose = null;
    requestDialog.close();
  }
  requestFeedback.textContent = "";
  if (isPastEvent) {
    map.hidden = true;
    freeNote.hidden = true;
    document.querySelector("#event-tables").replaceChildren();
    return;
  }

  map.hidden = !isPaid;
  freeNote.hidden = isPaid;
  if (!isPaid) return;

  const seatTypes = (event.seatTypes || []).filter(
    (type) => type.label && Number(type.capacity) > 0 && Number(type.count) > 0,
  );
  const totalSeats = seatTypes.reduce((sum, type) => sum + Number(type.count), 0);
  const empty = document.querySelector("#seat-map-empty");
  const legend = document.querySelector("#seat-map-legend");
  const floorPlan = map.querySelector(".seat-map");
  empty.hidden = totalSeats > 0;
  legend.hidden = totalSeats === 0;
  floorPlan.hidden = totalSeats === 0;
  if (!totalSeats) return;

  const colorClasses = {
    blue: "seat-map-blue",
    green: "seat-map-green",
    gold: "seat-map-gold",
  };
  legend.replaceChildren(
    ...seatTypes.map((type) =>
      createSeatMapLegendItem(
        colorClasses[type.color] || colorClasses.blue,
        `${type.label} · ${type.count}`,
      ),
    ),
    createSeatMapLegendItem("seat-map-selected-swatch", "Selecionada"),
  );

  const zones = [
    document.querySelector("#seat-map-left-tables"),
    document.querySelector("#seat-map-right-tables"),
    document.querySelector("#seat-map-bottom-tables"),
  ];
  zones.forEach((zone) => zone.replaceChildren());
  const tableButtons = [];
  let number = 0;
  seatTypes.forEach((type) => {
    const colorClass = colorClasses[type.color] || colorClasses.blue;
    for (let index = 0; index < Number(type.count); index += 1) {
      number += 1;
      const zoneIndex = number <= 20 ? 0 : number <= 36 ? 1 : 2;
      const button = document.createElement("button");
      const displayNumber = String(number).padStart(2, "0");
      button.type = "button";
      button.className = `seat-map-table ${colorClass}`;
      button.dataset.seatId = `${type.id || "mesa"}-${index + 1}`;
      button.dataset.seatLabel = type.label;
      button.dataset.seatCapacity = String(type.capacity);
      button.dataset.seatValue = type.value || "";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute(
        "aria-label",
        `Mesa ${displayNumber}, ${type.label}, ${type.capacity} lugares. ${type.value ? `Valor demonstrativo a validar: ${type.value}.` : "Valor não informado."} Seleção de demonstração; disponibilidade real não consultada.`,
      );
      button.textContent = displayNumber;
      zones[zoneIndex].append(button);
      tableButtons.push(button);
    }
  });

  const feedback = document.querySelector("#event-seat-map-feedback");
  const requestTable = document.querySelector("#seat-request-table");
  const requestValue = document.querySelector("#seat-request-value");
  const requestButton = document.querySelector("#seat-request-demo");
  const closeButton = document.querySelector("#seat-request-close");
  const changeButton = document.querySelector("#seat-request-change");
  let selectedSeatButton = null;
  feedback.textContent = "Nenhuma mesa selecionada.";
  requestDialog.onclose = () => {
    if (selectedSeatButton) {
      feedback.textContent =
        `Mesa ${selectedSeatButton.textContent} continua marcada no mapa; disponibilidade não verificada.`;
      selectedSeatButton.focus();
    }
  };
  requestButton.onclick = () => {
    requestFeedback.textContent =
      "Protótipo: nenhum pedido foi enviado ou registrado, e nenhuma reserva foi confirmada.";
  };
  changeButton.onclick = () => {
    requestDialog.close("change");
    selectedSeatButton?.focus();
  };
  closeButton.onclick = () => {
    requestDialog.close("close");
    selectedSeatButton?.focus();
  };
  tableButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (selectedSeatButton === button) {
        selectedSeatButton = null;
        button.setAttribute("aria-pressed", "false");
        requestFeedback.textContent = "";
        feedback.textContent = "Nenhuma mesa selecionada.";
        return;
      }
      selectedSeatButton?.setAttribute("aria-pressed", "false");
      selectedSeatButton = button;
      button.setAttribute("aria-pressed", "true");
      requestTable.textContent =
        `Mesa ${button.textContent} · ${button.dataset.seatLabel} · ${button.dataset.seatCapacity} lugares`;
      requestValue.textContent = button.dataset.seatValue
        ? `Valor demonstrativo a validar: ${button.dataset.seatValue}.`
        : "Valor não informado para esta mesa; confirme com a organização.";
      requestFeedback.textContent = "";
      feedback.textContent =
        `Mesa ${button.textContent} selecionada apenas nesta prévia; disponibilidade não verificada.`;
      if (!requestDialog.open) requestDialog.showModal();
      closeButton.focus();
    });
  });
}

function createRelatedMediaCard(item) {
  const card = document.createElement("figure");
  card.className = "public-gallery-card";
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
  label.textContent = item.isDemo
    ? `${item.mediaType === "video" ? "Vídeo" : "Foto"} · demonstração`
    : item.mediaType === "video" ? "Vídeo" : "Foto";
  imageFrame.append(label);

  const caption = document.createElement("figcaption");
  const title = document.createElement("strong");
  title.textContent = item.title;
  const description = document.createElement("small");
  description.textContent = item.description;
  caption.append(title, description);
  card.append(imageFrame, caption);
  return card;
}

function renderRelatedGallery(event, isPastEvent) {
  const section = document.querySelector("#event-related-gallery");
  if (!isPastEvent) return;

  const relatedItems = window.chacaraGalleryItems.filter(
    (item) => item.published && item.eventId === event.id,
  );
  const grid = document.querySelector("#event-related-gallery-grid");
  grid.replaceChildren(...relatedItems.map(createRelatedMediaCard));
  document.querySelector("#event-related-gallery-empty").hidden = relatedItems.length > 0;
  section.hidden = false;
}

if (!eventRecord) {
  notFound.hidden = false;
} else {
  const eventDate = new Date(`${eventRecord.date}T12:00:00`);
  const isPastEvent = eventRecord.date < localDateString();
  const isDemoEvent = Boolean(eventRecord.isDemo);
  const dateLabel = eventDate.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  document.title = `${eventRecord.title} — Chácara do Valdir`;
  eventHistoryNotice.hidden = !isPastEvent;
  eventDemoNotice.hidden = !isDemoEvent;
  document.querySelector("#event-demo-badge").hidden = !isDemoEvent;
  document.querySelector("#event-prices-eyebrow").textContent = isDemoEvent
    ? "VALORES FICTÍCIOS · DEMONSTRAÇÃO"
    : isPastEvent
      ? "VALORES DO CARTAZ HISTÓRICO"
      : "VALORES INFORMATIVOS DO CARTAZ";
  document.querySelector("#event-meals-eyebrow").textContent = isDemoEvent
    ? "REFEIÇÕES · DEMONSTRAÇÃO"
    : isPastEvent
      ? "CARDÁPIO DE REFERÊNCIA"
      : "REFEIÇÕES DO EVENTO";
  document.querySelector("#event-tables-eyebrow").textContent = isDemoEvent
    ? "MESAS · DEMONSTRAÇÃO"
    : isPastEvent
      ? "OPÇÕES DO MATERIAL DE REFERÊNCIA"
      : "OPÇÕES DE MESA DO EVENTO";
  document.querySelector("#event-image").src = eventRecord.image;
  document.querySelector("#event-image").alt = eventRecord.imageAlt;
  document.querySelector("#event-title").textContent = eventRecord.title;
  document.querySelector("#event-date").textContent = isPastEvent ? `Edição anterior · ${dateLabel}` : dateLabel;
  const dateNote = document.querySelector("#event-date-note");
  dateNote.textContent = eventRecord.dateNote || "";
  dateNote.hidden = !eventRecord.dateNote;
  document.querySelector("#event-organizer").textContent = `Organização: ${eventRecord.organizerName}`;
  document.querySelector("#event-description").textContent = eventRecord.description;
  const eventContact = document.querySelector("#event-specific-contact");
  if (eventRecord.contactPhone) {
    const phoneDigits = eventRecord.contactPhone.replace(/\D/g, "");
    const whatsappNumber = phoneDigits.startsWith("55") ? phoneDigits : `55${phoneDigits}`;
    const contactLink = document.querySelector("#event-contact-link");
    contactLink.href = `https://wa.me/${whatsappNumber}`;
    contactLink.textContent = eventRecord.contactPhone;
    contactLink.setAttribute(
      "aria-label",
      `Falar com a equipe deste evento pelo WhatsApp: ${eventRecord.contactPhone}`,
    );
    eventContact.hidden = false;
  }
  const organizerType = document.querySelector("#event-organizer-type");
  organizerType.textContent = eventRecord.organizerType === "third-party"
    ? "Evento de terceiro"
    : "Evento da chácara";
  organizerType.classList.add(`event-organizer-${eventRecord.organizerType}`);

  renderDetails(
    document.querySelector("#event-schedule"),
    eventRecord.schedule,
    (item) => [item.time, item.description],
    isDemoEvent ? "Nenhuma programação fictícia foi cadastrada para este exemplo." : "A programação não foi detalhada no cartaz de referência.",
  );
  renderDetails(
    document.querySelector("#event-meals"),
    eventRecord.meals,
    (item) => [item.name, item.description],
    isDemoEvent ? "Nenhuma refeição fictícia foi cadastrada para este exemplo." : "O cartaz de referência não informa refeições para esta edição.",
  );
  renderDetails(
    document.querySelector("#event-prices"),
    eventRecord.prices,
    (item) => [item.label, item.description, item.value],
    isDemoEvent ? "Nenhum valor fictício foi cadastrado para este exemplo." : "O cartaz de referência não informa valores para esta edição.",
  );
  const seatPanel = document.querySelector(".event-seat-map-panel");
  seatPanel.hidden = isPastEvent;
  if (!isPastEvent) {
    renderTables(
      document.querySelector("#event-tables"),
      eventRecord.tables,
      isDemoEvent
        ? "Nenhuma opção de mesa fictícia foi cadastrada para este exemplo."
        : "O cartaz de referência não informa opções de mesa para esta edição.",
    );
  }
  renderSeatMap(eventRecord, isPastEvent);
  renderRelatedGallery(eventRecord, isPastEvent);
  eventDetail.hidden = false;
}
