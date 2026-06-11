/* Wantace ERP landing — interactions */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sticky nav state ---------- */
  var nav = document.querySelector('.nav');
  var onScroll = function () {
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      toggle.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      menu.hidden = open;
      menu.classList.toggle('is-open', !open);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        toggle.setAttribute('aria-expanded', 'false');
        menu.hidden = true;
        menu.classList.remove('is-open');
      }
    });
  }

  /* ---------- Scroll reveal (enhances visible-by-default content) ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 6, 4) * 0.06) + 's';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Hero: burst dashboard assembles on scroll ---------- */
  var heroStage = document.querySelector('.hero__stage');
  var heroAssembled = false;
  var onHeroAssembled = null; /* wired up by the ERP sim below */
  var heroAnimating = false;
  if (heroStage && !reduceMotion) {
    heroAnimating = true;
    document.querySelector('.hero').classList.add('hero--animate');
    var heroTarget = 0;
    var heroCurrent = 0;
    var heroRaf = null;
    var heroRange = 0;
    var heroMeasure = function () {
      heroRange = heroStage.offsetHeight - window.innerHeight;
      heroTarget = heroRange > 0
        ? Math.min(Math.max((window.scrollY - heroStage.offsetTop) / heroRange, 0), 1)
        : 1;
    };
    var heroApply = function (v) {
      heroStage.style.setProperty('--p', v.toFixed(4));
      /* range sanity check: ignore transient zero-size viewports during init */
      if (!heroAssembled && v > 0.9 && heroRange > 200) {
        heroAssembled = true;
        if (onHeroAssembled) onHeroAssembled();
      }
    };
    var heroTick = function () {
      heroCurrent += (heroTarget - heroCurrent) * 0.16;
      if (Math.abs(heroTarget - heroCurrent) < 0.001) {
        heroCurrent = heroTarget;
        heroApply(heroCurrent);
        heroRaf = null;
        return;
      }
      heroApply(heroCurrent);
      heroRaf = requestAnimationFrame(heroTick);
    };
    var heroOnScroll = function () {
      heroMeasure();
      if (!heroRaf) heroRaf = requestAnimationFrame(heroTick);
    };
    window.addEventListener('scroll', heroOnScroll, { passive: true });
    window.addEventListener('resize', heroOnScroll);
    /* No sweep on load: jump straight to the current scroll position */
    heroMeasure();
    heroCurrent = heroTarget;
    heroApply(heroCurrent);
  }

  /* ---------- Stat counters ---------- */
  var counters = document.querySelectorAll('.stats__num[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        cio.unobserve(el);
        var target = parseInt(el.getAttribute('data-count'), 10);
        var suffix = el.getAttribute('data-suffix') || '';
        var start = null;
        var dur = 1200;
        var step = function (ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Live ERP preview simulation (sample data) ---------- */
  var erp = document.getElementById('erp-demo');
  if (erp && !reduceMotion) {
    var ordersList = document.getElementById('erp-orders');
    var kpiOrders = document.getElementById('kpi-orders');
    var toast = document.getElementById('erp-toast');
    var orderCount = 14;
    var nextId = 1043;
    var pool = [
      { name: 'Verma Industries', amt: '₹1,34,500' },
      { name: 'Singh Exports', amt: '₹67,200' },
      { name: 'Patel Brothers', amt: '₹2,08,900' },
      { name: 'Agarwal Textiles', amt: '₹54,300' },
      { name: 'Mehta & Co.', amt: '₹98,750' },
      { name: 'Khan Carpets', amt: '₹1,72,400' }
    ];
    var toasts = [
      'New order received from Verma Industries',
      'Stock alert: Blue dye below reorder level',
      'Payment of ₹86,400 received, order #1042',
      'Dispatch reminder: 3 orders due today'
    ];
    var pi = 0, ti = 0;

    var addOrder = function () {
      var item = pool[pi % pool.length];
      pi++;
      var li = document.createElement('li');
      li.className = 'erp__order erp__order--new';
      li.innerHTML =
        '<span class="erp__order-id">#' + nextId++ + '</span> ' + item.name +
        ' <span class="erp__order-amt">' + item.amt + '</span>' +
        '<span class="erp__chip erp__chip--new">New</span>';
      ordersList.insertBefore(li, ordersList.firstChild);
      while (ordersList.children.length > 3) {
        ordersList.removeChild(ordersList.lastChild);
      }
      orderCount++;
      kpiOrders.textContent = orderCount;
    };

    var showToast = function () {
      toast.textContent = toasts[ti % toasts.length];
      ti++;
      toast.classList.add('is-on');
      setTimeout(function () { toast.classList.remove('is-on'); }, 3400);
    };

    /* Stagger the loops so the card feels alive but not noisy */
    var simStarted = false;
    var startSim = function () {
      if (simStarted) return;
      simStarted = true;
      setTimeout(function () {
        showToast();
        setInterval(showToast, 9000);
      }, 1400);
      setTimeout(function () {
        addOrder();
        setInterval(addOrder, 7000);
      }, 3600);
    };
    /* The dashboard only comes alive once it has assembled */
    if (heroAnimating) {
      onHeroAssembled = startSim;
      if (heroAssembled) startSim();
    } else {
      startSim();
    }
  }

})();
