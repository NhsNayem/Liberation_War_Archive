const documents = [
  {
    year: "1971",
    date: "26 March 1971",
    type: "declaration",
    label: "Declaration",
    title: "Declaration of Independence of Bangladesh",
    description: "Banglapedia's historical entry discusses Sheikh Mujibur Rahman's independence message associated with 26 March 1971. This is a contextual reference, not a scan of the original record.",
    source: "Banglapedia · Declaration of Independence",
    sourceUrl: "https://en.banglapedia.org/index.php/Declaration_of_Independence",
    relevance: "Independence, declaration, 26 March"
  },
  {
    year: "1971",
    date: "10 April 1971 · read 17 April",
    type: "declaration",
    label: "Proclamation",
    title: "Proclamation of Independence",
    description: "The proclamation is dated 10 April 1971 and was read at Baidyanathtala on 17 April. Banglapedia summarizes its constitutional role and includes the text.",
    source: "Banglapedia · Proclamation of Independence",
    sourceUrl: "https://en.banglapedia.org/index.php/Proclamation_of_Independence",
    relevance: "Provisional government, proclamation, April"
  },
  {
    year: "1971",
    date: "7 March 1971",
    type: "speech",
    label: "Speech",
    title: "Historic 7 March address",
    description: "Banglapedia's biography of Sheikh Mujibur Rahman describes his historic address in Dhaka on 7 March 1971. The source provides historical context, not an audio or video recording.",
    source: "Banglapedia · Sheikh Mujibur Rahman",
    sourceUrl: "https://en.banglapedia.org/index.php/Rahman,_Bangabandhu_Sheikh_Mujibur",
    relevance: "Sheikh Mujibur Rahman, speech, Dhaka"
  },
  {
    year: "1971",
    date: "10 April 1971 · oath 17 April",
    type: "correspondence",
    label: "Government record",
    title: "Formation of the provisional government",
    description: "Banglapedia records the formation of the Mujibnagar Government on 10 April and its oath-taking ceremony on 17 April 1971.",
    source: "Banglapedia · Mujibnagar Government",
    sourceUrl: "https://en.banglapedia.org/index.php/Mujibnagar_Government",
    relevance: "Government, correspondence, Mujibnagar"
  }
];

const documentList = document.querySelector("#document-list");
const searchInput = document.querySelector("#document-search");
const typeFilter = document.querySelector("#document-type");
const emptyState = document.querySelector("#documents-empty");
const resultCount = document.querySelector("#document-result-count");

function renderDocuments() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const type = typeFilter.value;
  const filtered = documents.filter((entry) => {
    const matchesType = type === "all" || entry.type === type;
    const searchable = `${entry.title} ${entry.description} ${entry.label} ${entry.date} ${entry.relevance}`.toLocaleLowerCase();
    return matchesType && searchable.includes(query);
  });

  documentList.replaceChildren(...filtered.map((entry) => {
    const row = document.createElement("article");
    row.className = "document-row";

    const year = document.createElement("span");
    year.className = "document-year";
    year.textContent = entry.year;

    const details = document.createElement("div");
    const kind = document.createElement("span");
    kind.className = "document-kind";
    kind.textContent = entry.label;
    const title = document.createElement("h3");
    title.textContent = entry.title;
    const description = document.createElement("p");
    description.textContent = `${entry.date} · ${entry.description}`;
    details.append(kind, title, description);

    const source = document.createElement("a");
    source.className = "document-source";
    source.href = entry.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = entry.source;

    const open = document.createElement("button");
    open.className = "document-open";
    open.type = "button";
    open.textContent = "↗";
    open.setAttribute("aria-label", `View details for ${entry.title}`);
    open.addEventListener("click", () => showDocumentDetails(entry));

    row.append(year, details, source, open);
    return row;
  }));
  emptyState.hidden = filtered.length !== 0;
  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "catalog record" : "catalog records"}`;
}

function showDocumentDetails(entry) {
  document.getElementById("record-dialog-kind").textContent = entry.label;
  document.getElementById("record-dialog-title").textContent = entry.title;
  document.getElementById("record-dialog-date").textContent = entry.date;
  document.getElementById("record-dialog-description").textContent = entry.description;
  document.getElementById("record-dialog-source").textContent = entry.source;
  document.getElementById("record-dialog-source").href = entry.sourceUrl;
  document.getElementById("record-dialog").showModal();
}

searchInput.addEventListener("input", renderDocuments);
typeFilter.addEventListener("change", renderDocuments);
renderDocuments();

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  primaryNav.classList.toggle("is-open", !isOpen);
});
primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  }
});

const imageDialog = document.querySelector("#image-dialog");
const dialogImage = document.querySelector("#dialog-image");
const dialogTitle = document.querySelector("#image-dialog-title");
const downloadImage = document.querySelector("#download-image");
document.querySelectorAll(".gallery-item").forEach((item) => {
  item.addEventListener("click", () => {
    const imagePath = item.dataset.image;
    dialogImage.src = imagePath;
    dialogImage.alt = item.querySelector("img").alt;
    dialogTitle.textContent = item.dataset.title;
    downloadImage.href = imagePath;
    downloadImage.download = imagePath.split("/").pop();
    imageDialog.showModal();
  });
});
document.querySelector(".dialog-close").addEventListener("click", () => imageDialog.close());
imageDialog.addEventListener("click", (event) => {
  if (event.target === imageDialog) imageDialog.close();
});
const recordDialog = document.querySelector("#record-dialog");
document.querySelector(".record-dialog-close").addEventListener("click", () => recordDialog.close());
recordDialog.addEventListener("click", (event) => {
  if (event.target === recordDialog) recordDialog.close();
});

const contributionForm = document.querySelector("#contribution-form");
const formStatus = document.querySelector("#form-status");
const submitButton = contributionForm.querySelector('button[type="submit"]');

contributionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!contributionForm.reportValidity()) return;

  formStatus.textContent = "Saving your contribution on this computer…";
  submitButton.disabled = true;
  try {
    const response = await fetch("/api/contributions", {
      method: "POST",
      body: new FormData(contributionForm)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "The server could not save your contribution.");
    formStatus.textContent = `Saved locally. Your reference number is ${result.reference}.`;
    contributionForm.reset();
  } catch (error) {
    formStatus.textContent = `Unable to save your contribution: ${error.message}`;
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#current-year").textContent = String(new Date().getFullYear());

async function loadArchiveContact() {
  const contactLink = document.querySelector("#archive-contact-email");
  const contactStatus = document.querySelector("#archive-contact-status");
  try {
    const response = await fetch("/api/config");
    if (!response.ok) throw new Error("The contact settings could not be loaded.");
    const { contactEmail } = await response.json();
    if (!contactEmail) {
      contactStatus.textContent = "No administrator email is configured. Contact the person running this local site.";
      return;
    }
    contactLink.href = `mailto:${contactEmail}`;
    contactLink.textContent = contactEmail;
    contactLink.hidden = false;
    contactStatus.textContent = "Contact the archive administrator directly.";
  } catch (error) {
    contactStatus.textContent = `${error.message} Contact the person running this local site.`;
  }
}

loadArchiveContact();
