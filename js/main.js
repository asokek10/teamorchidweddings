(() => {
  'use strict';

  /* ---------- Settings ---------- */
  // Business number: country code first, digits only. With a number here,
  // enquiries open in WhatsApp already filled in. If it is left empty, the
  // enquiry is copied for the visitor to paste into the chat.
  const WHATSAPP_NUMBER = '919847431356';
  const WHATSAPP_LINK = 'https://wa.me/message/AGLQ6L5I7UDQE1';

  const $ = (id) => document.getElementById(id);

  /* ---------- Header and mobile menu ---------- */
  const header = $('site-header');
  const nav = $('site-nav');
  const toggle = $('nav-toggle');

  const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- Fade-in on scroll ---------- */
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* ---------- Home page slideshow ---------- */
  const setUpSlides = () => {
    const SECONDS_PER_SLIDE = 6;
    const slides = [...$('hero-slides').children];
    const dots = $('hero-dots');
    const pause = $('hero-pause');
    const eventLink = $('hero-event');
    let current = 0;
    let timer = null;
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const showSlide = (index) => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === current);
        slide.setAttribute('aria-hidden', String(i !== current));
        dots.children[i].toggleAttribute('aria-current', i === current);
      });
      eventLink.textContent = slides[current].dataset.name;
      eventLink.href = slides[current].dataset.href;
    };
    const restart = () => {
      clearInterval(timer);
      if (!paused && !document.hidden) timer = setInterval(() => showSlide(current + 1), SECONDS_PER_SLIDE * 1000);
    };
    const setPaused = (value) => {
      paused = value;
      pause.classList.toggle('is-paused', paused);
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      restart();
    };

    slides.forEach((slide, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Photo ${i + 1} of ${slides.length}`);
      dot.addEventListener('click', () => {
        showSlide(i);
        restart();
      });
      dots.append(dot);
    });
    pause.addEventListener('click', () => setPaused(!paused));
    document.addEventListener('visibilitychange', restart);

    showSlide(0);
    setPaused(paused);
    $('hero-controls').hidden = false;
  };
  if ($('hero-slides')) setUpSlides();

  /* ---------- Weddings rail ---------- */
  const setUpRail = () => {
    const rail = $('rail');
    const prev = $('rail-prev');
    const next = $('rail-next');

    const moveRail = (direction) => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      rail.scrollBy({ left: direction * rail.clientWidth * 0.6, behavior: reduced ? 'auto' : 'smooth' });
    };
    const updateRail = () => {
      prev.disabled = rail.scrollLeft < 5;
      next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 5;
    };
    prev.addEventListener('click', () => moveRail(-1));
    next.addEventListener('click', () => moveRail(1));
    rail.addEventListener('scroll', updateRail, { passive: true });
    window.addEventListener('resize', updateRail);
    updateRail();
  };
  if ($('rail')) setUpRail();

  /* ---------- Gallery filters and photo viewer ---------- */
  const setUpGallery = () => {
    const filters = $('gallery-filters');
    const galleryItems = [...$('gallery-list').children];
    const lightbox = $('lightbox');
    const lightboxImage = $('lightbox-image');
    let currentItem = null;

    // Album pages have no filters.
    if (filters) filters.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      [...filters.children].forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      const { filter } = button.dataset;
      galleryItems.forEach((item) => {
        item.hidden = filter !== 'all' && item.dataset.category !== filter;
      });
    });

    const shownItems = () => galleryItems.filter((item) => !item.hidden);

    const showPhoto = (item) => {
      currentItem = item;
      const link = item.querySelector('a');
      lightboxImage.src = link.href;
      lightboxImage.alt = item.querySelector('img').alt;
      $('lightbox-caption').textContent = link.dataset.caption;
      const shown = shownItems();
      const index = shown.indexOf(item);
      $('lightbox-count').textContent = `${index + 1} of ${shown.length}`;
      // Fetch the next photo early so it appears at once.
      new Image().src = shown[(index + 1) % shown.length].querySelector('a').href;
    };
    // Steps through the photos the current filter shows, wrapping at either end.
    const stepPhoto = (direction) => {
      const shown = shownItems();
      showPhoto(shown[(shown.indexOf(currentItem) + direction + shown.length) % shown.length]);
    };

    $('gallery-list').addEventListener('click', (event) => {
      const item = event.target.closest('li');
      // Without dialog support, the link simply opens the photo.
      if (!item || !lightbox.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      showPhoto(item);
      lightbox.showModal();
    });
    $('lightbox-prev').addEventListener('click', () => stepPhoto(-1));
    $('lightbox-next').addEventListener('click', () => stepPhoto(1));
    $('lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
    // Swipe left or right on touch screens; ignore pinches and vertical movement.
    let touchStart = null;
    lightbox.addEventListener('touchstart', (event) => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    lightbox.addEventListener('touchend', (event) => {
      if (!touchStart) return;
      const moveX = event.changedTouches[0].clientX - touchStart.clientX;
      const moveY = event.changedTouches[0].clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(moveX) > 50 && Math.abs(moveX) > Math.abs(moveY) * 1.5) stepPhoto(moveX < 0 ? 1 : -1);
    });
    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') stepPhoto(-1);
      if (event.key === 'ArrowRight') stepPhoto(1);
    });
  };
  if ($('gallery-list')) setUpGallery();

  /* ---------- Enquiry form ---------- */
  const setUpForm = () => {
    const form = $('enquiry-form');
    const status = $('form-status');

    // Links such as contact.html?event=Wedding choose the celebration in advance.
    const requested = new URLSearchParams(window.location.search).get('event');
    const option = [...form.elements.event.options].find((item) => item.value === requested);
    if (option) option.selected = true;

    const buildEnquiry = () => {
      const data = new FormData(form);
      return [
        ['Name', 'name'], ['Celebration', 'event'], ['Date', 'date'], ['Venue', 'venue'],
        ['Guests', 'guests'], ['Budget', 'budget'], ['Details', 'message'],
      ]
        .map(([label, key]) => [label, String(data.get(key)).trim()])
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`)
        .join('\n');
    };

    // Offers the chat as a link, so it still works if the browser blocks a new tab.
    const showChatLink = (text) => {
      const link = document.createElement('a');
      link.href = WHATSAPP_LINK;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open the WhatsApp chat';
      status.replaceChildren(`${text} `, link);
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const enquiry = buildEnquiry();

      if (WHATSAPP_NUMBER) {
        window.location.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(enquiry)}`;
        return;
      }
      try {
        await navigator.clipboard.writeText(enquiry);
        showChatLink('Your details are copied. Paste them into the chat and press send.');
      } catch {
        showChatLink('We could not copy your details, so please type them in the chat.');
      }
    });
  };
  if ($('enquiry-form')) setUpForm();

  $('year').textContent = new Date().getFullYear();
})();
