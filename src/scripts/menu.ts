function setUpMenu(menu: HTMLDialogElement) {
  const openButton = document.querySelector("[data-menu-open]");
  const closeButton = menu.querySelector("[data-menu-close]");
  const links = menu.querySelectorAll<HTMLAnchorElement>("a");

  async function closeMenu() {
    if ("closing" in menu.dataset) return;

    menu.dataset.closing = "";
    await Promise.allSettled(
      menu.getAnimations().map((animation) => animation.finished),
    );
    menu.close();
  }

  // The buttons already work without this script in recent browsers.
  // Here they also work in older ones, and closing waits for its animation.
  openButton?.addEventListener("click", (event) => {
    event.preventDefault();
    menu.showModal();
  });

  closeButton?.addEventListener("click", (event) => {
    event.preventDefault();
    void closeMenu();
  });

  menu.addEventListener("cancel", (event) => {
    event.preventDefault();
    void closeMenu();
  });

  menu.addEventListener("close", () => {
    delete menu.dataset.closing;
  });

  for (const link of links) {
    link.addEventListener("click", async () => {
      const isSamePage = link.pathname === location.pathname;
      if (!isSamePage || !link.hash) return;

      await closeMenu();
      // Closing gives the focus back to the button. This moves it to the section.
      location.replace(link.href);
    });
  }
}

function setUpPhotos(menu: HTMLDialogElement) {
  const links = menu.querySelectorAll<HTMLElement>("[data-menu-link]");
  const photos = menu.querySelectorAll<HTMLElement>("[data-menu-photo]");
  let current = 0;

  function showPhoto(next: number) {
    if (next === current) return;

    for (const photo of photos) {
      delete photo.dataset.state;
      delete photo.dataset.direction;
    }

    photos[current].dataset.state = "previous";
    photos[next].dataset.state = "current";
    photos[next].dataset.direction = next > current ? "up" : "down";
    current = next;
  }

  links.forEach((link, index) => {
    link.addEventListener("pointerenter", () => showPhoto(index));
    link.addEventListener("focus", () => showPhoto(index));
  });
}

const menu = document.querySelector<HTMLDialogElement>("#menu");

if (menu) {
  setUpMenu(menu);
  setUpPhotos(menu);
}
