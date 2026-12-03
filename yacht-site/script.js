(function () {
  'use strict';

  /* ---------- Preloader ---------- */
  var preloader = document.getElementById('preloader');
  window.addEventListener('load', function () {
    setTimeout(function () { preloader.classList.add('done'); }, 500);
  });
  setTimeout(function () { preloader.classList.add('done'); }, 3000);

  /* ---------- Scroll progress ---------- */
  var progressBar = document.getElementById('progressBar');
  function updateProgress() {
    var h = document.documentElement;
    var scrolled = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    progressBar.style.width = (scrolled * 100) + '%';
  }

  /* ---------- Nav ---------- */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  burger.addEventListener('click', function () { nav.classList.toggle('open'); });
  document.querySelectorAll('.nav-links a').forEach(function (link) {
    link.addEventListener('click', function () { nav.classList.remove('open'); });
  });

  /* ---------- Hero parallax + particles ---------- */
  var heroBg = document.getElementById('heroBg');
  var hero = document.getElementById('hero');
  var particlesWrap = document.getElementById('particles');
  for (var i = 0; i < 26; i++) {
    var p = document.createElement('div');
    p.className = 'particle';
    var size = 2 + Math.random() * 4;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.left = Math.random() * 100 + '%';
    p.style.bottom = '-10vh';
    p.style.animationDuration = (9 + Math.random() * 14) + 's';
    p.style.animationDelay = (Math.random() * 12) + 's';
    particlesWrap.appendChild(p);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        var y = window.scrollY;
        nav.classList.toggle('scrolled', y > 40);
        if (y < window.innerHeight) {
          heroBg.style.transform = 'translateY(' + (y * 0.35) + 'px)';
        }
        updateProgress();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
  updateProgress();

  /* ---------- Reveal on scroll ---------- */
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry, idx) {
      if (entry.isIntersecting) {
        var el = entry.target;
        var delay = (Array.prototype.indexOf.call(el.parentNode.children, el) % 4) * 90;
        setTimeout(function () { el.classList.add('visible'); }, delay);
        revealObserver.unobserve(el);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });

  /* ---------- Fleet filters ---------- */
  var filters = document.querySelectorAll('.filter');
  var cards = document.querySelectorAll('.yacht-card');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (f) { f.classList.remove('active'); });
      btn.classList.add('active');
      var type = btn.dataset.filter;
      cards.forEach(function (card) {
        var show = type === 'all' || card.dataset.type === type;
        if (show) {
          card.classList.remove('hidden-card');
          card.classList.remove('visible');
          requestAnimationFrame(function () {
            requestAnimationFrame(function () { card.classList.add('visible'); });
          });
        } else {
          card.classList.add('hidden-card');
        }
      });
    });
  });

  /* ---------- Yacht modal ---------- */
  var modal = document.getElementById('modal');
  var modalImg = document.getElementById('modalImg');
  var modalTitle = document.getElementById('modalTitle');
  var modalText = document.getElementById('modalText');
  var modalSpecs = document.getElementById('modalSpecs');
  var modalPrice = document.getElementById('modalPrice');

  var YACHTS = {
    azure62: {
      title: 'Azure 62 Fly',
      text: 'Композитный корпус, две кабины волны, флайбридж с баром и солярием. Оснащена подруливающим устройством, генератором и стабилизаторами на якоре.',
      specs: [['2022', 'год'], ['19,8 м', 'длина'], ['6', 'гостей'], ['28 уз', 'крейсер'], ['3', 'каюты'], ['2 × 1 200 л.с.', 'двигатели']],
      price: '€ 8 900 000',
      img: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80'
    },
    meridian40: {
      title: 'Meridian 40m',
      text: 'Полное юридическое сопровождение при покупке. Верфь Северной Европы, стальной корпус, ледовый пояс. Идеальна для дальних экспедиций.',
      specs: [['2019', 'год'], ['40 м', 'длина'], ['12', 'гостей'], ['4 500 миль', 'запас хода'], ['6', 'кают'], ['2 × 1 450 л.с.', 'двигатели']],
      price: '€ 34 500 000',
      img: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=1200&q=80'
    },
    zephyr54: {
      title: 'Zephyr 54',
      text: 'Парусная яхта регатного уровня с комфортным салоном. Карбоновая мачта, гидравлическая закрутка стакселя, электро-лебёдки Harken.',
      specs: [['2023', 'год'], ['16,4 м', 'длина'], ['8', 'гостей'], ['12 уз', 'под парусом'], ['3', 'каюты'], ['80 л.с.', 'вспомог. мотор']],
      price: '€ 4 200 000',
      img: 'https://images.unsplash.com/photo-1500930287596-c1ecaa373bb2?auto=format&fit=crop&w=1200&q=80'
    },
    corsair78: {
      title: 'Corsair 78 Open',
      text: 'Открытая спортивная яхта итальянской школы. Три двигателя Mercury Racing, корма-пляж с гидравлической платформой, салон из карбона и алькантары.',
      specs: [['2024', 'год'], ['23,7 м', 'длина'], ['9', 'гостей'], ['48 уз', 'максимум'], ['3', 'каюты'], ['3 × 1 100 л.с.', 'двигатели']],
      price: '€ 15 800 000',
      img: 'https://images.unsplash.com/photo-1559632207-96b4f90d0f9c?auto=format&fit=crop&w=1200&q=80'
    },
    neptune60: {
      title: 'Neptune 60m',
      text: 'Флагман коллекции. Бассейн-инфинити на верхней палубе, спа-зона с хаммамом, кинозал на 10 мест, тендерный гараж на 2 судна.',
      specs: [['2021', 'год'], ['60 м', 'длина'], ['14', 'гостей'], ['5 000 миль', 'запас хода'], ['7', 'кают'], ['2 × 2 000 л.с.', 'двигатели']],
      price: '€ 52 000 000',
      img: 'https://images.unsplash.com/photo-1548574505-5e239809ee19?auto=format&fit=crop&w=1200&q=80'
    },
    aurora44: {
      title: 'Aurora 44',
      text: 'Лёгкий семейный крейсер. Управляется двумя людьми, самоопрокидывающийся корпус, современная электроника B&G, просторный кокпит.',
      specs: [['2020', 'год'], ['13,4 м', 'длина'], ['6', 'гостей'], ['10 уз', 'под парусом'], ['2', 'каюты'], ['57 л.с.', 'вспомог. мотор']],
      price: '€ 2 700 000',
      img: 'https://images.unsplash.com/photo-1534854638093-bada1813ca19?auto=format&fit=crop&w=1200&q=80'
    }
  };

  function openModal(key) {
    var y = YACHTS[key];
    if (!y) return;
    modalImg.src = y.img;
    modalTitle.textContent = y.title;
    modalText.textContent = y.text;
    modalSpecs.innerHTML = y.specs.map(function (s) {
      return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>';
    }).join('');
    modalPrice.textContent = y.price;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.querySelectorAll('.yacht-view').forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(btn.dataset.yacht); });
  });
  modal.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  /* ---------- "Купить" — подставить яхту в форму ---------- */
  var yachtSelect = document.getElementById('yachtSelect');
  document.querySelectorAll('.yacht-foot .btn-line').forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.yacht-card');
      var title = card.querySelector('h3').textContent;
      Array.prototype.forEach.call(yachtSelect.options, function (opt) {
        if (opt.text.indexOf(title) === 0) yachtSelect.value = opt.value;
      });
    });
  });

  /* ---------- Form ---------- */
  var form = document.getElementById('contactForm');
  var success = document.getElementById('formSuccess');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    ['name', 'contact'].forEach(function (fieldName) {
      var input = form.elements[fieldName];
      if (!input.value.trim()) {
        input.classList.add('err');
        ok = false;
      } else {
        input.classList.remove('err');
      }
    });
    if (!ok) return;
    success.classList.add('show');
    form.reset();
    setTimeout(function () { success.classList.remove('show'); }, 6000);
  });
  form.querySelectorAll('input').forEach(function (input) {
    input.addEventListener('input', function () { input.classList.remove('err'); });
  });
})();
