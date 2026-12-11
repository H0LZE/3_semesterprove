// ---------- Fælles bookinglagring ----------
// Alle valg gemmes samlet under denne nøgle. Når et trin opdaterer sit felt,
// bevares de øvrige bookingoplysninger fra det eksisterende objekt.
const bookingStorageKey = "kafBooking";
const guestForm = document.querySelector(".booking-guest-form");

// ---------- Gæstetrinnet ----------
// Denne formular findes kun på guests.html. Resten af scriptet kan derfor
// også indlæses på de andre sider uden at køre gæstelogik dér.
if (guestForm) {
    const guestOptions = guestForm.querySelectorAll('input[name="guests"]');

    // Hent tidligere valg, så gæsteantallet stadig er markeret ved genbesøg.
    let bookingData = {};

    // localStorage indeholder JSON-tekst; ved første besøg eller ugyldig JSON
    // bruges et tomt objekt, som kan udvides med gæstevalget.
    try {
        bookingData = JSON.parse(localStorage.getItem(bookingStorageKey)) || {};
    } catch {
        bookingData = {};
    }

    const savedGuests = String(bookingData.guests || "");
    // Gendan kun en værdi, der stadig findes blandt sidens valgmuligheder.
    const hasSavedGuests = [...guestOptions].some((option) => option.value === savedGuests);

    if (hasSavedGuests) {
        guestOptions.forEach((option) => {
            option.checked = option.value === savedGuests;
        });
    }

    // Gem gæsteantallet som et tal i den fælles bookingpost.
    const saveGuests = () => {
        const selectedGuests = guestForm.querySelector('input[name="guests"]:checked');

        if (!selectedGuests) return;

        bookingData.guests = Number(selectedGuests.value);
        localStorage.setItem(bookingStorageKey, JSON.stringify(bookingData));
    };

    guestOptions.forEach((option) => {
        option.addEventListener("change", saveGuests);
    });

    // Gem også ved fortsæt, så det valgte antal er lagret før næste side åbnes.
    guestForm.addEventListener("submit", saveGuests);
}

// ---------- Datotrinnet ----------
// Datoformularen findes kun på date.html, hvor valget gemmes og gendannes.
const dateForm = document.querySelector("[data-booking-date-form]");

if (dateForm) {
    const dateOptions = dateForm.querySelectorAll('input[name="date"]');
    // Læs det fælles objekt, så ændring af dato ikke overskriver gæster eller tid.
    let dateBookingData = {};

    // Parse den eksisterende bookingpost, eller start tomt, hvis den ikke kan læses.
    try {
        dateBookingData = JSON.parse(localStorage.getItem(bookingStorageKey)) || {};
    } catch {
        dateBookingData = {};
    }

    const savedDate = String(dateBookingData.date || "");
    // Gendan kun datoer, der findes på kalenderen og ikke er deaktiverede.
    const hasSavedDate = [...dateOptions].some((option) => option.value === savedDate && !option.disabled);

    if (hasSavedDate) {
        dateOptions.forEach((option) => {
            option.checked = option.value === savedDate;
        });
    }

    // Gem datoens ISO-værdi i samme post, som de andre trin bruger.
    const saveDate = () => {
        const selectedDate = dateForm.querySelector('input[name="date"]:checked');

        if (!selectedDate) return;

        dateBookingData.date = selectedDate.value;

        try {
            localStorage.setItem(bookingStorageKey, JSON.stringify(dateBookingData));
        } catch {
            // Datoen forbliver valgt i formularen, selv hvis browseren afviser lagring.
        }
    };

    // Gem straks ved valg og igen ved fortsæt, før time.html åbnes.
    dateForm.querySelectorAll('input[name="date"]').forEach((dateOption) => {
        dateOption.addEventListener("change", saveDate);
    });

    dateForm.addEventListener("submit", saveDate);
}

// ---------- Tidstrinnet ----------
// Tidsvælgeren findes kun på time.html, hvor valget gendannes og gemmes.
const timeForm = document.querySelector("[data-booking-time-form]");

