// Za obavještenja
let alertCheckInterval = null;

// Učitavanje obavještenja iz LocalStorage
function ucitajAlertove() {
  const saved = localStorage.getItem("alerts");
  return saved ? JSON.parse(saved) : [];
}

// Čuvanje obavještenja
function sacuvajAlertove(alerts) {
  localStorage.setItem("alerts", JSON.stringify(alerts));
}

// Kreiranje novog obavještenja
function kreirajAlert() {
  const valuta = document.getElementById("alert-currency").value;
  const uslov = document.getElementById("alert-condition").value;
  const cilj = parseFloat(document.getElementById("alert-target").value);

  if (!cilj || cilj <= 0) {
    alert("Unesite validnu ciljanu vrijednost!");
    return;
  }

  // Zahtijevanje dozvole za notifikacije
  if (Notification.permission === "default") {
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        dodajAlert(valuta, uslov, cilj);
      } else {
        alert("Morate omogućiti notifikacije da biste koristili obavještenja!");
      }
    });
  } else if (Notification.permission === "granted") {
    dodajAlert(valuta, uslov, cilj);
  } else {
    alert("Obavještenja su blokirane. Omogućite ih u postavkama browsera.");
  }
}
// Dodavanje obavještenja
function dodajAlert(valuta, uslov, cilj) {
  const alerts = ucitajAlertove();

  const noviAlert = {
    id: Date.now(),
    valuta: valuta,
    uslov: uslov,
    cilj: cilj,
    aktivan: true,
    kreiran: new Date().toISOString(),
  };

  alerts.push(noviAlert);
  sacuvajAlertove(alerts);

  // Restartovanje forme
  document.getElementById("alert-target").value = "";

  // Prikaz obavještenja
  prikaziAlertove();

  // Pokretanje provjere ako nije već pokrenuta
  if (!alertCheckInterval) {
    zapocniProvjeruAlertova();
  }

  // Potvrda obavještenja
  pokaziObavestenje(
    "✅ Obavještenje je napravljeno",
    `Bićete obavješteni kad ${valuta} bude ${
      uslov === "above" ? "iznad" : "ispod"
    } ${cilj.toFixed(2)} EUR`
  );
}

// Uklanjanje obavještenja
function ukloniAlert(id) {
  let alerts = ucitajAlertove();
  alerts = alerts.filter((alert) => alert.id !== id);
  sacuvajAlertove(alerts);
  prikaziAlertove();

  // Zaustavi provjeru ako nema više obavještenja
  if (alerts.length === 0) {
    zaustaviProvjeruAlertova();
  }
}

// Prikaz obavještenja
function prikaziAlertove() {
  const alerts = ucitajAlertove();
  const container = document.getElementById("alerts-container");

  if (alerts.length === 0) {
    container.innerHTML =
      '<p class="empty-state">Nema aktivnih obavještenja</p>';
    return;
  }

  container.innerHTML = "";

  alerts.forEach((alert) => {
    const uslovTekst = alert.uslov === "above" ? "Iznad" : "Ispod";

    const div = document.createElement("div");
    div.className = "alert-item";
    div.innerHTML = `
            <div class="alert-info">
                <h4>🔔 ${alert.valuta} ${uslovTekst} ${alert.cilj.toFixed(
      2
    )} EUR</h4>
                <p style="font-size: 14px; color: #666; margin-top: 5px;">
                    Kreiran: ${new Date(alert.kreiran).toLocaleDateString(
                      "sr-Latn",
                      {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                </p>
            </div>
            <button class="btn-remove" onclick="ukloniAlert(${alert.id})">
                🗑️ Ukloni
            </button>
        `;
    container.appendChild(div);
  });
}

