const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const STORAGE_KEY = "urgentrelay_india_v1";

const DEFAULT_DONORS = [];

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
const areaFilterInput = document.getElementById("areaFilterInput");
const exactOnlyToggle = document.getElementById("exactOnlyToggle");
const resetFilterBtn = document.getElementById("resetFilterBtn");
const sampleBtn = document.getElementById("sampleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const waLink = document.getElementById("waLink");
const urgencyBadge = document.getElementById("urgencyBadge");
const dispatchPreview = document.getElementById("dispatchPreview");
const donorFilterSummary = document.getElementById("donorFilterSummary");
const donorListEl = document.getElementById("donorList");

let memoryDonors = [...DEFAULT_DONORS];

function loadDonors() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DONORS));
      memoryDonors = [...DEFAULT_DONORS];
      return [...memoryDonors];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryDonors = parsed;
      return [...memoryDonors];
    }
    memoryDonors = [];
    return [];
  } catch {
    return [...memoryDonors];
  }
}

let donors = loadDonors();

function saveDonors() {
  memoryDonors = [...donors];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(donors));
  } catch {
    // Fallback to in-memory list if storage is blocked
  }
}

function cleanPhone(phone) {
  return String(phone || "").replace(/[^\d]/g, "");
}

function toWaPhone(phone) {
  const digits = cleanPhone(phone);
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

function getMatchingDonors(targetGroup) {
  const isExact = Boolean(exactOnlyToggle && exactOnlyToggle.checked);
  const areaQuery = areaFilterInput ? areaFilterInput.value.trim().toLowerCase() : "";
  const allowedGroups = isExact
    ? [targetGroup]
    : (COMPATIBILITY[targetGroup] || COMPATIBILITY["B+"]).donors;

  return donors.filter((d) => {
    const groupOk = allowedGroups.includes(d.group);
    const areaOk = !areaQuery || String(d.area || "").toLowerCase().includes(areaQuery);
    return groupOk && areaOk;
  });
}

function buildQuickChips() {
  if (!quickGroupBar || !bloodGroupEl) return;
  quickGroupBar.innerHTML = "";
  BLOOD_GROUPS.forEach((group) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "group-pill" + (group === bloodGroupEl.value ? " active" : "");
    btn.textContent = group;
    btn.addEventListener("click", () => {
      bloodGroupEl.value = group;
      if (donorGroupEl) donorGroupEl.value = group;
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
  if (!urgencyBadge) return;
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
  const group = bloodGroupEl ? bloodGroupEl.value : "B+";
  const units = Math.max(1, Number(unitsNeededEl && unitsNeededEl.value) || 1);
  const hospital = (hospitalAreaEl && hospitalAreaEl.value.trim()) || "[Hospital, City & State]";
  const urgency = urgencyLevelEl ? urgencyLevelEl.value : "URGENT (Today)";
  const contact = (contactInfoEl && contactInfoEl.value.trim()) || "[Contact Name & Phone]";
  const note = extraNoteEl ? extraNoteEl.value.trim() : "";
  const allowedGroups = (COMPATIBILITY[group] || COMPATIBILITY["B+"]).donors.join(", ");

  const donorLines = matchedDonors.slice(0, 4).map(
    (d) => `- ${d.name} (${d.group}, ${d.area}): ${d.phone}`
  );

  const lines = [
    `BLOOD REQUEST — ${urgency}`,
    `Group Needed: ${group} (${units} ${units === 1 ? "unit" : "units"})`,
    `Compatible Groups: ${allowedGroups}`,
    `Hospital / Location: ${hospital}`,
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

function copyTextFallback(text, onDone) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(onDone).catch(() => {
      fallbackExecCopy(text, onDone);
    });
  } else {
    fallbackExecCopy(text, onDone);
  }
}

function fallbackExecCopy(text, onDone) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } catch {
    // Ignore copy error
  }
  document.body.removeChild(area);
  onDone();
}

function renderDonors(targetGroup, matchedDonors) {
  if (!donorListEl) return;

  const areaQuery = areaFilterInput ? areaFilterInput.value.trim() : "";
  if (donorFilterSummary) {
    const baseLabel =
      exactOnlyToggle && exactOnlyToggle.checked
        ? `Exact ${targetGroup} donors`
        : `Compatible donors for ${targetGroup}`;
    donorFilterSummary.textContent = areaQuery
      ? `${baseLabel} in "${areaQuery}" (${matchedDonors.length})`
      : `${baseLabel} across India (${matchedDonors.length})`;
  }

  donorListEl.innerHTML = "";

  if (matchedDonors.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = `No matching donors found for ${targetGroup}. Try "All Cities", uncheck "Exact group only", or add a donor on the left.`;
    donorListEl.appendChild(empty);
    return;
  }

  const hospital = (hospitalAreaEl && hospitalAreaEl.value.trim()) || "needed location";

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
      const directMsg = `Hi ${donor.name}, urgent blood need (${targetGroup}) at ${hospital}. Are you available to help or connect?`;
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
    copyNumBtn.addEventListener("click", () => {
      copyTextFallback(donor.phone, () => {
        const old = copyNumBtn.textContent;
        copyNumBtn.textContent = "Copied!";
        setTimeout(() => {
          copyNumBtn.textContent = old;
        }, 1200);
      });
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
  const group = bloodGroupEl ? bloodGroupEl.value : "B+";
  const urgency = urgencyLevelEl ? urgencyLevelEl.value : "URGENT (Today)";
  syncActiveChip(group);
  updateBadge(urgency);

  const matched = getMatchingDonors(group);
  const alertText = buildAlertText(matched);

  if (dispatchPreview) {
    dispatchPreview.textContent = alertText;
  }
  if (waLink) {
    waLink.href = `https://wa.me/?text=${encodeURIComponent(alertText)}`;
  }

  renderDonors(group, matched);
}

if (relayForm) {
  relayForm.addEventListener("submit", (event) => {
    event.preventDefault();
    renderAll();
  });
}

[bloodGroupEl, unitsNeededEl, hospitalAreaEl, urgencyLevelEl, contactInfoEl, extraNoteEl].forEach((el) => {
  if (!el) return;
  el.addEventListener("input", renderAll);
  el.addEventListener("change", renderAll);
});

if (areaFilterInput) {
  areaFilterInput.addEventListener("input", renderAll);
}

if (exactOnlyToggle) {
  exactOnlyToggle.addEventListener("change", renderAll);
}

if (resetFilterBtn) {
  resetFilterBtn.addEventListener("click", () => {
    if (areaFilterInput) areaFilterInput.value = "";
    if (exactOnlyToggle) exactOnlyToggle.checked = false;
    renderAll();
  });
}

if (addDonorForm) {
  addDonorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = donorNameEl ? donorNameEl.value.trim() : "";
    const group = donorGroupEl ? donorGroupEl.value : "B+";
    const phone = donorPhoneEl ? donorPhoneEl.value.trim() : "";
    const area = donorAreaEl ? donorAreaEl.value.trim() : "";

    if (!name || !phone || !area) return;

    donors.unshift({
      id: `d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      group,
      phone,
      area
    });

    saveDonors();
    addDonorForm.reset();
    if (donorGroupEl && bloodGroupEl) {
      donorGroupEl.value = bloodGroupEl.value;
    }
    renderAll();
  });
}

if (sampleBtn) {
  sampleBtn.addEventListener("click", () => {
    if (bloodGroupEl) bloodGroupEl.value = "O-";
    if (donorGroupEl) donorGroupEl.value = "O-";
    if (unitsNeededEl) unitsNeededEl.value = "2";
    if (hospitalAreaEl) hospitalAreaEl.value = "Adyar Cancer & General Care, Chennai, Tamil Nadu";
    if (urgencyLevelEl) urgencyLevelEl.value = "CRITICAL (Within 2 hrs)";
    if (contactInfoEl) contactInfoEl.value = "Arun — +91 98401 55678";
    if (extraNoteEl) extraNoteEl.value = "Emergency room / Confirm with blood bank before travel";
    renderAll();
  });
}

if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    if (relayForm) relayForm.reset();
    if (bloodGroupEl) bloodGroupEl.value = "B+";
    if (donorGroupEl) donorGroupEl.value = "B+";
    if (unitsNeededEl) unitsNeededEl.value = "2";
    if (urgencyLevelEl) urgencyLevelEl.value = "URGENT (Today)";
    renderAll();
  });
}

if (copyBtn) {
  copyBtn.addEventListener("click", () => {
    const text = dispatchPreview ? dispatchPreview.textContent : "";
    copyTextFallback(text, () => {
      const prev = copyBtn.textContent;
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = prev;
      }, 1500);
    });
  });
}

if (donorGroupEl && bloodGroupEl) {
  donorGroupEl.value = bloodGroupEl.value;
}
buildQuickChips();
renderAll();
