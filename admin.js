const loginPreview = document.querySelector("#login-preview");
const dashboard = document.querySelector("#admin-dashboard");
const mediaGrid = document.querySelector("#media-grid");
const mediaPicker = document.querySelector("#media-picker");
const uploadFeedback = document.querySelector("#upload-feedback");
const mediaCount = document.querySelector("#media-count");
const publishedCount = document.querySelector("#published-count");
const galleryCount = document.querySelector("#gallery-count");
const mediaFilterButtons = document.querySelectorAll("[data-filter]");
const mediaEditor = document.querySelector("#media-editor");
const mediaTitleInput = document.querySelector("#media-title");
const mediaDescriptionInput = document.querySelector("#media-description");
const mediaEventPicker = document.querySelector("#media-event");
const mediaEditorFeedback = document.querySelector("#media-editor-feedback");
let activeFilter = "all";
let adminGalleryItems = window.chacaraGalleryItems.map((item) => ({ ...item }));
let currentAdminMediaId = null;
const eventRecordPicker = document.querySelector("#event-record-picker");
const eventImagePicker = document.querySelector("#admin-event-image");
const eventImageFeedback = document.querySelector("#event-image-feedback");
const eventEditorFeedback = document.querySelector("#event-editor-feedback");
const removeDemoEventButton = document.querySelector("#remove-demo-event");
const seatTypeContainer = document.querySelector("#admin-seat-types");
const seatTypeEditorFeedback = document.querySelector("#seat-type-editor-feedback");
const admissionTypePicker = document.querySelector("#admin-event-admission");
let adminEventRecords = window.chacaraEvents.map((event) => ({
  ...event,
  schedule: event.schedule.map((item) => ({ ...item })),
  prices: event.prices.map((item) => ({ ...item })),
  meals: event.meals.map((item) => ({ ...item })),
  tables: event.tables.map((item) => ({ ...item })),
  seatTypes: (event.seatTypes || window.chacaraDefaultSeatTypes).map((seatType) => ({ ...seatType })),
}));
let currentAdminEventId = null;
let currentAdminImage = "";
let temporaryEventImage = "";

const seatTypeColorOptions = [
  { value: "blue", label: "Azul" },
  { value: "green", label: "Verde" },
  { value: "gold", label: "Dourado" },
];

function createSeatTypeField(row, key, labelText, inputType, value) {
  const wrapper = document.createElement("label");
  wrapper.className = "seat-type-field";
  wrapper.dataset.seatFieldWrapper = key;
  wrapper.textContent = labelText;
  const input = document.createElement(inputType === "select" ? "select" : "input");
  input.dataset.seatField = key;
  input.setAttribute("aria-label", labelText);

  if (inputType === "select") {
    seatTypeColorOptions.forEach((optionData) => {
      const option = document.createElement("option");
      option.value = optionData.value;
      option.textContent = optionData.label;
      input.append(option);
    });
    input.value = value;
  } else {
    input.type = inputType;
    input.value = String(value);
    input.required = key !== "value";
    if (inputType === "number") {
      input.min = key === "count" ? "0" : "1";
      input.max = key === "count" ? "200" : "100";
      input.step = "1";
    } else {
      input.maxLength = key === "value" ? 60 : 80;
      if (key === "value") input.placeholder = "Opcional · valor a validar";
    }
  }

  wrapper.append(input);
  row.append(wrapper);
}

function createSeatTypeEditorRow(seatType, index) {
  const row = document.createElement("div");
  row.className = "seat-type-row";
  row.dataset.seatType = "";
  row.dataset.seatTypeId = seatType.id || `seat-type-${Date.now()}-${index}`;
  createSeatTypeField(row, "label", "Tipo de mesa", "text", seatType.label || "");
  createSeatTypeField(row, "capacity", "Lugares", "number", seatType.capacity || 4);
  createSeatTypeField(row, "count", "Quantidade", "number", seatType.count ?? 0);
  createSeatTypeField(row, "color", "Cor", "select", seatType.color || "blue");
  createSeatTypeField(row, "value", "Valor (opcional)", "text", seatType.value || "");

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "seat-type-remove";
  remove.dataset.removeSeatType = "";
  remove.setAttribute("aria-label", `Remover tipo de mesa ${index + 1}`);
  remove.textContent = "Remover";
  row.append(remove);
  return row;
}

