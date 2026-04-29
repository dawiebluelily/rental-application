const form = document.querySelector("#applicationForm");
const screens = [...document.querySelectorAll(".screen")];
const stepButtons = [...document.querySelectorAll(".step")];
const nextButton = document.querySelector("#nextButton");
const backButton = document.querySelector("#backButton");
const saveButton = document.querySelector("#saveButton");
const printButton = document.querySelector("#printButton");
const saveState = document.querySelector("#saveState");
const progressBar = document.querySelector("#progressBar");
const score = document.querySelector("#score");
const docScore = document.querySelector("#docScore");
const docHint = document.querySelector("#docHint");
const summaryList = document.querySelector("#summaryList");
const addOccupantButton = document.querySelector("#addOccupant");
const occupants = document.querySelector("#occupants");
const occupantTemplate = document.querySelector("#occupantTemplate");
const affordabilityLabel = document.querySelector("#affordabilityLabel");
const affordabilityText = document.querySelector("#affordabilityText");
const affordabilityPercent = document.querySelector("#affordabilityPercent");
const affordabilityMeter = document.querySelector("#affordabilityMeter");
const submitButton = document.querySelector("#submitButton");

const storageKey = "blue-lily-rental-application";
const rentalAdminEmail = "rentaladmin@bluelilysa.co.za";
let currentStep = 0;

const requiredFields = [
  "premisesAddress",
  "moveInDate",
  "leaseTerm",
  "rent",
  "deposit",
  "fullName",
  "idNumber",
  "dateOfBirth",
  "nationality",
  "cellphone",
  "email",
  "currentAddress",
  "employer",
  "occupation",
  "income",
  "consent",
  "signature"
];

const docFields = ["docId", "docBank", "docPayslip", "docAddress", "docEmployment", "docMarriage"];

const summaryFields = [
  ["Property", "premisesAddress"],
  ["Move-in date", "moveInDate"],
  ["Lease term", "leaseTerm"],
  ["Monthly rental", "rent", "money"],
  ["Applicant", "fullName"],
  ["ID / passport", "idNumber"],
  ["Cellphone", "cellphone"],
  ["Email", "email"],
  ["Employer", "employer"],
  ["Net income", "income", "money"],
  ["Documents uploaded", "documents", "documents"],
  ["Consent", "consent", "boolean"]
];

function emailBody() {
  const lines = [
    "Blue Lily Properties rental application",
    "",
    "This application was completed after the applicant viewed the property.",
    "",
    "PREMISES",
    `Address: ${getValue("premisesAddress") || "Not supplied"}`,
    `Move-in date: ${getValue("moveInDate") || "Not supplied"}`,
    `Lease term: ${getValue("leaseTerm") || "Not supplied"}`,
    `Monthly rental: ${money(getValue("rent"))}`,
    `Deposit available: ${money(getValue("deposit"))}`,
    `Viewing notes / reference: ${getValue("premisesNotes") || "Not supplied"}`,
    "",
    "APPLICANT",
    `Full name: ${getValue("fullName") || "Not supplied"}`,
    `ID / passport: ${getValue("idNumber") || "Not supplied"}`,
    `Date of birth: ${getValue("dateOfBirth") || "Not supplied"}`,
    `Nationality: ${getValue("nationality") || "Not supplied"}`,
    `Cellphone: ${getValue("cellphone") || "Not supplied"}`,
    `Email: ${getValue("email") || "Not supplied"}`,
    `Marital status: ${getValue("maritalStatus") || "Not supplied"}`,
    `Current landlord / agent: ${getValue("currentLandlord") || "Not supplied"}`,
    `Current address: ${getValue("currentAddress") || "Not supplied"}`,
    `Next of kin: ${getValue("nextOfKin") || "Not supplied"}`,
    `Next of kin contact: ${getValue("nextOfKinContact") || "Not supplied"}`,
    "",
    "EMPLOYMENT AND FINANCIALS",
    `Employer / business: ${getValue("employer") || "Not supplied"}`,
    `Occupation: ${getValue("occupation") || "Not supplied"}`,
    `Net monthly income: ${money(getValue("income"))}`,
    `Monthly debt payments: ${money(getValue("debt"))}`,
    `Employment notes: ${getValue("employmentNotes") || "Not supplied"}`,
    "",
    "DOCUMENTS",
    `${uploadedDocsCount()} of ${docFields.length} upload fields selected in the browser.`,
    "Please attach the selected supporting documents to this email if they are not already attached by your email app.",
    "",
    "CONSENT",
    `Consent accepted: ${getValue("consent") ? "Yes" : "No"}`,
    `Typed signature: ${getValue("signature") || "Not supplied"}`
  ];

  return lines.join("\n");
}

