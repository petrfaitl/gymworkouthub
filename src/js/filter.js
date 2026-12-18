const group = document.querySelector('[data-filter-group]');
const search = document.querySelector('[data-search-input]');
const cards = [...document.querySelectorAll('[data-workout-card]')];
const count = document.querySelector('[data-count]');
const empty = document.querySelector('[data-empty]');

let sport = 'all';

export function matches({ sport: cardSport, text }, activeSport, query) {
	const sportOk = activeSport === 'all' || cardSport === activeSport;
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return sportOk && words.every((word) => text.includes(word));
}

function apply() {
	const query = search ? search.value : '';
	let shown = 0;
	cards.forEach((card) => {
		const visible = matches({ sport: card.dataset.sport, text: card.dataset.search ?? '' }, sport, query);
		card.hidden = !visible;
		if (visible) shown += 1;
	});
	if (count) count.textContent = `${shown} ${shown === 1 ? 'plan' : 'plans'}`;
	if (empty) empty.hidden = shown !== 0;
}

if (group) {
	group.addEventListener('click', (event) => {
		const button = event.target.closest('[data-filter]');
		if (!button) return;
		sport = button.dataset.filter;
		group.querySelectorAll('[data-filter]').forEach((b) => {
			b.setAttribute('aria-pressed', String(b === button));
		});
		apply();
	});
}

if (search) search.addEventListener('input', apply);