function renderSeatTypeEditor(seatTypes) {
  seatTypeContainer.replaceChildren(...seatTypes.map(createSeatTypeEditorRow));
  seatTypeEditorFeedback.textContent = "";
}

function readSeatTypesFromEditor(validate = false) {
  const rows = [...seatTypeContainer.querySelectorAll("[data-seat-type]")];
  if (validate && rows.length === 0) {
    seatTypeEditorFeedback.textContent = "Adicione ao menos um tipo de mesa para manter a configuração do evento.";
    return null;
  }

  const seatTypes = [];
  for (const row of rows) {
    const label = row.querySelector('[data-seat-field="label"]');
    const capacity = row.querySelector('[data-seat-field="capacity"]');
    const count = row.querySelector('[data-seat-field="count"]');
    if (validate && !label.reportValidity()) return null;
    if (validate && !capacity.reportValidity()) return null;
    if (validate && !count.reportValidity()) return null;
    seatTypes.push({
      id: row.dataset.seatTypeId,
      label: label.value.trim(),
      capacity: Number(capacity.value),
      count: Number(count.value),
      color: row.querySelector('[data-seat-field="color"]').value,
      value: row.querySelector('[data-seat-field="value"]').value.trim(),
    });
  }
  return seatTypes;
}

function formatSeatTypeSummary(seatTypes) {
  const total = seatTypes.reduce((sum, type) => sum + (Number(type.count) || 0), 0);
  const types = seatTypes
    .filter((type) => type.label)
    .map((type) => `${type.label}: ${type.count}${type.value ? ` · ${type.value} (a validar)` : ""}`)
    .join(" · ");
  return `${total} posições demonstrativas${types ? ` · ${types}` : ""}`;
}

function refreshMediaSummary() {
  const cards = [...mediaGrid.querySelectorAll("[data-media-card]")];
  const published = cards.filter((card) => card.dataset.status === "published").length;

  mediaCount.textContent = String(cards.length);
  publishedCount.textContent = String(published);
  galleryCount.textContent = `${cards.length} ${cards.length === 1 ? "item demonstrativo" : "itens demonstrativos"}`;
}

function applyMediaFilter() {
  mediaGrid.querySelectorAll("[data-media-card]").forEach((card) => {
    card.hidden = activeFilter !== "all" && card.dataset.kind !== activeFilter;
  });
}

function updateMediaCard(card) {
  const isPublished = card.dataset.status === "published";
  const media = adminGalleryItems.find((item) => item.id === card.dataset.mediaId);
  const status = card.querySelector(".media-status");
  const toggle = card.querySelector("[data-toggle-publication]");

  if (media) media.published = isPublished;
  status.textContent = isPublished ? "Publicado · exemplo" : "Rascunho · exemplo";
  toggle.textContent = isPublished ? "Despublicar" : "Publicar";
  refreshMediaSummary();
}

