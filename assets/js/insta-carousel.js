(() => {
	// Finder sektionen og dens dele via data-attributter, så scriptet ikke afhænger af præsentationsklasser.
	const carousel = document.querySelector("[data-insta-carousel]"); // Sektionens rod, der afgrænser alle opslag og knapper.
	const viewport = carousel?.querySelector("[data-insta-viewport]"); // Det synlige vindue, som kan rulle på mobil.
	const track = carousel?.querySelector("[data-insta-track]"); // Rækken, hvor opslag og loop-kopier bliver indsat.
	const previousButton = carousel?.querySelector("[data-insta-previous]"); // Desktopknap til ét trin baglæns.
	const nextButton = carousel?.querySelector("[data-insta-next]"); // Desktopknap til ét trin fremad.
	// Stop tidligt, hvis HTML-strukturen mangler, så resten af scriptet ikke forsøger at bruge tomme referencer.
	if (!carousel || !viewport || !track) {
		return;
	}

	// Opretter ét klikbart Instagram-kort ud fra JSON-data; samme funktion bruges til loop-kopier.
	const cardTemplate = (post, clone = false) => { // post er ét JSON-opslag; clone markerer en ikke-interaktiv visuel kopi.
		const card = document.createElement("a");
		card.className = "insta-card";
		card.href = post.url; // Hele kortet åbner opslagets egen adresse fra JSON-filen.
		card.target = "_blank"; // Instagram åbnes i en separat fane.
		card.rel = "noopener noreferrer"; // Den nye fane får ikke adgang til siden, der åbnede den.
		card.setAttribute("aria-label", "Se KAF Husets opslag på Instagram");
		if (clone) {
			// Kopier er kun visuelle; skjul dem for hjælpemidler og tastaturfokus.
			card.setAttribute("aria-hidden", "true");
			card.tabIndex = -1;
		}

		const image = document.createElement("img");
		// Både foto og ikon kommer fra opslagets egne JSON-stier; ikonets tomme alt gør det dekorativt.
		image.src = post.image;
		image.alt = "";
		image.loading = clone ? "lazy" : "eager"; // Prioritér de synlige originaler, og hent loop-kopier efter behov.

		const icon = document.createElement("img");
		icon.className = "insta-card-icon";
		icon.src = post.icon; // Ikonstiens værdi kommer fra samme JSON-post som billedet.
		icon.alt = "";
		icon.setAttribute("aria-hidden", "true");
		card.append(image, icon);
		return card;
	};

	// Hent opslagene fra projektets JSON-fil uden at hardcode indhold i HTML eller scriptet.
	fetch("assets/data/insta-post.json")
		.then((response) => {
			// fetch afviser ikke automatisk ved HTTP-fejl, så kontrollér status før JSON læses.
			if (!response.ok) {
				throw new Error(`Instagram-opslag kunne ikke indlæses (${response.status}).`);
			}
			return response.json(); // Gør JSON-listen til JavaScript-data, som næste trin kan validere.
		})
		.then((posts) => {
			// Kontrollér både datastruktur og de felter, som et klikbart kort behøver.
			if (!Array.isArray(posts)) {
				throw new Error("Instagram-data skal være en liste af opslag.");
			}
			// Ignorér ufuldstændige poster og links uden for Instagram, så kortene altid har deres nødvendige indhold.
			const validPosts = posts.filter((post) => post
				&& post.id
				&& post.image
				&& post.icon
				&& typeof post.url === "string"
				&& post.url.startsWith("https://www.instagram.com/"));
			if (!validPosts.length) {
				throw new Error("Ingen gyldige Instagram-opslag blev fundet.");
			}

			// Opret de rigtige opslag én gang og kopier rækken på hver side til en sømløs loop.
			const cards = validPosts.map((post) => cardTemplate(post)); // De originale opslag, som brugeren kan fokusere og åbne.
			const count = cards.length; // Antallet bruges til at beregne indeks ved loopets to ender.
			const leadingCopies = count > 1 ? validPosts.map((post) => cardTemplate(post, true)) : []; // Kopier før originalerne til baglæns loop.
			const trailingCopies = count > 1 ? validPosts.map((post) => cardTemplate(post, true)) : []; // Kopier efter originalerne til fremadgående loop.
			track.replaceChildren(...leadingCopies, ...cards, ...trailingCopies); // Rækkefølgen giver plads til at loop'e i begge retninger.
			if (count === 1) {
				// Et enkelt opslag kan ikke skifte; centrer det efter browseren har beregnet layoutet.
				requestAnimationFrame(() => {
					const card = track.children[0];
					const center = card.getBoundingClientRect().left + card.offsetWidth / 2;
					viewport.scrollLeft += center - (viewport.getBoundingClientRect().left + viewport.clientWidth / 2);
				});
				return;
			}

			// Midterkopien er udgangspunktet; kopierne før og efter den bruges ved overgang over loopets kanter.
			const firstOriginalIndex = count; // De første count elementer er kopier; originalrækken begynder derefter.
			let currentIndex = firstOriginalIndex; // Holder styr på det kort, der aktuelt skal stå i midten.
			// Hver timer har sit eget formål: autoplay, afslutning af touch-snap og forsinket genstart.
			let autoplayTimer; // Timeren før næste automatiske trin.
			let settleTimer; // Timeren, der afgør hvornår touch-rulning er faldet til ro.
			let resumeTimer; // Ekstra pause efter snap, før automatisk navigation starter igen.
			let animationFrame; // Id'et gør det muligt at afbryde animationen ved touch eller resize.
			let animationStart; // Tidspunktet for animationens første frame bruges til at beregne dens forløb.
			let previousSnapType; // Den oprindelige snap-indstilling gemmes og sættes tilbage efter bevægelsen.
			// paused beskytter et aktivt touch; moving forhindrer overlappende kortskift.
			let paused = false; // Er true fra berøringens start, til brugeren slipper.
			let moving = false; // Låser nye automatiske eller manuelle trin, mens et kort flytter sig.
			// Respekter systemets bevægelsesvalg, og brug samme lg-grænse som desktopstylingen.
			const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)"); // Slår animationen fra, hvis brugeren ønsker mindre bevægelse.
			const desktop = window.matchMedia("(min-width: 992px)"); // Skelner touch-scroll på mobil fra desktoplayoutet med knapper.

			// Beregn hvor langt viewportet skal rulle, så midten af det valgte kort rammer viewportets midte.
			function cardScrollPosition(index) {
				const card = track.children[index];
				if (!card) {
					return null;
				}
				const cardCenter = card.getBoundingClientRect().left + card.offsetWidth / 2;
				const viewportCenter = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
				return viewport.scrollLeft + cardCenter - viewportCenter;
			}

			// Sætter et kort præcist i midten; bruges ved start, snap og den lydløse loop-korrektion.
			function centerCard(index) {
				const target = cardScrollPosition(index);
				if (target === null) {
					return;
				}
				viewport.scrollLeft = target;
			}

			// Planlægger kun én autoplay-ad gangen; clearTimeout forhindrer gentagne swipes i at stable timere.
			function scheduleAutoplay() {
				clearTimeout(autoplayTimer);
				if (!paused && !reducedMotion.matches && count > 1) {
					autoplayTimer = setTimeout(() => moveBy(1), 2200);
				}
			}

			// Flytter et aktivt indeks væk fra klonrækken og ind på det tilsvarende originale kort uden synligt skift.
			function normalizeLoopIndex() {
				if (currentIndex < firstOriginalIndex) {
					currentIndex += count;
					centerCard(currentIndex);
				} else if (currentIndex >= firstOriginalIndex + count) {
					currentIndex -= count;
					centerCard(currentIndex);
				}
			}

			// Afslutter en bevægelse, gendanner mobilens snap og starter først derefter næste autoplay-ventetid.
			function finishMove() {
				clearTimeout(settleTimer);
				cancelAnimationFrame(animationFrame);
				animationFrame = undefined;
				animationStart = undefined;
				viewport.style.scrollSnapType = previousSnapType || "";
				previousSnapType = undefined;
				moving = false;
				normalizeLoopIndex();
				scheduleAutoplay();
			}

			// Flytter scrollpositionen over 900 ms med rolig acceleration og opbremsning.
			function animateToCard(index, time) {
				if (animationStart === undefined) {
					animationStart = time;
				}
				const progress = Math.min((time - animationStart) / 900, 1); // Begræns forløbet til intervallet 0–1 over 900 ms.
				// Kurven starter og slutter langsomt, så skiftet opleves som en sammenhængende bevægelse.
				const easedProgress = progress < 0.5
					? 4 * progress ** 3
					: 1 - ((-2 * progress + 2) ** 3) / 2;
				viewport.scrollLeft = animationFrom + (animationTo - animationFrom) * easedProgress;
				if (progress < 1) {
					animationFrame = requestAnimationFrame((nextTime) => animateToCard(index, nextTime));
					return;
				}
				centerCard(index);
				finishMove();
			}

			let animationFrom; // Startpositionen for den aktuelle bevægelse.
			let animationTo; // Slutpositionen, hvor målkortet står midt i viewportet.

			// Finder kortet tættest på midten efter et swipe, retter det præcist ind og venter før autoplay genoptages.
			function settleTouch() {
				clearTimeout(settleTimer);
				currentIndex = nearestCardIndex();
				normalizeLoopIndex();
				centerCard(currentIndex);
				moving = false;
				clearTimeout(resumeTimer);
				resumeTimer = setTimeout(scheduleAutoplay, 900);
			}

			// Flytter ét kort frem eller tilbage; autoplay og desktopknapper bruger samme funktion.
			function moveBy(direction) {
				if (moving) {
					return;
				}
				clearTimeout(autoplayTimer);
				clearTimeout(resumeTimer);
				currentIndex += direction;
				moving = true;
				animationTo = cardScrollPosition(currentIndex);
				if (reducedMotion.matches) {
					// Ved reduceret bevægelse springes animationen over, men centrering og loop bevares.
					centerCard(currentIndex);
					finishMove();
					return;
				}
				animationFrom = viewport.scrollLeft;
				animationStart = undefined;
				// Slå CSS-snap fra mens JavaScript animerer, så browseren ikke kæmper om positionen.
				previousSnapType = viewport.style.scrollSnapType;
				viewport.style.scrollSnapType = "none";
				animationFrame = requestAnimationFrame((time) => animateToCard(currentIndex, time));
			}

			// Bruges efter touch-rulning til at vælge kortet med mindst afstand til viewportets centrum.
			function nearestCardIndex() {
				const center = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
				let nearestIndex = currentIndex;
				let nearestDistance = Infinity;
				[...track.children].forEach((card, index) => {
					const distance = Math.abs(card.getBoundingClientRect().left + card.offsetWidth / 2 - center);
					if (distance < nearestDistance) {
						nearestIndex = index;
						nearestDistance = distance;
					}
				});
				return nearestIndex;
			}

			// På mobil venter vi på, at scrollen står stille; først da beregnes snapkortet.
			viewport.addEventListener("scroll", () => {
				if (desktop.matches || paused || moving) {
					return;
				}
				clearTimeout(settleTimer);
				settleTimer = setTimeout(settleTouch, 180);
			}, { passive: true });

			// Sæt autoplay på pause ved berøring, og afbryd en igangværende animation, så swipe får forrang.
			viewport.addEventListener("pointerdown", (event) => {
				if (event.pointerType === "touch") {
					paused = true;
					clearTimeout(autoplayTimer);
					clearTimeout(settleTimer);
					clearTimeout(resumeTimer);
					cancelAnimationFrame(animationFrame);
					animationFrame = undefined;
					animationStart = undefined;
					viewport.style.scrollSnapType = previousSnapType || "";
					previousSnapType = undefined;
					moving = false;
				}
			});
			// Efter slip ventes der på browserens snap; timeouten er reserve, hvis der ikke kommer flere scroll-events.
			viewport.addEventListener("pointerup", (event) => {
				if (event.pointerType !== "touch") {
					return;
				}
				paused = false;
				clearTimeout(settleTimer);
				settleTimer = setTimeout(settleTouch, 650);
			});
			// En afbrudt berøring følger samme afslutning, så autoplay ikke efterlades permanent på pause.
			viewport.addEventListener("pointercancel", (event) => {
				if (event.pointerType !== "touch") {
					return;
				}
				paused = false;
				clearTimeout(settleTimer);
				settleTimer = setTimeout(settleTouch, 650);
			});
			// Desktopknapperne sender henholdsvis -1 og +1 til den fælles ét-kort-navigation.
			previousButton?.addEventListener("click", () => moveBy(-1));
			nextButton?.addEventListener("click", () => moveBy(1));
			// Ved ændret viewportbredde genberegnes centreringen, så kortet bliver i midten.
			window.addEventListener("resize", () => {
				cancelAnimationFrame(animationFrame);
				animationStart = undefined;
				moving = false;
				viewport.style.scrollSnapType = previousSnapType || "";
				previousSnapType = undefined;
				centerCard(currentIndex);
			});
			// Ryd op i ventende arbejde, hvis brugeren forlader siden mens en timer eller animation kører.
			window.addEventListener("pagehide", () => {
				clearTimeout(autoplayTimer);
				clearTimeout(settleTimer);
				clearTimeout(resumeTimer);
				cancelAnimationFrame(animationFrame);
			}, { once: true });

			// Vent én frame, så billedkortene har målbare dimensioner, før startkortet centreres.
			requestAnimationFrame(() => {
				centerCard(currentIndex);
				scheduleAutoplay();
			});
		})
		// Log indlæsnings- og dataproblemer, så en tom carousel kan diagnosticeres uden at stoppe resten af siden.
		.catch((error) => console.error("#KAFHUSET-carousel:", error));
})();
