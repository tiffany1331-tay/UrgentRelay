const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const STORAGE_KEY = "urgentrelay_donors_v1";

const DEFAULT_DONORS = [
  { id: "d1", name: "Karthik R", group: "O-", phone: "9840111201", area: "Adyar, Chennai" },
  { id: "d2", name: "Meena Sundaram", group: "B+", phone: "9840111202", area: "Guindy, Chennai" },
  { id: "d3", name: "Praveen Kumar", group: "O+", phone: "9840111203", area: "T. Nagar, Chennai" },
  { id: "d4", name: "Ananya V", group: "A+", phone: "9840111204", area: "Velachery, Chennai" },
  { id: "d5", name: "Suresh Babu", group: "AB+", phone: "9840111205", area: "Anna Nagar, Chennai" },
  { id: "d6", name: "Deepa Krishnan", group: "B-", phone: "9840111206", area: "Mylapore, Chennai" }
];

const COMPATIBILITY = {
  "O-": { donors: ["O-"], note: "O- patients can receive O- red cells only." },
  "O+": { donors: ["O-", "O+"], note: "O+ patients can receive O- and O+ red cells." },
  "A-": { donors: ["O-", "A-"], note: "A- patients can receive O- and A- red cells." },
  "A+": { donors: ["O-", "O+", "A-", "A+"], note: "A+ patients can receive O-, O+, A-, and A+ red cells." },
  "B-": { donors: ["O-", "B-"], note: "B- patients can receive O- and B- red cells." },
  "B+": { donors: ["O-", "O+", "B-", "B+"], note: "B+ patients can receive O-, O+, B-, and B+ red cells." },
  "AB-": { donors: ["O-", "A-", "B-", "AB-"], note: "AB- patients can receive all Rh-negative red cells." },
  "AB+": {
    donors: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    note: "AB+ can receive any ABO/Rh red cell group."
  }
};

const quickGroupBar = document.getElementById("quickGroupBar");
const relayForm = document.getElementById("relayForm");
const addDonorForm = document.getElementById("addDonorForm");
const bloodGroupEl = document.getElementById("bloodGroup");
const unitsNeededEl = document.getElementById("unitsNeeded");
const hospitalAreaEl = document.getElementById("hospitalArea");
const urgencyLevelEl = document.getElementById("urgencyLevel");
const contactInfoEl = document.getElementById("contactInfo");
const extraNoteEl = document.getElementById("extraNote");
const donorNameEl = document.getElementById("donorName");
const donorGroupEl = document.getElementById("donorGroup");
const donorPhoneEl = document.getElementById("donorPhone");
const donorAreaEl = document.getElementById("donorArea");
const exactOnlyToggle = document.getElementById("exactOnlyToggle");
const sampleBtn = document.getElementById("sampleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const waLink = document.getElementById("waLink");
const urgencyBadge = document.getElementById("urgencyBadge");
const dispatchPreview = document.getElementById("dispatchPreview");
const donorFilterSummary = document.getElementById("donorFilterSummary");
const donorListEl = document.getElementById("donorList");

function loadDonors() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DONORS));
      return [...DEFAULT_DONORS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_DONORS];
  } catch {
    return [...DEFAULT_DONORS];
  }
}

let donors = loadDonors();

function saveDonors() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(donors));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

function cleanPhone(phone) {
  return String(phone || "").replace(/[^\d]/g, "");
}