if (timeForm) {
    const timeOptions = timeForm.querySelectorAll('input[name="time"]');
    // Bevar gæsteantal og dato, når tidsvalget indlæses eller ændres.
    let timeBookingData = {};

    // Parse den eksisterende bookingpost, eller start tomt, hvis den ikke kan læses.
    try {
        timeBookingData = JSON.parse(localStorage.getItem(bookingStorageKey)) || {};
    } catch {
        timeBookingData = {};
    }

    const savedTime = String(timeBookingData.time || "");
    // Find den statiske radioknap, der svarer til det tidligere gemte tidspunkt.
    const savedTimeOption = [...timeOptions].find((option) => option.value === savedTime);

    if (savedTimeOption) {
        savedTimeOption.checked = true;
    }

    // Gem tidspunktet i samme bookingpost, så det overlever navigation og genindlæsning.
    const saveTime = () => {
        const selectedTime = timeForm.querySelector('input[name="time"]:checked');

        if (!selectedTime) return;

        timeBookingData.time = selectedTime.value;

        try {
            localStorage.setItem(bookingStorageKey, JSON.stringify(timeBookingData));
        } catch {
            // Tidspunktet forbliver valgt i formularen, selv hvis browseren afviser lagring.
        }
    };

    // Gem ved valg og ved fortsæt, før kontaktoplysningerne åbnes.
    timeOptions.forEach((timeOption) => {
        timeOption.addEventListener("change", saveTime);
    });

    timeForm.addEventListener("submit", saveTime);
}

// ---------- Bookingoversigt på kontakt- og bekræftelsessiderne ----------
// Begge sider har faste felter i HTML; dette afsnit udfylder kun deres tekst.
// Data læses uden at blive skrevet tilbage eller slettet på disse sider.
const bookingSummary = document.querySelector(".booking-summary, .booking-confirmation-summary");

if (bookingSummary) {
    // Hent den fælles bookingpost. En ugyldig eller manglende post vises som tomme felter.
    let summaryBookingData = {};

    // Oversigtssiderne læser data, men ændrer ikke den gemte bookingpost.
    try {
        summaryBookingData = JSON.parse(localStorage.getItem(bookingStorageKey)) || {};
    } catch {
        summaryBookingData = {};
    }

    const guestCount = Number(summaryBookingData.guests);
    const guestSummary = bookingSummary.querySelector('[data-booking-value="guests"]');
    const dateSummary = bookingSummary.querySelector('[data-booking-value="date"]');
    const timeSummary = bookingSummary.querySelector('[data-booking-value="time"]');
    const savedDate = String(summaryBookingData.date || "");
    // Kalenderen gemmer datoen som YYYY-MM-DD, så formatet kontrolleres før formatering.
    const dateParts = savedDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    // Vis ental for én gæst og flertal for de øvrige antal.
    if (Number.isFinite(guestCount) && guestCount > 0) {
        guestSummary.textContent = `${guestCount} ${guestCount === 1 ? "person" : "personer"}`;
    }

    if (dateParts) {
        const [, year, month, day] = dateParts;
        // Brug lokal middag for at undgå, at tidszoneforskelle flytter datoen til dagen før.
        const date = new Date(Number(year), Number(month) - 1, Number(day), 12);

        if (!Number.isNaN(date.getTime())) {
            dateSummary.textContent = new Intl.DateTimeFormat("da-DK", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(date);
        }
    }

    if (summaryBookingData.time) {
        const savedTime = String(summaryBookingData.time);
        // Kontaktoversigten viser det gemte valg; bekræftelsen viser kun starttidspunktet.
        const displayTime = timeSummary.dataset.bookingTimeFormat === "start"
            ? savedTime.split(/\s*[–—-]\s*/)[0].trim()
            : savedTime;

        timeSummary.textContent = displayTime;
    }
}

// ---------- Ryd bookingdata ved hjemnavigation ----------
// Der ryddes ikke data ved sideindlæsning: bookingposten skal kunne vises her.
const clearBookingLink = document.querySelector("[data-clear-booking]");

if (clearBookingLink) {
    clearBookingLink.addEventListener("click", (event) => {
        // Vent med linkets standardnavigation, så bookingposten slettes først.
        event.preventDefault();

        try {
            // Fjern kun bookingens egen nøgle, ikke andre applikationsdata i localStorage.
            localStorage.removeItem(bookingStorageKey);
        } finally {
            // Fortsæt til forsiden, også hvis browserens lagring ikke kan tilgås.
            window.location.href = clearBookingLink.href;
        }
    });
}
