import { gsap } from "../../../node_modules/gsap/index.js";

const hero = document.querySelector(".hero");
const title = hero?.querySelector(".hero_title");
const description = hero?.querySelector(".hero_description");
const actions = hero?.querySelector(".hero_actions");
const scrollCue = hero?.querySelector(".hero_scroll");

if (hero && title && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
	const startAnimation = async () => {
		await document.fonts?.ready;
		if (!title.isConnected) return;

		const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
		timeline.fromTo(title,
			{ clipPath: "inset(0 100% 0 0)", x: -18, autoAlpha: 0 },
			{ clipPath: "inset(0 0% 0 0)", x: 0, autoAlpha: 1, duration: 1.05 }
		);
		if (description) {
			timeline.fromTo(description,
				{ clipPath: "inset(0 0 100% 0)", y: 12, autoAlpha: 0 },
				{ clipPath: "inset(0 0 0% 0)", y: 0, autoAlpha: 1, duration: 0.65 }, "-=0.5"
			);
		}
		if (actions) {
			timeline.fromTo(actions.children,
				{ y: 10, autoAlpha: 0 },
				{ y: 0, autoAlpha: 1, duration: 0.48, stagger: 0.1 }, "-=0.32"
			);
		}
		if (scrollCue) {
			timeline.fromTo(scrollCue, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, "-=0.15");
		}
	};

	if (document.readyState === "complete") {
		startAnimation();
	} else {
		window.addEventListener("load", startAnimation, { once: true });
	}
}