function toWaPhone(phone) {
  const digits = cleanPhone(phone);
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function getMatchingDonors(targetGroup) {
  const allowedGroups = exactOnlyToggle.checked
    ? [targetGroup]
    : (COMPATIBILITY[targetGroup] || COMPATIBILITY["B+"]).donors;

  return donors.filter((d) => allowedGroups.includes(d.group));
}

function buildQuickChips() {
  quickGroupBar.innerHTML = "";
  BLOOD_GROUPS.forEach((group) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "group-pill" + (group === bloodGroupEl.value ? " active" : "");
    btn.textContent = group;
    btn.addEventListener("click", () => {
      bloodGroupEl.value = group;
      donorGroupEl.value = group;
      renderAll();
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

function buildAlertText(matchedDonors) {
  const group = bloodGroupEl.value;
  const units = Math.max(1, Number(unitsNeededEl.value) || 1);
  const hospital = hospitalAreaEl.value.trim() || "[Hospital & Area]";
  const urgency = urgencyLevelEl.value;
  const contact = contactInfoEl.value.trim() || "[Contact Name & Phone]";
  const note = extraNoteEl.value.trim();
  const allowedGroups = (COMPATIBILITY[group] || COMPATIBILITY["B+"]).donors.join(", ");

  const donorLines = matchedDonors.slice(0, 4).map(
    (d) => `- ${d.name} (${d.group}, ${d.area}): ${d.phone}`
  );

  const lines = [
    `BLOOD REQUEST — ${urgency}`,
    `Group Needed: ${group} (${units} ${units === 1 ? "unit" : "units"})`,
    `Compatible Groups: ${allowedGroups}`,
    `Hospital / Area: ${hospital}`,
    `Attender Contact: ${contact}`
  ];

  if (note) {
    lines.push(`Note: ${note}`);
  }

  if (donorLines.length > 0) {
    lines.push("", "Available Contacts:", ...donorLines);
  }

  return lines.join("\n");
}

function renderDonors(targetGroup, matchedDonors) {
  donorFilterSummary.textContent = exactOnlyToggle.checked
    ? `Exact ${targetGroup} donors (${matchedDonors.length})`
    : `Compatible donors for ${targetGroup} (${matchedDonors.length})`;

  donorListEl.innerHTML = "";

  if (matchedDonors.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No matching donors in directory yet. Add a donor on the left to save them.";
    donorListEl.appendChild(empty);
    return;
  }

  const hospital = hospitalAreaEl.value.trim() || "needed location";
  const group = bloodGroupEl.value;

  matchedDonors.forEach((donor) => {
    const card = document.createElement("div");
    card.className = "donor-card";

    const main = document.createElement("div");
    main.className = "donor-main";

    const titleRow = document.createElement("div");
    titleRow.className = "donor-title-row";

    const nameEl = document.createElement("span");
    nameEl.className = "donor-name";
    nameEl.textContent = donor.name;

    const grpTag = document.createElement("span");
    grpTag.className = "group-tag";
    grpTag.textContent = donor.group;

    titleRow.append(nameEl, grpTag);

    if (donor.group === targetGroup) {
      const exactTag = document.createElement("span");
      exactTag.className = "exact-tag";
      exactTag.textContent = "Exact Match";
      titleRow.appendChild(exactTag);
    }

    const metaEl = document.createElement("div");
    metaEl.className = "donor-meta";
    metaEl.textContent = `${donor.phone} • ${donor.area}`;

    main.append(titleRow, metaEl);

    const actions = document.createElement("div");
    actions.className = "donor-actions";

    const digits = cleanPhone(donor.phone);

    if (digits) {
      const callLink = document.createElement("a");
      callLink.className = "mini-btn call";
      callLink.href = `tel:${digits}`;
      callLink.textContent = "Call";
      actions.appendChild(callLink);

      const waDonor = document.createElement("a");
      waDonor.className = "mini-btn wa";
      const directMsg = `Hi ${donor.name}, urgent blood need (${group}) at ${hospital}. Are you available to help or connect?`;
      waDonor.href = `https://wa.me/${toWaPhone(donor.phone)}?text=${encodeURIComponent(directMsg)}`;
      waDonor.target = "_blank";
      waDonor.rel = "noopener";
      waDonor.textContent = "WhatsApp";
      actions.appendChild(waDonor);
    }

    const copyNumBtn = document.createElement("button");
    copyNumBtn.type = "button";
    copyNumBtn.className = "mini-btn";
    copyNumBtn.textContent = "Copy #";
    copyNumBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(donor.phone);
        const old = copyNumBtn.textContent;
        copyNumBtn.textContent = "Copied!";
        setTimeout(() => {
          copyNumBtn.textContent = old;
        }, 1200);
      } catch {
        copyNumBtn.textContent = donor.phone;
      }
    });
    actions.appendChild(copyNumBtn);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "mini-btn del";
    delBtn.textContent = "Remove";
    delBtn.addEventListener("click", () => {
      donors = donors.filter((item) => item.id !== donor.id);
      saveDonors();
      renderAll();
    });
    actions.appendChild(delBtn);

    card.append(main, actions);
    donorListEl.appendChild(card);
  });
}

function renderAll() {
  const group = bloodGroupEl.value;
  const urgency = urgencyLevelEl.value;
  syncActiveChip(group);
  updateBadge(urgency);

  const matched = getMatchingDonors(group);
  const alertText = buildAlertText(matched);
  dispatchPreview.textContent = alertText;
  waLink.href = `https://wa.me/?text=${encodeURIComponent(alertText)}`;

  renderDonors(group, matched);
}

relayForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderAll();
});

[bloodGroupEl, unitsNeededEl, hospitalAreaEl, urgencyLevelEl, contactInfoEl, extraNoteEl].forEach((el) => {
  el.addEventListener("input", renderAll);
  el.addEventListener("change", renderAll);
});

exactOnlyToggle.addEventListener("change", renderAll);

addDonorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = donorNameEl.value.trim();
  const group = donorGroupEl.value;
  const phone = donorPhoneEl.value.trim();
  const area = donorAreaEl.value.trim();

  if (!name || !phone || !area) return;

  donors.unshift({
    id: `d_${Date.now()}`,
    name,
    group,
    phone,
    area
  });

  saveDonors();
  addDonorForm.reset();
  donorGroupEl.value = bloodGroupEl.value;
  renderAll();
});

sampleBtn.addEventListener("click", () => {
  bloodGroupEl.value = "O-";
  donorGroupEl.value = "O-";
  unitsNeededEl.value = "2";
  hospitalAreaEl.value = "Adyar Cancer & General Care, Chennai";
  urgencyLevelEl.value = "CRITICAL (Within 2 hrs)";
  contactInfoEl.value = "Arun — +91 98401 55678";
  extraNoteEl.value = "Emergency room / Confirm with blood bank before travel";
  renderAll();
});

clearBtn.addEventListener("click", () => {
  relayForm.reset();
  bloodGroupEl.value = "B+";
  donorGroupEl.value = "B+";
  unitsNeededEl.value = "2";
  urgencyLevelEl.value = "URGENT (Today)";
  renderAll();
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

donorGroupEl.value = bloodGroupEl.value;
buildQuickChips();
renderAll();
