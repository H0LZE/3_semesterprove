(() => {
	// Finder carouselen og stopper, hvis markup eller slides mangler.
	const monthlyCarousel = document.querySelector("[data-monthly-carousel]");

	if (!monthlyCarousel || monthlyCarousel.dataset.carouselReady === "true") {
		return;
	}
	const monthlyTrack = monthlyCarousel.querySelector(".monthly_track");
	if (!monthlyTrack) {
		return;
	}

	// Kontrollerer, at hvert kort har en tilsvarende indikator.
	const monthlySlides = [...monthlyTrack.children];
	const monthlyDots = [...monthlyCarousel.querySelectorAll(".monthly_dot")];
	if (monthlySlides.length < 2 || monthlyDots.length !== monthlySlides.length) {
		return;
	}
	monthlyCarousel.dataset.carouselReady = "true";
	const monthlyEvents = new AbortController();
	// Gemmer det aktive kort og igangværende brugerinput.
	let monthlyIndex = 0;
	let autoplayTimer;
	let touchStart;

	// Flytter til det aktive kort og opdaterer knappernes tilstand.
	function renderMonthlySlide() {
		const slideOffset = monthlySlides[monthlyIndex].offsetLeft - monthlySlides[0].offsetLeft;
		monthlyTrack.style.transform = `translateX(-${slideOffset}px)`;

		monthlyDots.forEach((dot, dotIndex) => {
			const active = dotIndex === monthlyIndex;
			dot.classList.toggle("is-active", active);
			dot.setAttribute("aria-current", active ? "true" : "false");
		});

	}

	// Skifter kort og genstarter den automatiske visning.
	function showMonthlySlide(index) {
		monthlyIndex = (index + monthlySlides.length) % monthlySlides.length;
		renderMonthlySlide();
		startAutoplay();
	}

	// Stopper en eventuel tidligere timer.
	function stopAutoplay() {
		clearTimeout(autoplayTimer);
		autoplayTimer = undefined;
	}

	// Planlægger næste kortskift efter fem sekunder.
	function startAutoplay() {
		stopAutoplay();
		autoplayTimer = setTimeout(() => showMonthlySlide(monthlyIndex + 1), 5000);
	}

	// Klik på en indikator viser det tilhørende kort.
	monthlyDots.forEach((dot, index) => {
		dot.addEventListener("click", () => showMonthlySlide(index), { signal: monthlyEvents.signal });
	});

	// Registrerer start, afslutning og afbrydelse af swipe på touchskærme.
	monthlyCarousel.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "touch" && event.isPrimary) {
			touchStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
		}
	}, { signal: monthlyEvents.signal });

	// Skifter kun kort ved en tydelig vandret bevægelse.
	monthlyCarousel.addEventListener("pointerup", (event) => {
		if (!touchStart || event.pointerId !== touchStart.id) {
			return;
		}

		const deltaX = event.clientX - touchStart.x;
		const deltaY = event.clientY - touchStart.y;
		const swipeThreshold = Math.max(40, monthlyCarousel.clientWidth * 0.08);
		touchStart = undefined;

		if (Math.abs(deltaX) >= swipeThreshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
			showMonthlySlide(monthlyIndex + (deltaX < 0 ? 1 : -1));
		}
	}, { signal: monthlyEvents.signal });

	// Glemmer startpunktet, hvis browseren afbryder berøringen.
	monthlyCarousel.addEventListener("pointercancel", () => {
		touchStart = undefined;
	}, { signal: monthlyEvents.signal });

	// Tilpasser kortet ved resize og rydder op, når siden forlades.
	window.addEventListener("resize", renderMonthlySlide, { signal: monthlyEvents.signal });

	// Stopper timer og events, når siden forlades.
	window.addEventListener("pagehide", () => {
		stopAutoplay();
		monthlyEvents.abort();
	}, { once: true });

	// Starter automatisk visning af kortene.
	startAutoplay();
})();
