const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Preloader
window.addEventListener('load', () => {
  window.setTimeout(() => {
    document.querySelector('.preloader')?.classList.add('is-done');
  }, reduceMotion ? 60 : 480);
});

// Header scroll state + subtle reading progress bar
const header = document.querySelector('[data-header]');
const updateHeader = () => {
  if (!header) return;
  const y = window.scrollY;
  header.classList.toggle('is-scrolled', y > 24);
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const pct = Math.min(100, Math.max(0, (y / maxScroll) * 100));
  header.style.setProperty('--scroll-pct', `${pct.toFixed(1)}%`);
};
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

// Scroll spy for nav pills (desktop + mobile)
const navLinks = [...document.querySelectorAll('.desktop-nav a, .mobile-nav a')];
const spyTargets = [
  { id: 'prep-pep', key: '#prep-pep' },
  { id: 'ed-pe', key: '#ed-pe' },
  { id: 'journal', key: '#journal' },
];
if ('IntersectionObserver' in window && navLinks.length) {
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const match = spyTargets.find(t => t.id === entry.target.id);
      if (!match) return;
      navLinks.forEach(link => {
        link.classList.toggle('is-active', link.getAttribute('href') === match.key);
      });
    });
  }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
  spyTargets.forEach(({ id }) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}

// Scroll reveals & narrative step focus
if (!reduceMotion && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal-on-scroll, .privacy-media').forEach(item => reveal.observe(item));

  const makeStoryActive = (itemSelector, onChange) => {
    const items = [...document.querySelectorAll(itemSelector)];
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const index = items.indexOf(entry.target);
      items.forEach((item, i) => item.classList.toggle('active', i === index));
      onChange?.(index);
    }), { rootMargin: '-32% 0px -45% 0px', threshold: 0 });
    items.forEach(item => observer.observe(item));
  };
  makeStoryActive('.narrative-step');
} else {
  document.querySelectorAll('.reveal-on-scroll, .privacy-media').forEach(item => item.classList.add('in-view'));
}

// Accordion single-open behavior
document.querySelectorAll('[data-accordion] details').forEach(details => {
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    const group = details.closest('[data-accordion]');
    group?.querySelectorAll('details[open]').forEach(item => {
      if (item !== details) item.removeAttribute('open');
    });
  });
});

// Point 3: 3D Titanium iPhone Carousel + Two-way sync with .privacy-state cards
document.querySelectorAll('[data-phone-carousel]').forEach(carousel => {
  const section = carousel.closest('.privacy-states') || document;
  const cards = [...carousel.querySelectorAll('.phone-card')];
  const dots = [...carousel.querySelectorAll('.phone-dots button')];
  const arrows = [...carousel.querySelectorAll('.phone-arrow')];
  const stateItems = [...section.querySelectorAll('.privacy-state')];
  let active = 0;
  let startX = null;
  let startY = null;

  const render = nextIndex => {
    active = (nextIndex + cards.length) % cards.length;
    cards.forEach((card, idx) => {
      const offset = (idx - active + cards.length) % cards.length;
      const isActive = idx === active;
      const isBefore = offset === cards.length - 1;
      const isHidden = cards.length >= 4 && offset !== 0 && offset !== 1 && !isBefore;

      card.classList.toggle('is-active', isActive);
      card.classList.toggle('is-before', isBefore);
      card.classList.toggle('is-hidden', isHidden);
      card.setAttribute('aria-hidden', String(!isActive));
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === active);
      dot.setAttribute('aria-current', idx === active ? 'true' : 'false');
    });

    stateItems.forEach((item, idx) => {
      item.classList.toggle('active', idx === active);
    });
  };

  dots.forEach((dot, idx) => dot.addEventListener('click', () => render(idx)));
  arrows.forEach(btn => btn.addEventListener('click', () => {
    render(active + Number(btn.dataset.dir || 1));
  }));

  // Clicking side phone rotates it to center
  cards.forEach((card, idx) => {
    card.addEventListener('click', () => {
      if (idx !== active) render(idx);
    });
  });

  // Clicking or activating a privacy text item switches the 3D iPhone
  stateItems.forEach((item, idx) => {
    item.addEventListener('click', () => render(idx));
    item.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        render(idx);
      }
    });
  });

  // Touch / pointer horizontal swipe on carousel
  carousel.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    startX = event.clientX;
    startY = event.clientY;
  });
  carousel.addEventListener('pointerup', event => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - (startY ?? event.clientY);
    startX = null;
    startY = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      render(active + (dx < 0 ? 1 : -1));
    }
  });
  carousel.addEventListener('pointercancel', () => {
    startX = null;
    startY = null;
  });

  render(0);
});
