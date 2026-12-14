import { gsap } from "../../../node_modules/gsap/index.js";
import { ScrollTrigger } from "../../../node_modules/gsap/ScrollTrigger.js";

gsap.registerPlugin(ScrollTrigger);

const cardGroups = gsap.utils.toArray("[data-event-card-stagger]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (cardGroups.length && !reducedMotion) {
	cardGroups.forEach((group) => {
		const cards = gsap.utils.toArray(group.querySelectorAll(".events-card, .event-card"))
			.filter((card) => card.dataset.eventsClone !== "true" && card.getClientRects().length > 0);

		if (!cards.length) return;

		gsap.fromTo(cards,
			{ autoAlpha: 0 },
			{
				autoAlpha: 1,
				duration: 0.42,
				ease: "power1.out",
				stagger: 0.18,
				overwrite: "auto",
				scrollTrigger: {
					trigger: group,
					start: "top 88%",
					toggleActions: "play none none none",
					once: true
				}
			}
		);
	});
}
