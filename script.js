const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

const COMPATIBILITY = {
  "O-": {
    donors: ["O-"],
    note: "O- patients can safely receive O- red cells only; O- is the universal red cell donor."
  },
  "O+": {
    donors: ["O-", "O+"],
    note: "O+ patients can receive O- and O+ red cells."
  },
  "A-": {
    donors: ["O-", "A-"],
    note: "A- patients can receive O- and A- red cells."
  },
  "A+": {
    donors: ["O-", "O+", "A-", "A+"],
    note: "A+ patients can receive O-, O+, A-, and A+ red cells."
  },
  "B-": {
    donors: ["O-", "B-"],
    note: "B- patients can receive O- and B- red cells."
  },
  "B+": {
    donors: ["O-", "O+", "B-", "B+"],
    note: "B+ patients can receive O-, O+, B-, and B+ red cells."
  },
  "AB-": {
    donors: ["O-", "A-", "B-", "AB-"],
    note: "AB- patients can receive all Rh-negative red cell groups."
  },
  "AB+": {
    donors: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    note: "AB+ is the universal red cell recipient and can receive any ABO/Rh group."
  }
};

const quickGroupBar = document.getElementById("quickGroupBar");
const relayForm = document.getElementById("relayForm");
const bloodGroupEl = document.getElementById("bloodGroup");
const unitsNeededEl = document.getElementById("unitsNeeded");
const hospitalAreaEl = document.getElementById("hospitalArea");
const urgencyLevelEl = document.getElementById("urgencyLevel");
const contactInfoEl = document.getElementById("contactInfo");
const extraNoteEl = document.getElementById("extraNote");
const sampleBtn = document.getElementById("sampleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const waLink = document.getElementById("waLink");
const urgencyBadge = document.getElementById("urgencyBadge");
const dispatchPreview = document.getElementById("dispatchPreview");
const targetLabel = document.getElementById("targetLabel");
const compatChips = document.getElementById("compatChips");
const compatNote = document.getElementById("compatNote");

function buildQuickChips() {
  quickGroupBar.innerHTML = "";
  BLOOD_GROUPS.forEach((group) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "group-pill" + (group === bloodGroupEl.value ? " active" : "");
    btn.textContent = group;
    btn.addEventListener("click", () => {
      bloodGroupEl.value = group;
      renderDispatch();
    });
    quickGroupBar.appendChild(btn);
  });
}

function syncActiveChip(selectedGroup) {
  document.querySelectorAll(".group-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.textContent === selectedGroup);
  });
}

function updateBadge(urgencyText) {
  urgencyBadge.textContent = urgencyText;
  urgencyBadge.className = "badge";
  if (urgencyText.startsWith("CRITICAL")) {
    urgencyBadge.classList.add("critical");
  } else if (urgencyText.startsWith("PLANNED")) {
    urgencyBadge.classList.add("planned");
  } else {
    urgencyBadge.classList.add("urgent");
  }
}

function renderCompatibility(group) {
  const info = COMPATIBILITY[group] || COMPATIBILITY["B+"];
  targetLabel.textContent = `For ${group}`;
  compatChips.innerHTML = "";

  info.donors.forEach((donorGroup) => {
    const chip = document.createElement("span");
    chip.className = "compat-chip";
    chip.textContent = donorGroup;
    compatChips.appendChild(chip);
  });

  compatNote.textContent = `${info.note} Always confirm cross-match with the hospital blood bank.`;
}

function buildAlertText() {
  const group = bloodGroupEl.value;
  const units = Math.max(1, Number(unitsNeededEl.value) || 1);
  const hospital = hospitalAreaEl.value.trim() || "[Hospital & Area]";
  const urgency = urgencyLevelEl.value;
  const contact = contactInfoEl.value.trim() || "[Contact Name & Phone]";
  const note = extraNoteEl.value.trim();
  const donors = (COMPATIBILITY[group] || COMPATIBILITY["B+"]).donors.join(", ");

  const lines = [
    `BLOOD REQUEST — ${urgency}`,
    `Group Needed: ${group} (${units} ${units === 1 ? "unit" : "units"})`,
    `Compatible Donors: ${donors}`,
    `Hospital / Area: ${hospital}`,
    `Contact: ${contact}`
  ];

  if (note) {
    lines.push(`Note: ${note}`);
  }

  return lines.join("\n");
}

function renderDispatch() {
  const group = bloodGroupEl.value;
  const urgency = urgencyLevelEl.value;
  syncActiveChip(group);
  updateBadge(urgency);

  const alertText = buildAlertText();
  dispatchPreview.textContent = alertText;
  waLink.href = `https://wa.me/?text=${encodeURIComponent(alertText)}`;
  renderCompatibility(group);
}

relayForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderDispatch();
});

[bloodGroupEl, unitsNeededEl, hospitalAreaEl, urgencyLevelEl, contactInfoEl, extraNoteEl].forEach((el) => {
  el.addEventListener("input", renderDispatch);
  el.addEventListener("change", renderDispatch);
});

sampleBtn.addEventListener("click", () => {
  bloodGroupEl.value = "O-";
  unitsNeededEl.value = "2";
  hospitalAreaEl.value = "Adyar Cancer & General Care, Chennai";
  urgencyLevelEl.value = "CRITICAL (Within 2 hrs)";
  contactInfoEl.value = "Arun — +91 98401 55678";
  extraNoteEl.value = "Emergency room / Confirm with blood bank before travel";
  renderDispatch();
});

clearBtn.addEventListener("click", () => {
  relayForm.reset();
  bloodGroupEl.value = "B+";
  unitsNeededEl.value = "2";
  urgencyLevelEl.value = "URGENT (Today)";
  renderDispatch();
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(dispatchPreview.textContent);
    const prev = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = prev;
    }, 1500);
  } catch {
    copyBtn.textContent = "Select & Copy";
  }
});

buildQuickChips();
renderDispatch();