function createMediaCard(item) {
  const card = document.createElement("article");
  card.className = "media-card";
  card.dataset.mediaCard = "";
  card.dataset.mediaId = item.id;
  card.dataset.kind = item.mediaType === "video" ? "video" : "image";
  card.dataset.status = item.published ? "published" : "draft";

  const preview = document.createElement("div");
  preview.className = item.mediaType === "video" ? "media-preview media-video-preview" : "media-preview";
  const media = document.createElement(item.localUpload && item.mediaType === "video" ? "video" : "img");
  media.src = item.image;
  if (media.tagName === "VIDEO") {
    media.controls = true;
    media.preload = "metadata";
    media.setAttribute("aria-label", `Prévia local: ${item.title}`);
  } else {
    media.alt = item.imageAlt || `Prévia da imagem: ${item.title}`;
  }

  const kindLabel = document.createElement("span");
  kindLabel.className = "media-kind";
  kindLabel.textContent = item.localUpload
    ? `${item.mediaType === "video" ? "VÍDEO" : "FOTO"} · PRÉVIA LOCAL`
    : `${item.mediaType === "video" ? "VÍDEO · EXEMPLO" : "FOTO · ILUSTRAÇÃO"}`;
  if (item.mediaType === "video" && !item.localUpload) {
    const play = document.createElement("span");
    play.className = "video-play";
    play.setAttribute("aria-hidden", "true");
    play.textContent = "▶";
    preview.append(media, play, kindLabel);
  } else {
    preview.append(media, kindLabel);
  }

  const content = document.createElement("div");
  content.className = "media-card-body";
  const titleRow = document.createElement("div");
  titleRow.className = "media-title-row";
  const title = document.createElement("h3");
  title.textContent = item.title;
  const status = document.createElement("span");
  status.className = "media-status";
  status.textContent = item.published ? "Publicado · exemplo" : "Rascunho · exemplo";
  titleRow.append(title, status);

  const description = document.createElement("p");
  description.className = "media-description";
  description.textContent = item.description || "Sem descrição.";
  const eventAssociation = document.createElement("p");
  eventAssociation.className = "media-event-association";
  const linkedEvent = window.chacaraEvents.find((event) => event.id === item.eventId && event.published);
  eventAssociation.textContent = linkedEvent
    ? `Evento relacionado: ${linkedEvent.title}`
    : "Galeria geral · sem evento associado";
  const actions = document.createElement("div");
  actions.className = "media-card-actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "media-action";
  edit.dataset.editMedia = "";
  edit.textContent = "Editar";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "media-action";
  toggle.dataset.togglePublication = "";
  toggle.textContent = item.published ? "Despublicar" : "Publicar";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "media-action media-action-muted";
  remove.dataset.removeMedia = "";
  remove.textContent = "Remover";
  actions.append(edit, toggle, remove);
  content.append(titleRow, description, eventAssociation, actions);
  card.append(preview, content);

  return card;
}

function renderMediaGrid() {
  mediaGrid.replaceChildren(...adminGalleryItems.map(createMediaCard));
  applyMediaFilter();
  refreshMediaSummary();
}

