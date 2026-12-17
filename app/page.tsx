"use client";

import { useState } from "react";
import BrandLogo from "./brand-logo";
import { Search, UserRound, Heart, ShoppingBag, Menu, ChevronDown, ArrowRight, Gem, Droplet, Leaf, Truck, Instagram, Mail, MessageCircle, X, Star } from "lucide-react";

const categories = [
  { name: "Rings", image: "photo-1605100804763-247f67b3557e" },
  { name: "Necklaces", image: "photo-1599643478518-a784e5dc4c8f" },
  { name: "Earrings", image: "photo-1535632066927-ab7c9ab60908" },
  { name: "Bracelets", image: "photo-1611652022419-a9419f74343d" },
  { name: "Watches", image: "photo-1523275335684-37898b6baf30" },
];

const products = [
  { name: "Lumina Solitaire Pendant", price: "₹890", old: "₹1,190", image: "photo-1599643478518-a784e5dc4c8f", rating: "128" },
  { name: "Eternity Diamond Ring", price: "₹1,250", old: "₹1,590", image: "photo-1605100804763-247f67b3557e", rating: "89" },
  { name: "Classic Tennis Bracelet", price: "₹1,890", old: "₹2,290", image: "photo-1611652022419-a9419f74343d", rating: "74" },
  { name: "Halo Diamond Earrings", price: "₹1,150", old: "₹1,450", image: "photo-1535632066927-ab7c9ab60908", rating: "67" },
];

