import { useEffect } from 'react';
import './style.css';

const FACEBOOK_PAGE = 'https://www.facebook.com/profile.php?id=61594168570544';

export default function App() {
  useEffect(() => {
    const menuButton = document.querySelector('.menu-btn');
    const nav = document.querySelector('.links');
    const header = document.querySelector('header');
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    const onMenuClick = () => {
      const open = nav?.classList.toggle('open');
      menuButton?.setAttribute('aria-expanded', String(open));
      if (menuButton) menuButton.textContent = open ? '×' : '☰';
    };
    menuButton?.addEventListener('click', onMenuClick);
    const navLinks = nav ? [...nav.querySelectorAll('a')] : [];
    const closeMenu = () => {
      nav?.classList.remove('open');
      menuButton?.setAttribute('aria-expanded', 'false');
      if (menuButton) menuButton.textContent = '☰';
    };
    navLinks.forEach(link => link.addEventListener('click', closeMenu));

    // Grand opening countdown: December 20, 2026 at 10:00 AM Philippine time.
    const openingDate = new Date('2026-12-20T10:00:00+08:00').getTime();
    const updateCountdown = () => {
      const remaining = openingDate - Date.now();
      const fields = {
        days: document.getElementById('open-days'),
        hours: document.getElementById('open-hours'),
        minutes: document.getElementById('open-minutes'),
        seconds: document.getElementById('open-seconds')
      };
      if (remaining <= 0) {
        Object.values(fields).forEach(field => { if (field) field.textContent = '00'; });
        return;
      }
      const values = [
        Math.floor(remaining / 86400000),
        Math.floor((remaining % 86400000) / 3600000),
        Math.floor((remaining % 3600000) / 60000),
        Math.floor((remaining % 60000) / 1000)
      ];
      Object.values(fields).forEach((field, index) => {
        if (field) field.textContent = String(values[index]).padStart(2, '0');
      });
    };
    updateCountdown();
    const countdownTimer = window.setInterval(updateCountdown, 1000);

    const revealTargets = document.querySelectorAll('.reveal,.reveal-left,.reveal-right');
    let revealObserver;
    if ('IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
      revealTargets.forEach(element => revealObserver.observe(element));
    } else {
      revealTargets.forEach(element => element.classList.add('is-visible'));
    }

    const updateHeader = () => header?.classList.toggle('scrolled', window.scrollY > 24);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    const dockLinks = [...document.querySelectorAll('.dock-link[data-section]')];
    const trackedSections = ['home', 'about', 'products', 'contact']
      .map(id => document.getElementById(id)).filter(Boolean);
    let sectionObserver;
    if ('IntersectionObserver' in window && dockLinks.length) {
      sectionObserver = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const activeId = visible.target.id === 'about' ? 'home' : visible.target.id;
        dockLinks.forEach(link => {
          const active = link.dataset.section === activeId;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }, { rootMargin: '-25% 0px -55% 0px', threshold: [0, .15, .35, .6] });
      trackedSections.forEach(section => sectionObserver.observe(section));
    }

    return () => {
      menuButton?.removeEventListener('click', onMenuClick);
      navLinks.forEach(link => link.removeEventListener('click', closeMenu));
      window.clearInterval(countdownTimer);
      window.removeEventListener('scroll', updateHeader);
      revealObserver?.disconnect();
      sectionObserver?.disconnect();
    };
  }, []);

  return (
    <>
<div className="topline">COFFEE · TEA · GOOD VIBES — SEE YOU AT KKŌPĪ.TEA</div>


<header>
<div className="wrap nav">
<a className="brand" href="#home">KKŌPĪ<span>.Tea</span></a>
<button aria-expanded="false" aria-label="Toggle navigation" className="menu-btn">☰</button>
<nav aria-label="Main navigation" className="links">
<a href="#home">Home</a><a href="#about">About</a><a href="#products">Products</a><a href="#contact">Contact</a>
<a className="nav-cta" href="https://www.facebook.com/profile.php?id=61594168570544" rel="noopener" target="_blank">Message us ↗</a>
</nav>
</div>
</header>


<main>
<section className="hero" id="home">
<div className="wrap hero-grid">
<div>
<span className="eyebrow">Your everyday happy place</span>
<h1>Coffee, Tea &amp;<br/><em>Everything</em><br/>in Between.</h1>
<p>Good drinks, feel-good moments, and a little treat for your day. Drop by KKŌPĪ.Tea and discover your next favorite sip.</p>
<div className="hero-actions">
<a className="btn" href="#products">Explore our drinks  →</a>
<a className="text-link" href="#contact">Find our shop ↓</a>
</div>
<div className="hero-note"><b>KKŌPĪ.Tea</b><span>·</span> San Antonio, Pili, Camarines Sur</div>
</div>
<div className="hero-visual">
<img alt="Iced coffee and milk tea drinks with tapioca pearls" src="/assets/hero-drinks.jpg" />
<div className="stamp"><strong>KKPT.</strong> Sip. Smile. Repeat.</div>
</div>
</div>
</section>
<section aria-labelledby="opening-title" className="opening reveal" id="grand-opening">
<div className="wrap opening-shell">
<div className="opening-copy reveal-left">
<span className="opening-kicker">✦ You're invited · December 20</span>
<h2 id="opening-title">Our <em>Grand</em><br/>Opening!</h2>
<p className="opening-lead">A new neighborhood stop for coffee, waffles, tea, and feel-good moments is opening its doors. Celebrate with us at KKŌPĪ.Tea!</p>
<div className="opening-details">
<div className="opening-detail"><span className="opening-detail-icon">◷</span><span>December 20, 2026 · 10:00 AM</span></div>
<div className="opening-detail"><span className="opening-detail-icon">⌖</span><span>Zone 2, San Antonio, Pili, Camarines Sur</span></div>
</div>
<div className="opening-promo"><strong>₱1</strong><span><b>PISO DRINK PROMO</b><br/>For the first 50 customers</span></div>
<div aria-label="Countdown to grand opening" className="opening-countdown">
<div className="count-box"><b id="open-days">--</b><span>Days</span></div>
<div className="count-box"><b id="open-hours">--</b><span>Hours</span></div>
<div className="count-box"><b id="open-minutes">--</b><span>Minutes</span></div>
<div className="count-box"><b id="open-seconds">--</b><span>Seconds</span></div>
</div>
<p className="opening-caption">Mark your calendar. We can't wait to see you!</p>
</div>
<div className="reveal-right">
<div className="opening-gallery">
<figure><img alt="KKŌPĪ.Tea grand opening announcement featuring the shop storefront" src="/assets/grand-opening-storefront.jpg" /></figure>
<figure><img alt="KKŌPĪ.Tea grand opening poster with featured drinks and piso promo" src="/assets/grand-opening-promo.jpg" /></figure>
</div>
<p className="opening-caption">Coffee · Waffle · Tea</p>
</div>
</div>
</section>
<section className="about reveal" id="about">
<div className="wrap about-grid">
<div className="about-photo reveal-left">
<img alt="KKŌPĪ.Tea storefront in San Antonio, Pili" src="/assets/storefront.jpg" />
<div className="photo-tag">HELLO FROM KKŌPĪ.TEA ✦</div>
</div>
<div className="about-copy reveal-right">
<span className="eyebrow">A little about us</span>
<h2>Your neighborhood stop for a good sip.</h2>
<p>Welcome to KKŌPĪ.Tea — where coffee, tea, and everything in between come together. Whether you're craving a rich chocolatey drink, a refreshing tea, or a quick treat, we're here to make your day a little better.</p>
<p>Visit our shop in San Antonio, Pili, Camarines Sur. We can't wait to serve you!</p>
<div className="values"><span className="pill">☕ Coffee favorites</span><span className="pill">🧋 Tea &amp; refreshments</span><span className="pill">♡ Made for good moments</span></div>
</div>
</div>
</section>
<section className="products reveal" id="products">
<div className="wrap">
<div className="section-head reveal">
<span className="eyebrow">Find your favorite</span>
<h2>A sip for every mood.</h2>
<p>From creamy chocolate blends to refreshing tea drinks, there's always something worth coming back for.</p>
</div>
<div className="product-grid">
<article className="product-card">
<img alt="Chocolate milk tea drink" src="/assets/product-chocolate.jpg" />
<div className="product-info"><small>Rich &amp; satisfying</small><h3>Chocolate Cravings</h3><p>For the days when you want something smooth, creamy, and chocolatey.</p></div>
</article>
<article className="product-card">
<img alt="Iced coffee drink" src="/assets/product-coffee.jpg" />
<div className="product-info"><small>Your daily pick-me-up</small><h3>Coffee Favorites</h3><p>Enjoy a coffee moment, whether you're starting your day or taking a break.</p></div>
</article>
<article className="product-card">
<img alt="Milk tea drink with tapioca pearls" src="/assets/product-milk-tea.jpg" />
<div className="product-info"><small>Cool &amp; refreshing</small><h3>Tea &amp; More</h3><p>Colorful, refreshing sips for when you're in the mood for something different.</p></div>
</article>
</div>
<div aria-label="More drink inspirations" className="flavor-strip">
<span>Fruit Tea</span><span>Matcha</span><span>Milk Tea</span><span>Chocolate</span><span>Coffee</span>
</div>
<p className="menu-note">For the latest flavors, availability, and prices, send us a message on Facebook.</p>
</div>
</section>
<section className="cta-band">
<div className="wrap cta-inner">
<div><h2>Your next favorite drink is waiting.</h2><p>Come visit us or send a message to KKŌPĪ.Tea.</p></div>
<a className="btn btn-light" href="https://www.facebook.com/profile.php?id=61594168570544" rel="noopener" target="_blank">Chat with us on Facebook ↗</a>
</div>
</section>
<section className="contact reveal" id="contact">
<div className="wrap">
<div className="section-head reveal">
<span className="eyebrow">Come say hello</span><h2>Find your way to KKŌPĪ.Tea.</h2>
<p>We're happy to hear from you. Visit the shop or connect with us on Facebook.</p>
</div>
<div className="contact-grid">
<div className="contact-card">
<h3>Visit our shop</h3>
<div className="contact-row"><div className="contact-icon">⌖</div><div><b>Location</b>Zone 2, San Antonio, Pili, Camarines Sur, Philippines 4418</div></div>
<div className="contact-row"><div className="contact-icon">f</div><div><b>Facebook</b>KKŌPĪ. Tea - San Antonio, Pili Camarines Sur</div></div>
<div className="contact-row"><div className="contact-icon">♡</div><div><b>We'd love to hear from you</b>Message us for menu details and current store updates.</div></div>
</div>
<div className="fb-card">
<div><h3>Let's connect!</h3><p>Follow our Facebook page for the latest drinks, announcements, and updates from KKŌPĪ.Tea.</p></div>
<a className="btn" href="https://www.facebook.com/profile.php?id=61594168570544" rel="noopener" target="_blank">Visit our Facebook page ↗</a>
</div>
</div>
</div>
</section>
</main>


<footer><div className="wrap footer-inner"><div className="footer-brand">KKŌPĪ<span>.Tea</span></div><div>© <span id="year"></span> KKŌPĪ.Tea. Coffee, Tea &amp; Everything in Between.</div><a href="#home">Back to top ↑</a></div></footer>


<nav aria-label="Quick navigation" className="bottom-dock">
<a aria-label="Home" className="dock-link active" data-section="home" href="#home">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"></path></svg><span>Home</span>
</a>
<a aria-label="Menu" className="dock-link" data-section="products" href="#products">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16M4 10h16M4 16h10M4 21h10"></path></svg><span>Menu</span>
</a>
<a aria-label="Contact" className="dock-link" data-section="contact" href="#contact">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 3 1.3-5A7.5 7.5 0 1 1 20 10.5Z"></path><path d="M8 10h8M8 13h5"></path></svg><span>Contact</span>
</a>
<a aria-label="Send us a Messenger message" className="dock-link message" href="https://m.me/61594168570544" rel="noopener" target="_blank">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 11.5a8.4 8.4 0 0 1-8.8 8.4 9.5 9.5 0 0 1-3.8-.8L3 21l1.6-4.8a8 8 0 0 1-1.4-4.7A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"></path><path d="m7.5 14 3.2-3.4 2.5 2 3.3-3.4"></path></svg><span>Message</span>
</a>
</nav>
    </>
  );
}