function createMediaRecord(file, index) {
  const mediaType = file.type.startsWith("video/") ? "video" : "photo";
  return {
    id: `local-upload-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    title: file.name,
    description: "Arquivo local de demonstração; não foi enviado nem salvo.",
    image: URL.createObjectURL(file),
    imageAlt: `Prévia local: ${file.name}`,
    mediaType,
    eventId: "",
    isDemo: true,
    published: false,
    localUpload: true,
  };
}

function handleFiles(files) {
  const errors = [];
  const validItems = [];
  const maxImageBytes = 15 * 1_000_000;
  const maxVideoBytes = 100 * 1_000_000;
  const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]);

  [...files].forEach((file, index) => {
    const isImage = file.type.startsWith("image/");
    const limit = isImage ? maxImageBytes : maxVideoBytes;

    if (!allowedTypes.has(file.type)) {
      errors.push(`${file.name}: formato não aceito.`);
    } else if (file.size > limit) {
      errors.push(`${file.name}: excede o limite demonstrativo.`);
    } else {
      validItems.push(createMediaRecord(file, index));
    }
  });

  adminGalleryItems.unshift(...validItems);
  renderMediaGrid();
  if (validItems.length) selectMediaForEditing(validItems[0]);
  uploadFeedback.textContent = errors.length
    ? errors.join(" ")
    : validItems.length
      ? `${validItems.length} prévia(s) local(is) adicionada(s). Nada foi enviado ou salvo.`
      : "";
}

function formatAdminEventDate(value) {
  if (!value) return "Data não definida";
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function localAdminDateString() {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function fillGalleryEventPicker() {
  const generalGalleryOption = document.createElement("option");
  generalGalleryOption.value = "";
  generalGalleryOption.textContent = "Galeria geral, sem evento vinculado";
  const pastEvents = window.chacaraEvents
    .filter((event) => event.published && event.date < localAdminDateString())
    .sort((first, second) => second.date.localeCompare(first.date));
  const eventOptions = pastEvents.map((event) => {
    const option = document.createElement("option");
    option.value = event.id;
    option.textContent = `${event.title} · ${formatAdminEventDate(event.date)}`;
    return option;
  });
  mediaEventPicker.replaceChildren(generalGalleryOption, ...eventOptions);
}

function selectMediaForEditing(item) {
  currentAdminMediaId = item.id;
  mediaTitleInput.value = item.title;
  mediaDescriptionInput.value = item.description || "";
  mediaEventPicker.value = item.eventId || "";
  mediaEditorFeedback.textContent = "";
  mediaEditor.hidden = false;
}

function closeMediaEditor() {
  currentAdminMediaId = null;
  mediaTitleInput.value = "";
  mediaDescriptionInput.value = "";
  mediaEventPicker.value = "";
  mediaEditorFeedback.textContent = "";
  mediaEditor.hidden = true;
}

function saveMediaEdit() {
  const item = adminGalleryItems.find((media) => media.id === currentAdminMediaId);
  if (!item || !mediaTitleInput.reportValidity()) return;

  item.title = mediaTitleInput.value.trim();
  item.description = mediaDescriptionInput.value.trim();
  item.eventId = mediaEventPicker.value;
  renderMediaGrid();
  selectMediaForEditing(item);
  mediaEditorFeedback.textContent = "Associação atualizada somente nesta prévia local.";
}

function eventLines(items, fields) {
  return items.map((item) => fields.map((field) => item[field]).filter(Boolean).join(" — ")).join("\n");
}

function setEventEditorFields(event) {
  document.querySelector("#admin-event-title").value = event.title;
  document.querySelector("#admin-organizer-type").value = event.organizerType;
  document.querySelector("#admin-organizer-name").value = event.organizerName;
  document.querySelector("#admin-event-date").value = event.date;
  document.querySelector("#admin-event-date-note").value = event.dateNote || "";
  document.querySelector("#admin-event-contact-phone").value = event.contactPhone || "";
  document.querySelector("#admin-event-description").value = event.description;
  document.querySelector("#admin-event-schedule").value = eventLines(event.schedule, ["time", "description"]);
  document.querySelector("#admin-event-prices").value = eventLines(event.prices, ["label", "value", "description"]);
  document.querySelector("#admin-event-meals").value = eventLines(event.meals, ["name", "description"]);
  document.querySelector("#admin-event-tables").value = eventLines(event.tables, ["label", "description"]);
  admissionTypePicker.value = event.admissionType || "paid";
  renderSeatTypeEditor(event.seatTypes || window.chacaraDefaultSeatTypes);
  document.querySelector("#admin-event-published").checked = event.published;
  currentAdminImage = event.image;
  eventImagePicker.value = "";
  eventImageFeedback.textContent = "";
  renderEventAdminPreview();
}

function resetEventEditor() {
  if (temporaryEventImage) URL.revokeObjectURL(temporaryEventImage);
  temporaryEventImage = "";
  currentAdminEventId = null;
  currentAdminImage = "assets/chacara.svg";
  eventRecordPicker.value = "__new__";
  document.querySelector("#admin-event-title").value = "";
  document.querySelector("#admin-organizer-type").value = "house";
  document.querySelector("#admin-organizer-name").value = "";
  document.querySelector("#admin-event-date").value = "";
  document.querySelector("#admin-event-date-note").value = "";
  document.querySelector("#admin-event-contact-phone").value = "";
  document.querySelector("#admin-event-description").value = "";
  document.querySelector("#admin-event-schedule").value = "";
  document.querySelector("#admin-event-prices").value = "";
  document.querySelector("#admin-event-meals").value = "";
  document.querySelector("#admin-event-tables").value = "";
  admissionTypePicker.value = "paid";
  renderSeatTypeEditor(window.chacaraDefaultSeatTypes.map((seatType) => ({ ...seatType })));
  document.querySelector("#admin-event-published").checked = false;
  eventImagePicker.value = "";
  eventImageFeedback.textContent = "Nenhuma imagem selecionada; a ilustração é apenas um espaço reservado.";
  eventEditorFeedback.textContent = "";
  renderEventAdminPreview();
}

function updateDemoRemovalButton() {
  const event = adminEventRecords.find((record) => record.id === currentAdminEventId);
  removeDemoEventButton.disabled = !event || !event.isDemo;
}

function renderEventAdminPreview() {
  const title = document.querySelector("#admin-event-title").value.trim() || "Nome do evento";
  const organizerType = document.querySelector("#admin-organizer-type").value;
  const organizerName = document.querySelector("#admin-organizer-name").value.trim() || "Organizador a definir";
  const published = document.querySelector("#admin-event-published").checked;
  const selectedEvent = adminEventRecords.find((event) => event.id === currentAdminEventId);
  const isDemo = selectedEvent ? Boolean(selectedEvent.isDemo) : true;

  document.querySelector("#event-admin-preview-title").textContent = title;
  document.querySelector("#event-admin-preview-date").textContent = formatAdminEventDate(
    document.querySelector("#admin-event-date").value,
  );
  const dateNote = document.querySelector("#admin-event-date-note").value.trim();
  const previewDateNote = document.querySelector("#event-admin-preview-date-note");
  previewDateNote.textContent = dateNote;
  previewDateNote.hidden = !dateNote;
  document.querySelector("#event-admin-preview-organizer").textContent =
    `${organizerType === "third-party" ? "Evento de terceiro" : "Evento da chácara"} · ${organizerName}`;
  document.querySelector("#event-admin-preview-description").textContent =
    document.querySelector("#admin-event-description").value.trim() || "Descrição a preencher.";
  document.querySelector("#event-admin-preview-schedule").textContent =
    document.querySelector("#admin-event-schedule").value.trim() || "Programação não informada.";
  document.querySelector("#event-admin-preview-prices").textContent =
    document.querySelector("#admin-event-prices").value.trim() || "Valores não informados.";
  document.querySelector("#event-admin-preview-meals").textContent =
    document.querySelector("#admin-event-meals").value.trim() || "Refeições não informadas.";
  document.querySelector("#event-admin-preview-tables").textContent =
    document.querySelector("#admin-event-tables").value.trim() || "Opções de mesa não informadas.";
  const admissionType = admissionTypePicker.value;
  document.querySelector("#event-admin-preview-admission").textContent =
    admissionType === "paid" ? "Pago · mapa demonstrativo exibido." : "Gratuito · mapa não exibido na página pública.";
  document.querySelector("#event-admin-preview-seat-types").textContent =
    formatSeatTypeSummary(readSeatTypesFromEditor() || []);
  const contactPhone = document.querySelector("#admin-event-contact-phone").value.trim();
  document.querySelector("#event-admin-preview-contact").textContent = contactPhone;
  document.querySelector("#event-admin-preview-contact-section").hidden = !contactPhone;

  const state = document.querySelector("#event-admin-preview-state");
  state.textContent = `${isDemo ? "DEMONSTRAÇÃO · " : ""}${published ? "Publicado · demo" : "Rascunho · demo"}`;
  state.dataset.published = String(published);
  const image = document.querySelector("#event-admin-preview-image");
  image.src = currentAdminImage || "assets/chacara.svg";
  image.alt = `Prévia da imagem de ${title}`;
  updateDemoRemovalButton();
}

function fillEventRecordPicker(selectedId = "") {
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Selecione um evento demonstrativo";
  const newOption = document.createElement("option");
  newOption.value = "__new__";
  newOption.textContent = "Novo evento DEMONSTRAÇÃO";
  const options = adminEventRecords.map((event) => {
    const option = document.createElement("option");
    option.value = event.id;
    option.textContent = `${event.isDemo ? "DEMONSTRAÇÃO · " : ""}${event.title} · ${event.organizerName}`;
    return option;
  });
  eventRecordPicker.replaceChildren(placeholder, newOption, ...options);
  eventRecordPicker.value = selectedId;
}

function parseEventLines(text, firstField, hasValue = false) {
  return text.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [first, second = "", ...rest] = line.split(" — ");
      if (hasValue) return { [firstField]: first, value: second, description: rest.join(" — ") };
      return { [firstField]: first, description: [second, ...rest].filter(Boolean).join(" — ") };
    });
}

function updateEventPreview() {
  const title = document.querySelector("#admin-event-title");
  const organizerName = document.querySelector("#admin-organizer-name");
  if (!title.reportValidity() || !organizerName.reportValidity()) return;
  const seatTypes = readSeatTypesFromEditor(true);
  if (!seatTypes) return;
  const admissionType = admissionTypePicker.value;
  if (admissionType === "paid" && !seatTypes.some((seatType) => seatType.count > 0)) {
    seatTypeEditorFeedback.textContent = "Para evento pago, informe ao menos uma mesa na configuração demonstrativa.";
    return;
  }

  const existingEvent = adminEventRecords.find((record) => record.id === currentAdminEventId);
  const event = {
    id: currentAdminEventId || `demo-event-${Date.now()}`,
    title: title.value.trim(),
    date: document.querySelector("#admin-event-date").value,
    dateNote: document.querySelector("#admin-event-date-note").value.trim(),
    contactPhone: document.querySelector("#admin-event-contact-phone").value.trim(),
    image: currentAdminImage || "assets/chacara.svg",
    imageAlt: `Imagem de referência para ${title.value.trim()}`,
    organizerName: organizerName.value.trim(),
    organizerType: document.querySelector("#admin-organizer-type").value,
    description: document.querySelector("#admin-event-description").value.trim(),
    schedule: parseEventLines(document.querySelector("#admin-event-schedule").value, "time"),
    prices: parseEventLines(document.querySelector("#admin-event-prices").value, "label", true),
    meals: parseEventLines(document.querySelector("#admin-event-meals").value, "name"),
    tables: parseEventLines(document.querySelector("#admin-event-tables").value, "label"),
    admissionType,
    seatTypes,
    isDemo: existingEvent ? Boolean(existingEvent.isDemo) : true,
    published: document.querySelector("#admin-event-published").checked,
  };
  const existingIndex = adminEventRecords.findIndex((record) => record.id === event.id);
  if (existingIndex === -1) {
    adminEventRecords.push(event);
    currentAdminEventId = event.id;
  } else {
    adminEventRecords[existingIndex] = event;
  }
  fillEventRecordPicker(event.id);
  renderEventAdminPreview();
  eventEditorFeedback.textContent = "Prévia atualizada nesta página. Nada foi salvo ou publicado.";
}

document.querySelector("#open-dashboard").addEventListener("click", () => {
  loginPreview.hidden = true;
  dashboard.hidden = false;
  document.querySelector("#dashboard-title").focus();
});

document.querySelector("#back-to-login").addEventListener("click", () => {
  dashboard.hidden = true;
  loginPreview.hidden = false;
  document.querySelector("#open-dashboard").focus();
});

document.querySelector("#dashboard-login-shortcut").addEventListener("click", () => {
  dashboard.hidden = true;
  loginPreview.hidden = false;
  document.querySelector("#open-dashboard").focus();
});

document.querySelector("#choose-media").addEventListener("click", () => mediaPicker.click());
document.querySelector("#select-media").addEventListener("click", () => mediaPicker.click());
mediaPicker.addEventListener("change", () => {
  handleFiles(mediaPicker.files);
  mediaPicker.value = "";
});

mediaGrid.addEventListener("click", (event) => {
  const edit = event.target.closest("[data-edit-media]");
  const toggle = event.target.closest("[data-toggle-publication]");
  const remove = event.target.closest("[data-remove-media]");
  const card = event.target.closest("[data-media-card]");
  if (!card) return;
  const item = adminGalleryItems.find((media) => media.id === card.dataset.mediaId);
  if (!item) return;

  if (edit) {
    selectMediaForEditing(item);
  } else if (toggle) {
    card.dataset.status = card.dataset.status === "published" ? "draft" : "published";
    updateMediaCard(card);
  } else if (remove) {
    if (item.localUpload) URL.revokeObjectURL(item.image);
    adminGalleryItems = adminGalleryItems.filter((media) => media.id !== item.id);
    if (currentAdminMediaId === item.id) closeMediaEditor();
    renderMediaGrid();
    uploadFeedback.textContent = "Item removido apenas desta demonstração local. Nenhum arquivo original foi apagado.";
  }
});

document.querySelector("#save-media-edit").addEventListener("click", saveMediaEdit);
document.querySelector("#cancel-media-edit").addEventListener("click", closeMediaEditor);

mediaFilterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    mediaFilterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    applyMediaFilter();
  });
});

eventRecordPicker.addEventListener("change", () => {
  if (eventRecordPicker.value === "__new__") {
    resetEventEditor();
    return;
  }
  const event = adminEventRecords.find((record) => record.id === eventRecordPicker.value);
  if (!event) return;
  currentAdminEventId = event.id;
  if (temporaryEventImage) URL.revokeObjectURL(temporaryEventImage);
  temporaryEventImage = "";
  eventEditorFeedback.textContent = "";
  setEventEditorFields(event);
});

document.querySelector("#new-event-demo").addEventListener("click", resetEventEditor);
document.querySelector("#update-event-demo").addEventListener("click", updateEventPreview);
document.querySelector("#add-seat-type").addEventListener("click", () => {
  const seatTypes = readSeatTypesFromEditor() || [];
  seatTypes.push({
    id: `seat-type-${Date.now()}`,
    label: "Novo tipo de mesa",
    capacity: 4,
    count: 0,
    color: "gold",
    value: "",
  });
  renderSeatTypeEditor(seatTypes);
  renderEventAdminPreview();
});
seatTypeContainer.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove-seat-type]");
  if (!remove) return;
  const rows = seatTypeContainer.querySelectorAll("[data-seat-type]");
  if (rows.length <= 1) {
    seatTypeEditorFeedback.textContent = "Mantenha ao menos um tipo de mesa configurado para o evento.";
    return;
  }
  remove.closest("[data-seat-type]").remove();
  seatTypeEditorFeedback.textContent = "";
  renderEventAdminPreview();
});
seatTypeContainer.addEventListener("input", renderEventAdminPreview);
seatTypeContainer.addEventListener("change", renderEventAdminPreview);
removeDemoEventButton.addEventListener("click", () => {
  const eventIndex = adminEventRecords.findIndex((record) => record.id === currentAdminEventId);
  const event = adminEventRecords[eventIndex];
  if (!event || !event.isDemo) {
    updateDemoRemovalButton();
    return;
  }

  adminEventRecords.splice(eventIndex, 1);
  if (temporaryEventImage) URL.revokeObjectURL(temporaryEventImage);
  temporaryEventImage = "";
  fillEventRecordPicker("__new__");
  resetEventEditor();
  eventEditorFeedback.textContent = `${event.title} removido apenas desta demonstração local.`;
});

eventImagePicker.addEventListener("change", () => {
  const file = eventImagePicker.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    eventImageFeedback.textContent = "Escolha JPG, PNG ou WebP para a prévia.";
    eventImagePicker.value = "";
    return;
  }
  if (file.size > 15 * 1_000_000) {
    eventImageFeedback.textContent = "A imagem excede o limite demonstrativo de 15 MB.";
    eventImagePicker.value = "";
    return;
  }

  if (temporaryEventImage) URL.revokeObjectURL(temporaryEventImage);
  temporaryEventImage = URL.createObjectURL(file);
  currentAdminImage = temporaryEventImage;
  eventImageFeedback.textContent = `${file.name} será usado apenas nesta prévia local.`;
  renderEventAdminPreview();
});

document.querySelectorAll("#event-editor-fields input:not([type='file']), #event-editor-fields select, #event-editor-fields textarea")
  .forEach((input) => {
    input.addEventListener("input", renderEventAdminPreview);
    input.addEventListener("change", renderEventAdminPreview);
  });

currentAdminEventId = adminEventRecords[0]?.id || null;
fillGalleryEventPicker();
renderMediaGrid();
fillEventRecordPicker(currentAdminEventId || "__new__");
if (currentAdminEventId) {
  setEventEditorFields(adminEventRecords[0]);
} else {
  resetEventEditor();
}
refreshMediaSummary();
