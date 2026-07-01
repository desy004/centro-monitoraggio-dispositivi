let devicesTypeChart = null;
let devicesPieChart = null;
async function apiRequest(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Errore HTTP ${response.status}`);
  }

  return response.json();
}

function renderDevicesTypeChart(devices) {
  const canvas = document.getElementById("devices-type-chart");

  if (!canvas) {
    return;
  }

  const counts = devices.reduce((acc, device) => {
    const type = device.type || "ALTRO";
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const labels = ["SMARTWATCH", "SENSORE", "HOLTER", "ALTRO"];
  const data = labels.map(label => counts[label] || 0);

  if (devicesTypeChart) {
    devicesTypeChart.destroy();
  }

  devicesTypeChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Numero dispositivi",
          data: data,
          backgroundColor: [
            "#8ecae6",
            "#90be6d",
            "#f9c74f",
            "#f28482"
          ],
          borderColor: [
            "#5fa8d3",
            "#6a994e",
            "#f4a261",
            "#e76f51"
          ],
          borderWidth: 1,
          borderRadius: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: "Dispositivi per tipo"
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });
}

function renderDevicesPieChart(devices) {
  const canvas = document.getElementById("devices-pie-chart");

  if (!canvas) {
    return;
  }

  const counts = devices.reduce((acc, device) => {
    const type = device.type || "ALTRO";
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const labels = ["SMARTWATCH", "SENSORE", "HOLTER", "ALTRO"];
  const data = labels.map(label => counts[label] || 0);

  if (devicesPieChart) {
    devicesPieChart.destroy();
  }

  devicesPieChart = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: data,
          backgroundColor: [
            "#8ecae6",
            "#90be6d",
            "#f9c74f",
            "#f28482"
          ],
          borderColor: "#ffffff",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom"
        }
      }
    }
  });
}

async function loadDashboardCounts() {
  const usersCountElement = document.getElementById("users-count");
  const devicesCountElement = document.getElementById("devices-count");

  try {
    const users = await apiRequest(`${API_BASE_URL}/users`);
    const devices = await apiRequest(`${API_BASE_URL}/devices`);

    usersCountElement.textContent = users.length;
    devicesCountElement.textContent = devices.length;

    renderDevicesTypeChart(devices);
    renderDevicesPieChart(devices);
  } catch (error) {
    usersCountElement.textContent = "!";
    devicesCountElement.textContent = "!";

    console.error("Errore nel caricamento dashboard:", error);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  loadDashboardCounts();
});
