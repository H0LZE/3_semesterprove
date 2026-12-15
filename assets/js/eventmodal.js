
    document.getElementById('eventModal').addEventListener('show.bs.modal', function (event) {
    const card = event.relatedTarget;
    const header = this.querySelector('.event-modal_header');
    const imageArea = card.querySelector('.event-card_image');
    header.style.backgroundColor = window.getComputedStyle(imageArea).backgroundColor;
    this.querySelector('.modal-title').textContent = card.dataset.title;
    const image = this.querySelector('.event-modal_image');
    image.src = card.dataset.image;
    image.alt = card.dataset.title;
    this.querySelector('.event-modal_description').textContent = card.dataset.description;
    this.querySelector('.event-modal_date').textContent = card.dataset.date;
    this.querySelector('.event-modal_price').textContent = card.dataset.price;
});
