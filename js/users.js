const usersList = document.getElementById("users-list");
const userForm = document.getElementById("user-form");
const userMessage = document.getElementById("user-message");
const reloadUsersButton = document.getElementById("reload-users");
const cancelUserEditButton = document.getElementById("cancel-user-edit");
const userSearchInput = document.getElementById("user-search");

const userIdInput = document.getElementById("userId");
const fullnameInput = document.getElementById("fullname");
const usernameInput = document.getElementById("username");

const userFormTitle = document.getElementById("user-form-title");
const userSubmitBtn = document.getElementById("user-submit-btn");

let allUsersWithDevices = [];

function setUserMessage(message, isError = false) {
  userMessage.textContent = message;
  userMessage.style.color = isError ? "red" : "green";
}

function resetUserForm() {
  userForm.reset();
  userIdInput.value = "";
  userFormTitle.textContent = "Crea utente";
  userSubmitBtn.textContent = "Salva utente";
  userMessage.textContent = "";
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

async function fetchDevicesByUser(userId) {
  try {
    return await apiRequest(`${API_BASE_URL}/users/${userId}/devices`);
  } catch (error) {
    return [];
  }
}

function renderUsers(usersWithDevices) {
  if (usersWithDevices.length === 0) {
    usersList.innerHTML = "<p>Nessun utente trovato.</p>";
    if (window.lucide) lucide.createIcons();
    return;
  }

  usersList.innerHTML = usersWithDevices.map(({ user, devices }) => `
    <div style="border: 1px solid #ddd; border-radius: 18px; padding: 18px; margin-top: 15px; background: rgba(255,255,255,0.95);">
      <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
        <div>
          <h3 style="margin: 0 0 8px 0;">${user.fullname}</h3>
          <p style="margin: 0 0 6px 0;"><strong>Username:</strong> ${user.username}</p>
          <p style="margin: 0 0 6px 0;"><strong>ID:</strong> ${user.id}</p>
          <span class="inline-badge">${devices.length} device associati</span>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-start;">
          <button class="edit-user-btn" data-id="${user.id}">Modifica</button>
          <button class="delete-user-btn" data-id="${user.id}">Elimina</button>
        </div>
      </div>

      <div style="margin-top: 16px; padding-top: 12px; border-top: 1px solid #eee;">
        <h4 style="margin-bottom: 10px;">Dispositivi associati</h4>
        ${
          devices.length > 0
            ? `<ul style="padding-left: 18px; margin: 0;">
                ${devices.map(device => `
                  <li style="margin-bottom: 8px;">
                    <strong>${device.name}</strong> - ${device.code} - ${device.type}
                  </li>
                `).join("")}
              </ul>`
            : `<p style="margin:0;">Nessun dispositivo associato.</p>`
        }
      </div>
    </div>
  `).join("");

  if (window.lucide) lucide.createIcons();
}

function filterUsers() {
  const term = userSearchInput.value.trim().toLowerCase();

  const filtered = allUsersWithDevices.filter(({ user }) => {
    const fullname = (user.fullname || "").toLowerCase();
    const username = (user.username || "").toLowerCase();

    return fullname.includes(term) || username.includes(term);
  });

  renderUsers(filtered);
}

async function loadUsers() {
  usersList.innerHTML = "<p>Caricamento utenti...</p>";

  try {
    const users = await apiRequest(`${API_BASE_URL}/users`);
    allUsersWithDevices = await Promise.all(
      users.map(async user => {
        const devices = await fetchDevicesByUser(user.id);
        return { user, devices };
      })
    );

    filterUsers();
  } catch (error) {
    usersList.innerHTML = `<p style="color:red;">${error.message}</p>`;
  }
}

async function saveUser(event) {
  event.preventDefault();

  const id = userIdInput.value.trim();
  const fullname = fullnameInput.value.trim();
  const username = usernameInput.value.trim();

  if (!fullname || !username) {
    setUserMessage("Compila tutti i campi.", true);
    return;
  }

  try {
    if (id) {
      await apiRequest(`${API_BASE_URL}/users/${id}`, {
        method: "PUT",
        body: JSON.stringify({ fullname, username })
      });
      setUserMessage("Utente aggiornato con successo.");
    } else {
      await apiRequest(`${API_BASE_URL}/users`, {
        method: "POST",
        body: JSON.stringify({ fullname, username })
      });
      setUserMessage("Utente creato con successo.");
    }

    resetUserForm();
    await loadUsers();
  } catch (error) {
    setUserMessage(error.message, true);
  }
}

async function deleteUser(id) {
  const conferma = confirm("Vuoi eliminare questo utente?");
  if (!conferma) return;

  try {
    await apiRequest(`${API_BASE_URL}/users/${id}`, {
      method: "DELETE"
    });
    setUserMessage("Utente eliminato con successo.");
    await loadUsers();
  } catch (error) {
    setUserMessage(error.message, true);
  }
}

function startEditUser(user) {
  userIdInput.value = user.id;
  fullnameInput.value = user.fullname;
  usernameInput.value = user.username;
  userFormTitle.textContent = `Modifica utente ID ${user.id}`;
  userSubmitBtn.textContent = "Aggiorna utente";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

usersList.addEventListener("click", async (event) => {
  const editBtn = event.target.closest(".edit-user-btn");
  const deleteBtn = event.target.closest(".delete-user-btn");

  if (editBtn) {
    const id = editBtn.dataset.id;
    try {
      const user = await apiRequest(`${API_BASE_URL}/users/${id}`);
      startEditUser(user);
    } catch (error) {
      setUserMessage(error.message, true);
    }
  }

  if (deleteBtn) {
    const id = deleteBtn.dataset.id;
    await deleteUser(id);
  }
});

userForm.addEventListener("submit", saveUser);
reloadUsersButton.addEventListener("click", loadUsers);
cancelUserEditButton.addEventListener("click", resetUserForm);
userSearchInput.addEventListener("input", filterUsers);

async function initUsersPage() {
  resetUserForm();
  await loadUsers();

  if (window.location.hash === "#user-form-section") {
    fullnameInput.focus();
  }
}

initUsersPage();
