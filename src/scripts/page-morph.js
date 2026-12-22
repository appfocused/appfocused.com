// Names the elements that travel between pages. Only those on screen take part,
// otherwise they would fly in from far down the page. Loaded inline in the head,
// because `pagereveal` fires before module scripts run.
(() => {
  const nameVisible = () => {
    for (const element of document.querySelectorAll('[data-morph]')) {
      const { top, bottom } = element.getBoundingClientRect();
      const visible = bottom > 0 && top < innerHeight;
      element.style.viewTransitionName = visible ? element.dataset.morph : '';
    }
  };
  for (const type of ['pageswap', 'pagereveal']) {
    addEventListener(type, (event) => event.viewTransition && nameVisible());
  }
})();
