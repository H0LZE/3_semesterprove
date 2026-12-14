import { gsap } from "../../../node_modules/gsap/index.js";
import { ScrollTrigger } from "../../../node_modules/gsap/ScrollTrigger.js";

gsap.registerPlugin(ScrollTrigger);

const revealItems = gsap.utils.toArray("[data-scroll-reveal]").filter((element) =>
	element.isConnected && element.getClientRects().length > 0
);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (revealItems.length && !reducedMotion) {
	revealItems.forEach((element) => {
		gsap.fromTo(element,
			{ y: 24, autoAlpha: 0 },
			{
				y: 0,
				autoAlpha: 1,
				duration: 0.7,
				ease: "power2.out",
				overwrite: "auto",
				scrollTrigger: {
					trigger: element,
					start: "top 88%",
					toggleActions: "play none none none",
					once: true
				}
			}
		);
	});
}