const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  return (
    <main>
      <div className="announcement">
        <div className="announcement-left"><span>♧ Pan India Delivery</span><i /> <span>♢ Water Proof</span><i /> <span>♡ Anti-Tarnish</span><i /> <span>✧ Hypoallergenic</span></div>
        <div className="announcement-right">✦ Free Shipping on All Orders Over ₹1,000 ✦</div>
      </div>

      <header className="site-header">
        <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <a className="brand" href="#" aria-label="NIRAV home"><BrandLogo /></a>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a className="active" href="#">Home</a>
          <a href="#shop">Shop <ChevronDown size={13} /></a>
          <a href="#collections">Collections <ChevronDown size={13} /></a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="header-actions">
          <button className="icon-button" aria-label="Search"><Search /></button>
          <button className="icon-button" aria-label="Account"><UserRound /></button>
          <button className="icon-button" aria-label="Wishlist"><Heart /><b>{wishlist.length}</b></button>
          <button className="icon-button" aria-label="Shopping bag"><ShoppingBag /><b>{cartCount}</b></button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">TIMELESS BEAUTY · EVERYDAY LUXURY</p>
          <h1>Timeless Jewellery<br />for <em>Every You</em></h1>
          <p className="hero-sub">Anti-Tarnish <span>•</span> Water Proof <span>•</span> Skin Friendly</p>
          <a className="button button-dark" href="#shop">Shop Collection <ArrowRight size={17} /></a>
        </div>
        <div className="hero-image" role="img" aria-label="Elegant gold bracelet on ivory jewellery display" />
        <div className="hero-dots"><span /><span /><span /></div>
      </section>

      <section className="benefits" id="about">
        <div><Gem /><p><strong>Anti-Tarnish</strong><small>Long Lasting Shine</small></p></div>
        <div><Droplet /><p><strong>Water Proof</strong><small>Everyday Wear</small></p></div>
        <div><Leaf /><p><strong>Hypoallergenic</strong><small>Skin Friendly</small></p></div>
        <div><Truck /><p><strong>Pan India Delivery</strong><small>Safe &amp; Quick</small></p></div>
      </section>

      <section className="section categories-section" id="shop">
        <div className="section-heading"><span /> <h2>Shop by Category</h2> <span /></div>
        <div className="category-grid">
          {categories.map((item) => <a className="category-card" href="#products" key={item.name}>
            <img src={photo(item.image, 500)} alt={item.name} /><strong>{item.name}</strong>
          </a>)}
        </div>
      </section>

      <section className="section bestseller-section" id="products">
        <div className="bestseller-intro"><p className="eyebrow">OUR CUSTOMER FAVOURITES</p><h2>Our <em>Bestsellers</em></h2><p>Customer loved pieces,<br />crafted for everyday elegance.</p><a className="button button-dark" href="#collections">View All Products <ArrowRight size={16} /></a></div>
        <div className="product-grid">
          {products.map((product, index) => <article className="product-card" key={product.name}>
            <div className="product-image"><img src={photo(product.image, 650)} alt={product.name} /><button className={wishlist.includes(index) ? "wish active" : "wish"} aria-label="Add to wishlist" onClick={() => setWishlist(wishlist.includes(index) ? wishlist.filter(x => x !== index) : [...wishlist, index])}><Heart size={17} fill={wishlist.includes(index) ? "currentColor" : "none"} /></button></div>
            <h3>{product.name}</h3><div className="price">{product.price} <del>{product.old}</del></div><div className="rating"><span>★★★★★</span> <small>({product.rating})</small></div>
            <button className="add-cart" onClick={() => setCartCount(cartCount + 1)}>Add to bag</button>
          </article>)}
        </div>
      </section>

      <section className="promo-grid section" id="collections">
        <a className="promo promo-one" href="#products"><div><p className="eyebrow">MADE FOR EVERY DAY</p><h2>Everyday<br />Essentials</h2><p>Simple. Elegant. Versatile.</p><span className="button button-dark">Shop Now <ArrowRight size={15} /></span></div></a>
        <a className="promo promo-two" href="#products"><div><p className="eyebrow">JUST ARRIVED</p><h2>New<br /><em>Arrivals</em></h2><p>Fresh designs for a<br />modern you.</p><span className="button button-light">Explore Now <ArrowRight size={15} /></span></div></a>
      </section>

      <section className="instagram-section section">
        <div className="section-heading"><span /><h2><Instagram size={22} /> Follow Us on Instagram</h2><span /></div>
        <p className="insta-handle">@studio_nirav</p>
        <div className="insta-grid">
          {["photo-1617038220319-276d3cfab638","photo-1535632066927-ab7c9ab60908","photo-1611652022419-a9419f74343d","photo-1599643478518-a784e5dc4c8f","photo-1605100804763-247f67b3557e","photo-1611591437281-460bfbe1220a"].map((id, i) => <a href="https://www.instagram.com/studio_nirav/" target="_blank" rel="noreferrer" key={id}><img src={photo(id, 400)} alt={`NIRAV jewellery Instagram inspiration ${i + 1}`} /></a>)}
        </div>
      </section>

      <section className="newsletter">
        <div className="newsletter-copy"><Mail /><div><h2>Stay in the Loop</h2><p>Get updates on new collections, offers and exclusive deals.</p></div></div>
        <form onSubmit={(e) => { e.preventDefault(); if (email.includes("@")) setSubscribed(true); }}><input type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required /><button type="submit">{subscribed ? "Thank you!" : "Subscribe"} <ArrowRight size={16} /></button></form>
      </section>

      <footer id="contact">
        <div className="footer-brand"><a className="brand" href="#" aria-label="NIRAV home"><BrandLogo footer /></a><p>Fashion jewellery that blends modern style with everyday comfort.</p><a href="https://www.instagram.com/studio_nirav/" target="_blank" rel="noreferrer"><Instagram size={17} /> @studio_nirav</a></div>
        <div className="footer-col"><h3>Shop</h3><a href="#products">All Products</a><a href="#shop">Rings</a><a href="#shop">Necklaces</a><a href="#shop">Earrings</a><a href="#shop">Bracelets</a><a href="#shop">Watches</a></div>
        <div className="footer-col"><h3>Collections</h3><a href="#collections">New Arrivals</a><a href="#products">Best Sellers</a><a href="#products">Everyday Wear</a><a href="#products">Party Wear</a><a href="#products">Gift Collection</a></div>
        <div className="footer-col"><h3>Help</h3><a href="#contact">FAQs</a><a href="#contact">Shipping &amp; Delivery</a><a href="#contact">Returns &amp; Refunds</a><a href="#contact">Track Your Order</a></div>
        <div className="footer-col"><h3>About</h3><a href="#about">Our Story</a><a href="#contact">Contact Us</a></div>
        <div className="footer-contact"><h3>Need Help?</h3><p>We're here for you!</p><a href="https://wa.me/917975802514"><MessageCircle size={19} /> 7975802514</a></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} NIRAV. All rights reserved.</span><span>Privacy Policy &nbsp; | &nbsp; Terms &amp; Conditions</span></div>
      </footer>
    </main>
  );
}