// Provjera obavještenja
function provjeriAlertove() {
  const podaci = window.istorijski_podaci || istorijski_podaci;

  if (!podaci || !podaci.istorija) return;

  const alerts = ucitajAlertove();
  if (alerts.length === 0) return;

  const poslednji_dan = podaci.istorija[podaci.istorija.length - 1];

  alerts.forEach((alert) => {
    if (!alert.aktivan) return;

    const trenutnaVrijednost = 1 / poslednji_dan[alert.valuta]; // EUR po jedinici valute

    let ispunjen = false;

    if (alert.uslov === "above" && trenutnaVrijednost >= alert.cilj) {
      ispunjen = true;
    } else if (alert.uslov === "below" && trenutnaVrijednost <= alert.cilj) {
      ispunjen = true;
    }

    if (ispunjen) {
      // Slanje obavještenja
      const uslovTekst = alert.uslov === "above" ? "iznad" : "ispod";
      pokaziBrowserNotifikaciju(
        `🔔 Alert: ${alert.valuta}`,
        `${alert.valuta} je sada ${uslovTekst} ${alert.cilj.toFixed(
          2
        )} EUR!\nTrenutna vrijednost: ${trenutnaVrijednost.toFixed(2)} EUR`
      );

      // Deaktiviraj obavještenje (jednokratno obavještenje)
      alert.aktivan = false;
    }
  });

  // Sačuvaj ažurirana obavještenja
  sacuvajAlertove(alerts);

  // Ukloni neaktivna obavještenja nakon 5 sekundi
  setTimeout(() => {
    let alerts = ucitajAlertove();
    const aktivniAlerts = alerts.filter((a) => a.aktivan);
    sacuvajAlertove(aktivniAlerts);
    prikaziAlertove();

    // Zaustavi provjeru ako nema više aktivnih
    if (aktivniAlerts.length === 0) {
      zaustaviProvjeruAlertova();
    }
  }, 5000);
}

// Browser notifikacija
function pokaziBrowserNotifikaciju(naslov, tekst) {
  if (Notification.permission === "granted") {
    new Notification(naslov, {
      body: tekst,
      icon: "💱",
      badge: "🔔",
      vibrate: [200, 100, 200],
    });

    // Audio feedback
    try {
      const audio = new Audio(
        "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZizcIGWi77eefTRAMUKfj8LZjHAY4ktfyyXstBSF2xvDej0QKGV+16+yrWBQLRp/g8r5sIQUrlM3z2Yo4CBppu+7qoE4RDlOo5O+2Zh0GOJPb88l8LgUldsnw45FGChoWXrTp66hVFApHoODyvmwhBSuBzvLZizgIG2m77uqgThEOU6jk77ZmHQY4ktvzyXwuBSV2yfDjkUYKGhZetOnrqFUUC0ef4O+9ayEFKoHO8N2MNwgcab3t6qBOEQ5TqOPwtmYdBjiS2/PJfC4FJXbJ8OORRgoaFl606euoVRQLR5/g771rIQUqgc7w3Yw3CBlou+3poE4RDlOo4/C2Zh0GOJLb88l8LgUkdsjw45FGChoWXrTp66hVFApHoN/yvW0hBSuBzvDeiz cIGmm77eSgTRENU6nj8LhnHQY4k9vzyXwuBSV2yPDhkUYKGRZetOnrqFUUCkef4PK+bSEFK4HN8t2LNwgbabvt6qFOEQ5UqOPvtmcdBjiT2/PJfC4FJXbI8OORRgoZFl616uuoVRQLSJ/h8r5sIQUrgs7y3Ys3CBpqvO3qoU4RDlSp5O+2Zx0GOJPZ88p8LgUldsjw4pFGChkWXrXq66hWFAtHn+Hyvh4d"
      );
      audio.play();
    } catch (e) {
      // Audio nije dostupan
    }
  }
}

// In-app notifikacija (fallback)
function pokaziObavestenje(naslov, tekst) {
  console.log(`${naslov}: ${tekst}`);
}

// Pokretanje provjere obavještenja
function zapocniProvjeruAlertova() {
  // Provjera svakih 30 sekundi
  alertCheckInterval = setInterval(provjeriAlertove, 30000);
}

// Zaustavljanje provjere
function zaustaviProvjeruAlertova() {
  if (alertCheckInterval) {
    clearInterval(alertCheckInterval);
    alertCheckInterval = null;
  }
}

// Inicijalizacija
document.addEventListener("DOMContentLoaded", function () {
  // Prikaz obavještenja
  prikaziAlertove();

  // Pokretanje provjere ako ima aktivnih obavještenja
  const alerts = ucitajAlertove();
  if (alerts.length > 0) {
    zapocniProvjeruAlertova();
  }

  // Zahtijevanje dozvole za obavještenja odmah
  if (Notification.permission === "default") {
    setTimeout(() => {
      Notification.requestPermission();
    }, 2000);
  }
});

// Čišćenje
window.addEventListener("beforeunload", () => {
  zaustaviProvjeruAlertova();
});

// Exportovanje
window.kreirajAlert = kreirajAlert;
window.ukloniAlert = ukloniAlert;
