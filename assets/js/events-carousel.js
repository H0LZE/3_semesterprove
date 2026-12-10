(() => {
	// DET DE' SKER-carousellen binder HTML-markup, CSS-klasser og inline CSS-sammen:
	// HTML leverer kort, viewport og prikker; SCSS tegner det aktive kort og animerer sporet.
	// Her håndteres kloning, centrering, uendelige skift, swipe, autoplay og skiftet til desktopgrid.
	// Bevægelse går gennem en kø, så input og CSS-transitioner aldrig flytter sporet på samme tid.
	const carousel = document.querySelector("[data-events-carousel]");
	if (!carousel || carousel.dataset.carouselReady === "true") {
		return;
	}

	// Markupreferencerne slås op én gang, fordi alle efterfølgende beregninger bruger samme elementer.
	const track = carousel.querySelector("[data-events-track]");
	const viewport = carousel.querySelector("[data-events-viewport]");
	const dots = [...carousel.querySelectorAll(".events-dot")];
	const originals = track ? [...track.children] : [];
	if (!track || !viewport || originals.length < 2 || dots.length !== originals.length) {
		return;
	}

	// Guardet øverst og dette flag gør initialiseringen idempotent, så events ikke bindes to gange.
	carousel.dataset.carouselReady = "true";
	// lg matcher SCSS' desktopgrid; reduceret bevægelse slår autoplay fra og CSS fjerner transitions.
	const desktop = window.matchMedia("(min-width: 992px)");
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	// Én AbortController samler lytterne, så de kan fjernes samlet, når siden forlades.
	const events = new AbortController();
	// To kopier i hver ende giver plads til at glide én plads forbi hvert originalt endekort.
	const cloneCards = [
		...originals.slice(-2).map((card) => card.cloneNode(true)),
		...originals.slice(0, 2).map((card) => card.cloneNode(true)),
	];
	cloneCards.forEach((clone) => {
		clone.dataset.eventsClone = "true";
		// Kopierne er kun til den visuelle overgang og skal ikke læses som ekstra indhold.
		clone.setAttribute("aria-hidden", "true");
	});
	track.prepend(...cloneCards.slice(0, 2));
	track.append(...cloneCards.slice(2));

	// Trackrækkefølgen bliver: to afsluttende kopier, originaler, to indledende kopier.
	const cloneCount = 2;
	// Start på det midterste originalkort; de to foranstillede kopier ligger før indeks 2.
	let index = cloneCount + 1;
	// Aktivt DOM-kort og dets indeks blandt originalerne holdes adskilt, fordi aktivt kort kan være en kopi.
	let activeCard;
	let activeLogicalIndex;
	// Fortegnet vendes ved hvert kortskift for at skifte kortenes aktive rotation mellem højre og venstre.
	let nextRotation = 1;
	// Timer og startpunkt for touchinput genbruges, så der kun findes én autoplay-plan ad gangen.
	let autoplayTimer;
	let pointerStart;
	// Køen gemmer swipe- eller prikinput, der kommer mens en tidligere overgang stadig kører.
	const moveQueue = [];
	// Disse flag beskytter transitionrækkefølgen og udskyder centrering, hvis viewport ændres midt i et skift.
	let transitionPending = false;
	let recenterAfterMove = false;
	// Akkumuleret vandret forskydning for tracket; bruges også ved lydløs flytning fra klon til original.
	let offset = 0;
	// Reference til en ventende frame ved breakpointskift, så forældet centrering kan annulleres.
	let animationFrame;
	// Autoplay sættes på pause, mens musen er over sektionen.
	let autoplayPaused = false;

	// Spejler aktivt originalindeks i prikkerne; bruges også når den synlige slide er en klon.
	function updateDots() {
		dots.forEach((dot, dotIndex) => {
			const active = dotIndex === activeLogicalIndex;
			dot.classList.toggle("is-active", active);
			dot.setAttribute("aria-current", active ? "true" : "false");
		});
	}

	// Markerer trackets kort som aktivt og opdaterer logisk indeks, prikker og rotationsvariabel.
	// Bruges ved hvert skift og initialisering; animate=false anvendes ved lydløs opsætning.
	function activateCard(cardIndex, animate = true) {
		// Indeks i tracket omregnes til et indeks blandt originalkortene for at opdatere prikkerne.
		const logicalIndex = (cardIndex - cloneCount + originals.length) % originals.length;
		if (logicalIndex === activeLogicalIndex) {
			return;
		}

		activeCard?.classList.remove("is-active");
		activeCard = track.children[cardIndex];
		if (!animate) {
			// Ved første opsætning og ændret skærmbredde springes kortets skalering over.
			activeCard.style.transition = "none";
		}
		// Rotationstegnet skifter for hvert aktivt kort, så kortene vipper skiftevis hver vej.
		activeCard.style.setProperty("--events-rotation", `${nextRotation * 3}deg`);
		nextRotation *= -1;
		activeCard.classList.add("is-active");
		activeLogicalIndex = logicalIndex;
		updateDots();
		if (!animate) {
			activeCard.getBoundingClientRect();
			activeCard.style.removeProperty("transition");
		}
	}

	// Måler viewportets og kortets centre og flytter sporet med forskellen, så det valgte kort står i midten.
	// DOM-målingen holder centreringen stabil, selv når kortbredden ændres med skærmstørrelsen.
	function centerCard() {
		const card = track.children[index];
		if (!card) {
			return;
		}
		const viewportCenter = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
		const cardRect = card.getBoundingClientRect();
		const cardCenter = cardRect.left + cardRect.width / 2;
		// Den akkumulerede forskydning tager højde for tidligere flytninger og holder aktivkortet centreret.
		offset += viewportCenter - cardCenter;
		track.style.transform = `translateX(${offset}px)`;
	}

	// Centrerer uden glidning ved første rendering og resize, hvor bevægelse fra en gammel position er uønsket.
	function centerWithoutTransition() {
		track.style.transition = "none";
		centerCard();
		track.getBoundingClientRect();
		track.style.removeProperty("transition");
	}

	// Fjerner den ene planlagte autoplay-timeout før brugerinput eller før en ny timeout oprettes.
	function stopAutoplay() {
		clearTimeout(autoplayTimer);
		autoplayTimer = undefined;
	}

	// Planlægger næste automatiske skift, når mobiltilstand, bevægelsesvalg og køtilstand tillader det.
	// Timeren startes først igen, når den aktuelle transition og ventende input er afsluttet.
	function startAutoplay() {
		stopAutoplay();
		if (desktop.matches || reducedMotion.matches || autoplayPaused || transitionPending || moveQueue.length) {
			return;
		}
		autoplayTimer = setTimeout(() => queueMove(1), 5000);
	}

	// Afslutter et skift, normaliserer en eventuel endeklon og udfører udskudt resize-centrering.
	// Kaldes ved transitionend eller straks, hvis CSS ikke har en aktiv transform-transition.
	function settleMove() {
		const atLastLeadingClone = index === cloneCount - 1;
		const atFirstTrailingClone = index === cloneCount + originals.length;
		if (atLastLeadingClone || atFirstTrailingClone) {
			resetClonePosition();
		}
		transitionPending = false;
		if (recenterAfterMove) {
			recenterAfterMove = false;
			centerWithoutTransition();
		}
	}

	// Udfører næste input, når sporet er ledigt; desktop bruger et statisk grid og ignorerer køen.
	// Efter hvert skift venter funktionen på transitionend, før den behandler næste køelement.
	function processMoveQueue() {
		if (transitionPending || desktop.matches) {
			return;
		}

		// Behandl ét skift ad gangen; hurtige swipes lægges i kø, indtil den aktuelle transition er færdig.
		while (moveQueue.length) {
			const move = moveQueue.shift();
			const nextIndex = move.type === "slide"
				? cloneCount + move.logicalIndex
				: index + move.direction;
			const nextLogicalIndex = (nextIndex - cloneCount + originals.length) % originals.length;
			if (nextLogicalIndex === activeLogicalIndex) {
				continue;
			}

			index = nextIndex;
			transitionPending = true;
			activateCard(index);
			centerCard();

			// Uden en aktiv CSS-transition skal køen afsluttes direkte, da transitionend ellers aldrig kommer.
			const trackStyle = getComputedStyle(track);
			const hasTransformTransition = trackStyle.transitionProperty
				.split(",")
				.some((property) => property.trim() === "transform")
				&& trackStyle.transitionDuration
					.split(",")
					.some((duration) => Number.parseFloat(duration) > 0);
			if (hasTransformTransition) {
				return;
			}

			settleMove();
		}
		startAutoplay();
	}

	// Lægger et swipe eller autoplay-trin i kø; retningen angiver frem eller tilbage gennem kortene.
	// Autoplay stoppes straks, så den ikke føjer ekstra bevægelse til brugerens input.
	function queueMove(direction) {
		if (desktop.matches) {
			return;
		}
		moveQueue.push({ type: "step", direction });
		stopAutoplay();
		processMoveQueue();
	}

	// Lægger prikvalg i samme kø som swipe, så direkte valg følger samme overgangsforløb.
	function queueSlide(logicalIndex) {
		if (desktop.matches) {
			return;
		}
		moveQueue.push({ type: "slide", logicalIndex });
		stopAutoplay();
		processMoveQueue();
	}

	// Fortsætter køen efter trackets transform-transition; andre transitionend-events ignoreres.
	function finishMove(event) {
		if (event && (event.target !== track || event.propertyName !== "transform")) {
			return;
		}
		if (!transitionPending) {
			return;
		}
		settleMove();
		processMoveQueue();
	}

	// Klik på prikker og afsluttede CSS-transitions bruger samme kø, så skift ikke overlapper.
	// Et klik vælger det tilsvarende originalkort; signalet gør lytteren del af samlet oprydning.
	dots.forEach((dot, dotIndex) => {
		dot.addEventListener("click", () => queueSlide(dotIndex), { signal: events.signal });
	});

	// CSS melder tilbage her, når flytningen er færdig, så køen ikke starter animationer oven i hinanden.
	track.addEventListener("transitionend", finishMove, { signal: events.signal });

	// Pointer events håndterer touch på tværs af enheder; lodret scroll bliver overladt til browseren.
	// Touch-start gemmer koordinater og pointer-id; kun primær touch på mobil starter en swipe-gestus.
	// Pointer capture sørger for, at den samme container modtager afslutningen, selv hvis fingeren flyttes.
	carousel.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "touch" && event.isPrimary && !desktop.matches) {
			pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
			carousel.setPointerCapture(event.pointerId);
			stopAutoplay();
		}
	}, { signal: events.signal });

	// Ved afslutning sammenlignes vandret/lodret afstand; kun et langt, vandret swipe skifter kort.
	// Pointer capture holder afslutningen på carousel-containeren under gestussen, så kortlink ikke rammes ved slip.
	carousel.addEventListener("pointerup", (event) => {
		if (!pointerStart || event.pointerId !== pointerStart.id) {
			return;
		}
		const deltaX = event.clientX - pointerStart.x;
		const deltaY = event.clientY - pointerStart.y;
		// Kræv både en minimumsafstand og tydelig vandret retning for at skelne swipe fra scroll.
		const threshold = Math.max(40, viewport.clientWidth * 0.1);
		pointerStart = undefined;
		if (Math.abs(deltaX) >= threshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
			queueMove(deltaX < 0 ? 1 : -1);
		} else {
			startAutoplay();
		}
	}, { signal: events.signal });

	// Hvis browseren afbryder gestussen, glemmes startpunktet, og autoplay kan genoptages.
	carousel.addEventListener("pointercancel", () => {
		pointerStart = undefined;
		startAutoplay();
	}, { signal: events.signal });

	// Bytter et synligt endeklon ud med det tilsvarende originalkort uden et synligt hop.
	// Dette sker efter glidningen ind i klonen, så brugerens overgang stadig ser naturlig ud.
	function resetClonePosition() {
		const cloneIndex = index;
		const originalIndex = cloneIndex === cloneCount - 1
			? cloneCount + originals.length - 1
			: cloneCount;
		const clone = track.children[cloneIndex];
		const original = track.children[originalIndex];

		// Kopien og originalen står samme sted i carouselens logiske rækkefølge. Deaktiver derfor
		// transitions kortvarigt, flyt aktivtilstanden og justér trackets offset med centerforskellen.
		// Dermed forbliver det synlige kort centreret, selv om DOM-elementet skifter.
		track.style.transition = "none";
		clone.style.transition = "none";
		original.style.transition = "none";
		original.style.setProperty("--events-rotation", activeCard.style.getPropertyValue("--events-rotation"));
		original.classList.add("is-active");
		clone.classList.remove("is-active");
		activeCard = original;
		index = originalIndex;

		const cloneRect = clone.getBoundingClientRect();
		const originalRect = original.getBoundingClientRect();
		const cloneCenter = cloneRect.left + cloneRect.width / 2;
		const originalCenter = originalRect.left + originalRect.width / 2;
		offset += cloneCenter - originalCenter;
		track.style.transform = `translateX(${offset}px)`;
		clone.getBoundingClientRect();
		original.getBoundingClientRect();
		track.getBoundingClientRect();

		clone.style.removeProperty("transition");
		original.style.removeProperty("transition");
		track.style.removeProperty("transition");
	}

	// Pause automatisk bevægelse, når musen går ind i sektionen, så hover og læsning ikke forstyrres.
	// Mouseenter/mouseleave påvirker kun autoplay; swipe-events og direkte prikvalg bruger deres egne lyttere.
	carousel.addEventListener("mouseenter", () => {
		autoplayPaused = true;
		stopAutoplay();
	}, { signal: events.signal });

	// Genoptag autoplay, når musen forlader sektionen, hvis skærmtilstand og bevægelsesvalg tillader det.
	carousel.addEventListener("mouseleave", () => {
		autoplayPaused = false;
		startAutoplay();
	}, { signal: events.signal });

	// På desktop vises de tre originaler som et statisk grid; ved retur til mobil centreres kortet igen.
	// Ved breakpointskift afbrydes autoplay; desktop rydder køen, mens mobil genfinder kortets position.
	desktop.addEventListener("change", () => {
		stopAutoplay();
		if (desktop.matches) {
			moveQueue.length = 0;
			transitionPending = false;
			recenterAfterMove = false;
			return;
		}
		if (animationFrame) {
			cancelAnimationFrame(animationFrame);
		}
		animationFrame = requestAnimationFrame(() => {
			if (index === cloneCount - 1 || index === cloneCount + originals.length) {
				resetClonePosition();
			}
			centerWithoutTransition();
			startAutoplay();
		});
	}, { signal: events.signal });

	// Resize flytter ikke et kort midt i transitionen; centreringen udsættes, til skiftet er færdigt.
	window.addEventListener("resize", () => {
		if (!desktop.matches) {
			if (transitionPending) {
				recenterAfterMove = true;
			} else {
				centerWithoutTransition();
			}
		}
	}, { signal: events.signal });

	// Stop timeren og fjern signalbundne lyttere, når dokumentet forlades.
	window.addEventListener("pagehide", () => {
		stopAutoplay();
		events.abort();
	}, { once: true });

	// Start på det midterste af de tre originalkort; mobil-layoutet centreres efter første rendering.
	// Sæt aktivt kort og indikatorer med det samme; mobilpositionen må vente til layoutmåling i næste frame.
	activateCard(index, false);
	if (!desktop.matches) {
		requestAnimationFrame(() => {
			centerWithoutTransition();
			startAutoplay();
		});
	}
})();
