const devicesList = document.getElementById("devices-list");
const deviceForm = document.getElementById("device-form");
const deviceMessage = document.getElementById("device-message");
const reloadDevicesButton = document.getElementById("reload-devices");
const cancelDeviceEditButton = document.getElementById("cancel-device-edit");
const deviceSearchInput = document.getElementById("device-search");
const filterChipButtons = document.querySelectorAll("[data-device-filter]");

const deviceIdInput = document.getElementById("deviceId");
const ownerIdInput = document.getElementById("ownerId");
const deviceNameInput = document.getElementById("deviceName");
const deviceCodeInput = document.getElementById("deviceCode");
const deviceTypeInput = document.getElementById("deviceType");

const deviceFormTitle = document.getElementById("device-form-title");
const deviceSubmitBtn = document.getElementById("device-submit-btn");

let allDevices = [];
let activeDeviceFilter = "ALL";

function setDeviceMessage(message, isError = false) {
  deviceMessage.textContent = message;
  deviceMessage.style.color = isError ? "red" : "green";
}

function resetDeviceForm() {
  deviceForm.reset();
  deviceIdInput.value = "";
  deviceFormTitle.textContent = "Crea dispositivo";
  deviceSubmitBtn.textContent = "Salva dispositivo";
  deviceMessage.textContent = "";
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Errore HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function loadUsersIntoSelect(selectedId = "") {
  const users = await apiRequest(`${API_BASE_URL}/users`);

  ownerIdInput.innerHTML = `
    <option value="">Seleziona utente</option>
    ${users.map(user => `
      <option value="${user.id}" ${String(user.id) === String(selectedId) ? "selected" : ""}>
        ${user.fullname} (${user.username})
      </option>
    `).join("")}
  `;
}

function renderDevices(devices) {
  if (devices.length === 0) {
    devicesList.innerHTML = "<p>Nessun dispositivo trovato.</p>";
    if (window.lucide) lucide.createIcons();
    return;
  }

  devicesList.innerHTML = devices.map(device => `
    <div style="border: 1px solid #ddd; border-radius: 18px; padding: 18px; margin-top: 15px; background: rgba(255,255,255,0.95);">
      <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
        <div>
          <h3 style="margin: 0 0 8px 0;">${device.name}</h3>
          <p style="margin: 0 0 6px 0;"><strong>Codice:</strong> ${device.code}</p>
          <p style="margin: 0 0 6px 0;"><strong>Tipo:</strong> ${device.type}</p>
          <p style="margin: 0;"><strong>Owner:</strong> ${device.owner ? device.owner.fullname : "N/D"}</p>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-start;">
          <button class="edit-device-btn" data-id="${device.id}">Modifica</button>
          <button class="delete-device-btn" data-id="${device.id}">Elimina</button>
        </div>
      </div>
    </div>
  `).join("");

  if (window.lucide) lucide.createIcons();
}

function filterDevices() {
  const term = deviceSearchInput.value.trim().toLowerCase();

  const filtered = allDevices.filter(device => {
    const name = (device.name || "").toLowerCase();
    const code = (device.code || "").toLowerCase();
    const owner = (device.owner?.fullname || "").toLowerCase();
    const type = (device.type || "").toUpperCase();

    const matchesSearch =
      name.includes(term) ||
      code.includes(term) ||
      owner.includes(term);

    const matchesFilter =
      activeDeviceFilter === "ALL" || type === activeDeviceFilter;

    return matchesSearch && matchesFilter;
  });

  renderDevices(filtered);
}

async function loadDevices() {
  devicesList.innerHTML = "<p>Caricamento dispositivi...</p>";

  try {
    allDevices = await apiRequest(`${API_BASE_URL}/devices`);
    filterDevices();
  } catch (error) {
    devicesList.innerHTML = `<p style="color:red;">${error.message}</p>`;
  }
}

async function saveDevice(event) {
  event.preventDefault();

  const id = deviceIdInput.value.trim();
  const ownerId = ownerIdInput.value;
  const name = deviceNameInput.value.trim();
  const code = deviceCodeInput.value.trim();
  const type = deviceTypeInput.value;

  if (!ownerId || !name || !code || !type) {
    setDeviceMessage("Compila tutti i campi.", true);
    return;
  }

  try {
    if (id) {
      await apiRequest(`${API_BASE_URL}/devices/${id}`, {
        method: "PUT",
        body: JSON.stringify({ name, code, type })
      });
      setDeviceMessage("Dispositivo aggiornato con successo.");
    } else {
      await apiRequest(`${API_BASE_URL}/devices/user/${ownerId}`, {
        method: "POST",
        body: JSON.stringify({ name, code, type })
      });
      setDeviceMessage("Dispositivo creato con successo.");
    }

    resetDeviceForm();
    await loadUsersIntoSelect();
    await loadDevices();
  } catch (error) {
    setDeviceMessage(error.message, true);
  }
}

async function deleteDevice(id) {
  const conferma = confirm("Vuoi eliminare questo dispositivo?");
  if (!conferma) return;

  try {
    await apiRequest(`${API_BASE_URL}/devices/${id}`, {
      method: "DELETE"
    });
    setDeviceMessage("Dispositivo eliminato con successo.");
    await loadDevices();
  } catch (error) {
    setDeviceMessage(error.message, true);
  }
}

async function startEditDevice(id) {
  try {
    const device = await apiRequest(`${API_BASE_URL}/devices/${id}`);
    deviceIdInput.value = device.id;
    deviceNameInput.value = device.name;
    deviceCodeInput.value = device.code;
    deviceTypeInput.value = device.type;
    await loadUsersIntoSelect(device.owner ? device.owner.id : "");
    deviceFormTitle.textContent = `Modifica device ID ${device.id}`;
    deviceSubmitBtn.textContent = "Aggiorna dispositivo";
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    setDeviceMessage(error.message, true);
  }
}

devicesList.addEventListener("click", async (event) => {
  const editBtn = event.target.closest(".edit-device-btn");
  const deleteBtn = event.target.closest(".delete-device-btn");

  if (editBtn) {
    await startEditDevice(editBtn.dataset.id);
  }

  if (deleteBtn) {
    await deleteDevice(deleteBtn.dataset.id);
  }
});

filterChipButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterChipButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");
    activeDeviceFilter = button.dataset.deviceFilter;
    filterDevices();
  });
});

deviceForm.addEventListener("submit", saveDevice);
reloadDevicesButton.addEventListener("click", loadDevices);
cancelDeviceEditButton.addEventListener("click", async () => {
  resetDeviceForm();
  await loadUsersIntoSelect();
});
deviceSearchInput.addEventListener("input", filterDevices);

async function initDevicesPage() {
  resetDeviceForm();
  await loadUsersIntoSelect();
  await loadDevices();

  if (window.location.hash === "#device-form-section") {
    ownerIdInput.focus();
  }
}

initDevicesPage();

