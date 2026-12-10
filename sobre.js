(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveals = document.querySelectorAll(".about-reveal");
  const underline = document.querySelector(".sd-red-underline");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((element) => element.classList.add("is-visible"));
    underline?.classList.add("is-drawing");
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    reveals.forEach((element) => revealObserver.observe(element));

    if (underline) {
      const underlineObserver = new IntersectionObserver((entries, observer) => {
        if (!entries[0].isIntersecting) return;
        underline.classList.add("is-drawing");
        observer.disconnect();
      }, { threshold: 0.45 });
      underlineObserver.observe(underline);
    }
  }

  const closeItem = (item) => {
    const button = item.querySelector(".dropdown-switch");
    const panel = item.querySelector(".dropdown-contents");
    item.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    panel.style.height = "0px";
  };

  document.querySelectorAll(".dropdown-faq-block").forEach((item) => {
    const button = item.querySelector(".dropdown-switch");
    const panel = item.querySelector(".dropdown-contents");

    button.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      document.querySelectorAll(".dropdown-faq-block.is-open").forEach(closeItem);
      if (!willOpen) return;

      item.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
      panel.style.height = panel.scrollHeight + "px";
    });
  });

  window.addEventListener("resize", () => {
    document.querySelectorAll(".dropdown-faq-block.is-open .dropdown-contents").forEach((panel) => {
      panel.style.height = panel.scrollHeight + "px";
    });
  });

  // Vídeos abaixo da dobra: baixam e tocam só perto da tela; pausam fora dela.
  const smallScreen = window.matchMedia("(max-width: 767px)").matches;
  const videos = document.querySelectorAll("video[data-src]");
  const prepare = (video) => {
    if (!video.poster) video.poster = video.dataset.poster;
    if (!reducedMotion && !video.src) video.src = smallScreen ? video.dataset.mobileSrc : video.dataset.src;
  };
  const play = (video) => {
    prepare(video);
    if (!reducedMotion) video.play().catch(() => {});
  };

  if (!("IntersectionObserver" in window)) {
    videos.forEach(play);
  } else {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) play(entry.target);
        else if (!entry.target.paused) entry.target.pause();
      });
    }, { rootMargin: "350px 0px", threshold: 0.01 });
    videos.forEach((video) => videoObserver.observe(video));
  }
})();