function setStep(step) {
  currentStep = Math.max(0, Math.min(step, screens.length - 1));

  screens.forEach((screen, index) => {
    screen.classList.toggle("is-active", index === currentStep);
  });

  stepButtons.forEach((button, index) => {
    button.classList.toggle("is-active", index === currentStep);
  });

  backButton.disabled = currentStep === 0;
  nextButton.textContent = currentStep === screens.length - 1 ? "Finish" : "Next step";
}

function getField(name) {
  return form.elements[name];
}

function getValue(name) {
  const field = getField(name);
  if (!field) return "";
  if (field.type === "checkbox") return field.checked;
  if (field.type === "file") return field.files.length > 0;
  return field.value.trim();
}

function money(value) {
  const number = Number(value || 0);
  if (!number) return "Not supplied";
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0
  }).format(number);
}

function uploadedDocsCount() {
  return docFields.filter((name) => {
    const field = getField(name);
    return field && field.files.length > 0;
  }).length;
}

function updateUploads() {
  docFields.forEach((name) => {
    const input = getField(name);
    const text = document.querySelector(`[data-file-name="${name}"]`);
    const tile = input?.closest(".upload-tile");
    if (!input || !text || !tile) return;

    if (!input.files.length) {
      tile.classList.remove("has-file");
      return;
    }

    tile.classList.add("has-file");
    const names = [...input.files].map((file) => file.name);
    text.textContent = names.length > 1 ? `${names.length} files selected` : names[0];
  });

  const count = uploadedDocsCount();
  docScore.textContent = `${count}/${docFields.length}`;
  docHint.textContent = count === docFields.length ? "All requested docs are attached." : "Upload the required docs.";
}

function updateProgress() {
  const completedFields = requiredFields.filter((name) => {
    const value = getValue(name);
    return typeof value === "boolean" ? value : value.length > 0;
  }).length;

  const requiredDocs = docFields.filter((name) => name !== "docMarriage");
  const completedDocs = requiredDocs.filter((name) => getValue(name)).length;
  const percentage = Math.round(((completedFields + completedDocs) / (requiredFields.length + requiredDocs.length)) * 100);

  progressBar.style.width = `${percentage}%`;
  score.textContent = `${percentage}%`;

  updateUploads();
  updateAffordability();
  updateSummary();
}

function updateAffordability() {
  const rent = Number(getValue("rent") || 0);
  const income = Number(getValue("income") || 0);
  const debt = Number(getValue("debt") || 0);
  const available = Math.max(income - debt, 0);

  if (!rent || !income || !available) {
    affordabilityLabel.textContent = "Pending";
    affordabilityText.textContent = "Add rent and income.";
    affordabilityPercent.textContent = "--";
    affordabilityMeter.style.width = "0";
    return;
  }

  const ratio = rent / available;
  const percent = Math.round(ratio * 100);
  affordabilityPercent.textContent = `${percent}%`;
  affordabilityMeter.style.width = `${Math.min(percent, 100)}%`;

  if (ratio <= 0.3) {
    affordabilityLabel.textContent = "Strong";
    affordabilityText.textContent = "Rent is comfortably within the usual guide range.";
    affordabilityMeter.style.background = "var(--green)";
  } else if (ratio <= 0.4) {
    affordabilityLabel.textContent = "Review";
    affordabilityText.textContent = "This may be workable with clean supporting documents.";
    affordabilityMeter.style.background = "var(--amber)";
  } else {
    affordabilityLabel.textContent = "Support needed";
    affordabilityText.textContent = "A co-applicant or extra supporting docs may help.";
    affordabilityMeter.style.background = "var(--rose)";
  }
}

