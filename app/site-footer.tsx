import Link from "next/link";
import {Instagram,MessageCircle,Mail} from "lucide-react";
import BrandLogo from "./brand-logo";

export default function SiteFooter(){
 return <footer className="nirav-site-footer">
  <div className="footer-brand">
   <Link href="/" className="nirav-footer-brand"><BrandLogo footer/></Link>
   <p>Fashion jewellery that blends modern style with everyday comfort.</p>
   <a href="https://www.instagram.com/studio_nirav/" target="_blank" rel="noreferrer"><Instagram size={17}/> @studio_nirav</a>
  </div>
  <div className="footer-col"><h3>Shop</h3><Link href="/products">All Jewellery</Link><Link href="/products">Necklaces</Link><Link href="/products">Earrings</Link><Link href="/products">Rings</Link><Link href="/products">Bracelets</Link></div>
  <div className="footer-col"><h3>Collections</h3><Link href="/products">New Arrivals</Link><Link href="/products">Best Sellers</Link><Link href="/products">Everyday Wear</Link><Link href="/products">Gift Collection</Link></div>
  <div className="footer-col"><h3>Customer Care</h3><Link href="/account">My Account & Orders</Link><a href="mailto:studio.nirav@gmail.com?subject=Shipping%20and%20delivery">Shipping &amp; Delivery</a><a href="mailto:studio.nirav@gmail.com?subject=Returns%20and%20refunds">Returns &amp; Refunds</a><a href="mailto:studio.nirav@gmail.com?subject=NIRAV%20FAQ">FAQs</a><Link href="/checkout">Secure Checkout</Link></div>
  <div className="footer-contact"><h3>Need Help?</h3><p>We're here for you. Reach our team for order and product support.</p><a href="https://wa.me/917975802514" target="_blank" rel="noreferrer"><MessageCircle size={18}/> 7975802514</a><a href="mailto:studio.nirav@gmail.com"><Mail size={17}/> Email NIRAV</a></div>
  <div className="footer-bottom"><span>© {new Date().getFullYear()} NIRAV. All rights reserved.</span><span>Privacy Policy &nbsp; | &nbsp; Terms &amp; Conditions</span><Link className="admin-mini-link" href="/admin">Admin</Link></div>
 </footer>;
}