function updateSummary() {
  summaryList.innerHTML = "";

  summaryFields.forEach(([label, name, type]) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;

    if (type === "money") dd.textContent = money(getValue(name));
    else if (type === "boolean") dd.textContent = getValue(name) ? "Accepted" : "Not accepted";
    else if (type === "documents") dd.textContent = `${uploadedDocsCount()} of ${docFields.length} attached`;
    else dd.textContent = getValue(name) || "Not supplied";

    summaryList.append(dt, dd);
  });
}

function createOccupant(data = {}) {
  const node = occupantTemplate.content.firstElementChild.cloneNode(true);
  node.querySelectorAll("[data-occupant]").forEach((input) => {
    input.value = data[input.dataset.occupant] || "";
    input.addEventListener("input", queueSave);
  });
  node.querySelector(".remove-occupant").addEventListener("click", () => {
    node.remove();
    queueSave();
  });
  occupants.appendChild(node);
}

function collectData() {
  const data = {};

  [...form.elements].forEach((field) => {
    if (!field.name || field.type === "file") return;
    data[field.name] = field.type === "checkbox" ? field.checked : field.value;
  });

  data.occupants = [...occupants.querySelectorAll(".occupant-card")].map((card) => {
    const item = {};
    card.querySelectorAll("[data-occupant]").forEach((input) => {
      item[input.dataset.occupant] = input.value;
    });
    return item;
  });

  return data;
}

function applyData(data) {
  Object.entries(data).forEach(([name, value]) => {
    if (name === "occupants") return;
    const field = getField(name);
    if (!field) return;
    if (field.type === "checkbox") field.checked = Boolean(value);
    else field.value = value;
  });

  occupants.innerHTML = "";
  const savedOccupants = Array.isArray(data.occupants) ? data.occupants : [];
  if (savedOccupants.length) savedOccupants.forEach(createOccupant);
  else createOccupant();
}

function saveData(manual = false) {
  localStorage.setItem(storageKey, JSON.stringify(collectData()));
  saveState.textContent = manual ? "Saved just now" : "Autosaved";
  window.clearTimeout(saveData.timer);
  saveData.timer = window.setTimeout(() => {
    saveState.textContent = "Autosave ready";
  }, 1500);
}

function queueSave() {
  updateProgress();
  saveState.textContent = "Saving...";
  window.clearTimeout(queueSave.timer);
  queueSave.timer = window.setTimeout(() => saveData(false), 350);
}

function loadData() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) {
    createOccupant();
    updateProgress();
    return;
  }

  try {
    applyData(JSON.parse(saved));
  } catch {
    createOccupant();
  }

  updateProgress();
}

stepButtons.forEach((button) => {
  button.addEventListener("click", () => setStep(Number(button.dataset.step)));
});

nextButton.addEventListener("click", () => {
  if (currentStep === screens.length - 1) {
    saveData(true);
    saveState.textContent = "Application ready";
    return;
  }
  setStep(currentStep + 1);
});

backButton.addEventListener("click", () => setStep(currentStep - 1));
saveButton.addEventListener("click", () => saveData(true));
printButton.addEventListener("click", () => window.print());
submitButton.addEventListener("click", () => {
  saveData(true);
  const subject = `Rental application - ${getValue("fullName") || "Applicant"} - ${getValue("premisesAddress") || "Blue Lily property"}`;
  const url = `mailto:${rentalAdminEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody())}`;
  window.location.href = url;
});
addOccupantButton.addEventListener("click", () => {
  createOccupant();
  queueSave();
});

form.addEventListener("input", queueSave);
form.addEventListener("change", queueSave);

loadData();
setStep(0);
