 
import React, { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ShoppingCart, Mic, Search, LogIn, LogOut, User, Plus, Minus, Trash2, CreditCard, Truck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type Category = "Electronics" | "Fashion" | "Home" | "Beauty" | "Books" | "Grocery" | "Sports" | "Car";

interface Product {
  id: number;
  title: string;
  price: number;
  category: Category;
  image: string;
  description: string;
  rating: number;
  stock: number;
}

interface CartItem { productId: number; qty: number; }
type PaymentMethod = "Online" | "Cash on Delivery";
type OrderStatus = "Paid" | "COD - Pending";

interface Order {
  id: string;
  items: CartItem[];
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
}

interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

interface AppState {
  products: Product[];
  cart: CartItem[];
  user: UserAccount | null;
  orders: Order[];
  view: "home" | "cart" | "checkout" | "profile" | "auth";
  search: string;
  category: Category | "All";
}

type Action =
  | { type: "LOAD"; payload: Partial<AppState> }
  | { type: "SET_VIEW"; view: AppState["view"] }
  | { type: "SET_SEARCH"; search: string }
  | { type: "SET_CATEGORY"; category: AppState["category"] }
  | { type: "ADD_TO_CART"; productId: number; qty?: number }
  | { type: "REMOVE_FROM_CART"; productId: number }
  | { type: "UPDATE_QTY"; productId: number; qty: number }
  | { type: "CLEAR_CART" }
  | { type: "LOGIN"; user: UserAccount }
  | { type: "LOGOUT" }
  | { type: "REGISTER"; user: UserAccount }
  | { type: "PLACE_ORDER"; order: Order };

const sampleProducts: Product[] = [
  { id: 1, title: "Wireless Headphones Pro", price: 3990, category: "Electronics", image: "https://images.unsplash.com/photo-1518444213238-8c2ff3f1f3d4?q=80&w=800&auto=format&fit=crop", description: "Noise-cancelling, 40h battery, USB-C fast charge.", rating: 4.6, stock: 24 },
  { id: 2, title: "Men's Denim Jacket", price: 2490, category: "Fashion", image: "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=800&auto=format&fit=crop", description: "Classic fit denim jacket for all seasons.", rating: 4.3, stock: 18 },
  { id: 3, title: "Nonstick Cookware Set (10 pcs)", price: 5590, category: "Home", image: "https://images.unsplash.com/photo-1514512364185-4c2b3a1b53e5?q=80&w=800&auto=format&fit=crop", description: "Durable, PFOA-free, induction compatible.", rating: 4.4, stock: 12 },
  { id: 4, title: "Hydrating Face Serum", price: 890, category: "Beauty", image: "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?q=80&w=800&auto=format&fit=crop", description: "Hyaluronic acid + vitamin B5. 30ml.", rating: 4.5, stock: 40 },
  { id: 5, title: "Bestseller Novel: Midnight River", price: 590, category: "Books", image: "https://images.unsplash.com/photo-1528208079123-6c820fedfeaa?q=80&w=800&auto=format&fit=crop", description: "Mystery thriller paperback, 320 pages.", rating: 4.2, stock: 50 },
  { id: 6, title: "Organic Basmati Rice 5kg", price: 1190, category: "Grocery", image: "https://images.unsplash.com/photo-1604335399105-6d9b3e9aaa99?q=80&w=800&auto=format&fit=crop", description: "Premium long-grain, aged 12 months.", rating: 4.7, stock: 30 },
  { id: 7, title: "Fitness Dumbbell 5kg (Pair)", price: 1590, category: "Sports", image: "https://images.unsplash.com/photo-1596357395104-5e29d9a8bf0c?q=80&w=800&auto=format&fit=crop", description: "Neoprene coated, ergonomic grip.", rating: 4.5, stock: 25 },
  { id: 8, title: "4K Smart TV 43\\\"", price: 35990, category: "Electronics", image: "https://images.unsplash.com/photo-1584697964238-2c0b9bd9f6db?q=80&w=800&auto=format&fit=crop", description: "Dolby Vision, HDR10+, Voice remote.", rating: 4.4, stock: 8 },
  { id: 9, title: "Lamborghini", price: 400000000  , category: "Car", image: "https://images.unsplash.com/photo-1584697964238-2c0b9bd9f6db?q=80&w=800&auto=format&fit=crop", description: " Voice remote.", rating: 4.9, stock: 1099 },
];

const currencyFormatter = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 });

function totalCart(items: CartItem[], products: Product[]) {
  return items.reduce((sum, it) => {
    const p = products.find((pr) => pr.id === it.productId);
    return sum + (p ? p.price * it.qty : 0);
  }, 0);
}

function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

const initialState: AppState = {
  products: sampleProducts,
  cart: [],
  user: null,
  orders: [],
  view: "home",
  search: "",
  category: "All",
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "LOAD": return { ...state, ...action.payload, products: state.products };
    case "SET_VIEW": return { ...state, view: action.view };
    case "SET_SEARCH": return { ...state, search: action.search };
    case "SET_CATEGORY": return { ...state, category: action.category };
    case "ADD_TO_CART": {
      const exists = state.cart.find((c) => c.productId === action.productId);
      const newCart = exists
        ? state.cart.map((c) => (c.productId === action.productId ? { ...c, qty: Math.min(c.qty + (action.qty ?? 1), 99) } : c))
        : [...state.cart, { productId: action.productId, qty: action.qty ?? 1 }];
      return { ...state, cart: newCart };
    }
    case "REMOVE_FROM_CART": return { ...state, cart: state.cart.filter((c) => c.productId !== action.productId) };
    case "UPDATE_QTY":
      return { ...state, cart: state.cart.map((c) => (c.productId === action.productId ? { ...c, qty: Math.max(1, Math.min(action.qty, 99)) } : c)).filter((c) => c.qty > 0) };
    case "CLEAR_CART": return { ...state, cart: [] };
    case "LOGIN": return { ...state, user: action.user, view: "home" };
    case "REGISTER": return { ...state, user: action.user, view: "home" };
    case "LOGOUT": return { ...state, user: null, view: "home" };
    case "PLACE_ORDER": return { ...state, orders: [action.order, ...state.orders], cart: [], view: "profile" };
    default: return state;
  }
}

const LS_KEY = "RDubra_STATE_v1";

function usePersistentReducer(r: typeof reducer, init: AppState) {
  const [state, dispatch] = useReducer(r, init);
  React.useEffect(() => {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try { dispatch({ type: "LOAD", payload: JSON.parse(raw) as Partial<AppState> }); } catch {}
    }
  }, []);
  React.useEffect(() => {
    const toSave: Partial<AppState> = { cart: state.cart, user: state.user, orders: state.orders, search: state.search, category: state.category, view: state.view };
    localStorage.setItem(LS_KEY, JSON.stringify(toSave));
  }, [state.cart, state.user, state.orders, state.search, state.category, state.view]);
  return [state, dispatch] as const;
}

function useVoiceSearch(onResult: (text: string) => void) {
  const [active, setActive] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  useEffect(() => {
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec: SpeechRecognition = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: SpeechRecognitionEvent) => {
  const transcript = Array.from(e.results as SpeechRecognitionResultList)
    .map((r: SpeechRecognitionResult) => r[0].transcript)
    .join(" ");
  onResult(transcript);
  setActive(false);
};

    recognitionRef.current = rec;
    return () => rec.abort();

  }, [onResult]);
  const start = () => { const rec = recognitionRef.current; if (rec) { setActive(true); try { rec.start(); } catch {} } else { alert("Voice search not supported in this browser."); } };
  const stop = () => { recognitionRef.current?.stop(); setActive(false); };
  return { active, start, stop };
}

function Badge({ children, selected, onClick }: { children: React.ReactNode; selected?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`px-3 py-1 rounded-full border text-sm transition shadow-sm ${selected ? "bg-black text-white" : "bg-white hover:bg-gray-100"}`}>
      {children}
    </button>
  );
}

function QtyControl({ qty, setQty, min = 1, max = 99 }: { qty: number; setQty: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex items-center gap-2">
      <button className="p-1 rounded-lg border" onClick={() => setQty(Math.max(min, qty - 1))}><Minus size={16} /></button>
      <span className="min-w-[2ch] text-center">{qty}</span>
      <button className="p-1 rounded-lg border" onClick={() => setQty(Math.min(max, qty + 1))}><Plus size={16} /></button>
    </div>
  );
}

export default function RDubraApp() {
  const [state, dispatch] = usePersistentReducer(reducer, initialState);
  const { active, start } = useVoiceSearch((text) => dispatch({ type: "SET_SEARCH", search: text }));

  const categories: (Category | "All")[] = useMemo(() => ["All", ...Array.from(new Set(sampleProducts.map((p) => p.category)))], []);

  const filtered = useMemo(() => {
    const q = state.search.toLowerCase().trim();
    return state.products.filter((p) => {
      const categoryOk = state.category === "All" || p.category === state.category;
      if (!q) return categoryOk;
      const inText = `${p.title} ${p.description} ${p.category}`.toLowerCase().includes(q);
      return categoryOk && inText;
    });
  }, [state.products, state.search, state.category]);

  const cartTotal = useMemo(() => totalCart(state.cart, state.products), [state.cart, state.products]);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });

  function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (authMode == "login") {
      const usersRaw = localStorage.getItem("RDubra_USERS");
      const users: UserAccount[] = usersRaw ? JSON.parse(usersRaw) : [];
      const found = users.find((u) => u.email === authForm.email && u.password === authForm.password);
      if (found) dispatch({ type: "LOGIN", user: found });
      else alert("User not found or wrong password.");
    } else {
      const newUser: UserAccount = { id: uid("user"), name: authForm.name || "RDubra User", email: authForm.email, password: authForm.password };
      const usersRaw = localStorage.getItem("RDubra_USERS");
      const users: UserAccount[] = usersRaw ? JSON.parse(usersRaw) : [];
      users.push(newUser);
      localStorage.setItem("RDubra_USERS", JSON.stringify(users));
      dispatch({ type: "REGISTER", user: newUser });
    }
  }

  function placeOrder(method: PaymentMethod) {
    if (state.cart.length === 0) return alert("Your cart is empty.");
    const order: Order = { id: uid("order"), items: state.cart, total: cartTotal, paymentMethod: method, status: method === "Online" ? "Paid" : "COD - Pending", createdAt: new Date().toISOString() };
    dispatch({ type: "PLACE_ORDER", order });
    alert(`Order placed! #${order.id}`);
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-black text-white grid place-items-center font-bold">R</div>
            <span className="font-extrabold text-xl">RDubra</span>
          </motion.div>
          <div className="flex-1" />
          <div className="hidden md:flex items-center gap-2 w-full max-w-xl">
            <div className="flex-1 flex items-center gap-2 border rounded-2xl px-3 py-2 shadow-sm bg-white">
              <Search size={18} />
              <input value={state.search} onChange={(e) => dispatch({ type: "SET_SEARCH", search: e.target.value })} placeholder="Search products..." className="flex-1 outline-none" />
              <button title="Voice search" onClick={start} className={`p-2 rounded-xl border ${active ? "bg-gray-100" : ""}`}>
                <Mic size={18} />
              </button>
            </div>
          </div>
          <nav className="flex items-center gap-2 ml-3">
            <button onClick={() => dispatch({ type: "SET_VIEW", view: "cart" })} className="relative px-3 py-2 rounded-xl border bg-white hover:bg-gray-100">
              <ShoppingCart size={18} />
              {state.cart.length > 0 && (
                <span className="absolute -top-1 -right-1 text-xs bg-black text-white rounded-full w-5 h-5 grid place-items-center">
                  {state.cart.reduce((a, b) => a + b.qty, 0)}
                </span>
              )}
            </button>
            {state.user ? (
              <>
                <button onClick={() => dispatch({ type: "SET_VIEW", view: "profile" })} className="px-3 py-2 rounded-xl border bg-white hover:bg-gray-100"><User size={18} /></button>
                <button onClick={() => dispatch({ type: "LOGOUT" })} className="px-3 py-2 rounded-xl border bg-white hover:bg-gray-100"><LogOut size={18} /></button>
              </>
            ) : (
              <button onClick={() => dispatch({ type: "SET_VIEW", view: "auth" })} className="px-3 py-2 rounded-xl border bg-white hover:bg-gray-100"><LogIn size={18} /></button>
            )}
          </nav>
        </div>
        <div className="md:hidden px-4 pb-3">
          <div className="flex items-center gap-2 border rounded-2xl px-3 py-2 shadow-sm bg-white">
            <Search size={18} />
            <input value={state.search} onChange={(e) => dispatch({ type: "SET_SEARCH", search: e.target.value })} placeholder="Search products..." className="flex-1 outline-none" />
            <button title="Voice search" onClick={start} className={`p-2 rounded-xl border ${active ? "bg-gray-100" : ""}`}><Mic size={18} /></button>
          </div>
        </div>
      </header>

      {state.view === "home" && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {(["All", ...Array.from(new Set(sampleProducts.map((p) => p.category))) ] as (Category | "All")[]).map((c) => (
              <Badge key={c} selected={state.category === c} onClick={() => dispatch({ type: "SET_CATEGORY", category: c })}>{c}</Badge>
            ))}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6">
        {state.view === "home" && (<><Hero /><ProductGrid products={filtered} onAdd={(id) => dispatch({ type: "ADD_TO_CART", productId: id })} /></>)}
        {state.view === "cart" && (
          <CartView
            state={state}
            onBack={() => dispatch({ type: "SET_VIEW", view: "home" })}
            onUpdateQty={(id, q) => dispatch({ type: "UPDATE_QTY", productId: id, qty: q })}
            onRemove={(id) => dispatch({ type: "REMOVE_FROM_CART", productId: id })}
            onCheckout={() => dispatch({ type: "SET_VIEW", view: "checkout" })}
            onClear={() => dispatch({ type: "CLEAR_CART" })}
          />
        )}
        {state.view === "checkout" && (<CheckoutView state={state} onBack={() => dispatch({ type: "SET_VIEW", view: "cart" })} onPlace={(m) => placeOrder(m)} />)}
        {state.view === "auth" && (
          <AuthView mode={authMode} setMode={setAuthMode} form={authForm} setForm={setAuthForm} onSubmit={handleAuthSubmit} onCancel={() => dispatch({ type: "SET_VIEW", view: "home" })} />
        )}
        {state.view === "profile" && (<ProfileView state={state} goHome={() => dispatch({ type: "SET_VIEW", view: "home" })} />)}
      </main>

      <footer className="border-t bg-white/50">
        <div className="max-w-7xl mx-auto px-4 py-6 text-sm text-gray-600 flex flex-col md:flex-row items-center justify-between gap-3">
          <div>© {new Date().getFullYear()} RDubra. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2"><CreditCard size={16} /> Online (Mock)</div>
            <div className="flex items-center gap-2"><Truck size={16} /> Cash on Delivery</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Hero() {
  return (
    <div className="rounded-2xl p-6 md:p-10 bg-gradient-to-br from-gray-900 to-gray-700 text-white shadow-lg mb-6">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-2xl md:text-4xl font-extrabold">
        Shop Smarter with RDubra
      </motion.h1>
      <p className="opacity-80 mt-2 max-w-2xl">Multiple categories, fast checkout, voice search — all in one sleek frontend demo.</p>
    </div>
  );
}

function ProductGrid({ products, onAdd }: { products: Product[]; onAdd: (id: number) => void }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {products.map((p) => (
        <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-sm border overflow-hidden flex flex-col">
          <div className="aspect-[4/3] overflow-hidden">
            <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
          </div>
          <div className="p-3 flex-1 flex flex-col">
            <h3 className="font-semibold line-clamp-2 min-h-[3rem]">{p.title}</h3>
            <div className="text-xs text-gray-500">{p.category} • ⭐ {p.rating.toFixed(1)}</div>
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">{p.description}</p>
            <div className="mt-auto flex items-center justify-between pt-3">
              <div className="font-bold">{currencyFormatter.format(p.price)}</div>
              <button onClick={() => onAdd(p.id)} className="px-3 py-2 rounded-xl border bg-black text-white hover:opacity-90">Add to Cart</button>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function CartView({ state, onBack, onUpdateQty, onRemove, onCheckout, onClear }:
  { state: AppState; onBack: () => void; onUpdateQty: (id: number, qty: number) => void; onRemove: (id: number) => void; onCheckout: () => void; onClear: () => void; }) {
  const items = state.cart.map((c) => ({ ...c, product: state.products.find((p) => p.id === c.productId)! }));
  const total = totalCart(state.cart, state.products);
  return (
    <div className="grid md:grid-cols-[2fr_1fr] gap-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <button onClick={onBack} className="text-sm underline">← Continue shopping</button>
          {state.cart.length > 0 && (<button onClick={onClear} className="text-sm underline">Clear cart</button>)}
        </div>
        <div className="bg-white rounded-2xl border shadow-sm divide-y">
          {items.length === 0 && <div className="p-6 text-center text-gray-500">Your cart is empty.</div>}
          {items.map(({ product, qty, productId }) => (
            <div key={productId} className="p-4 flex items-center gap-4">
              <img src={product.image} alt={product.title} className="w-20 h-20 rounded-xl object-cover" />
              <div className="flex-1">
                <div className="font-semibold">{product.title}</div>
                <div className="text-sm text-gray-500">{currencyFormatter.format(product.price)}</div>
                <div className="mt-2"><QtyControl qty={qty} setQty={(q) => onUpdateQty(productId, q)} /></div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{currencyFormatter.format(product.price * qty)}</div>
                <button onClick={() => onRemove(productId)} className="mt-2 px-2 py-1 rounded-lg border text-sm flex items-center gap-1"><Trash2 size={14} /> Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="md:sticky md:top-20 h-max">
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <h3 className="font-semibold text-lg mb-3">Order Summary</h3>
          <div className="flex justify-between text-sm mb-1"><span>Subtotal</span><span>{currencyFormatter.format(total)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>Shipping</span><span>{currencyFormatter.format(total > 3000 ? 0 : 80)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>VAT (5%)</span><span>{currencyFormatter.format(Math.round(total * 0.05))}</span></div>
          <div className="border-t my-2"></div>
          <div className="flex justify-between font-bold"><span>Total</span><span>{currencyFormatter.format(total + (total > 3000 ? 0 : 80) + Math.round(total * 0.05))}</span></div>
          <button onClick={onCheckout} className="mt-4 w-full px-4 py-3 rounded-xl bg-black text-white">Proceed to Checkout</button>
        </div>
      </div>
    </div>
  );
}

function CheckoutView({ state, onBack, onPlace }: { state: AppState; onBack: () => void; onPlace: (m: PaymentMethod) => void }) {
  const total = totalCart(state.cart, state.products);
  const grand = total + (total > 3000 ? 0 : 80) + Math.round(total * 0.05);
  const [method, setMethod] = useState<PaymentMethod>("Online");
  const [card, setCard] = useState({ number: "", expiry: "", cvv: "" });
  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={onBack} className="text-sm underline">← Back to cart</button>
      <div className="grid md:grid-cols-2 gap-6 mt-3">
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <h3 className="font-semibold text-lg mb-3">Payment</h3>
          <div className="flex gap-2 mb-4">
            {["Online", "Cash on Delivery"].map((m) => (
              <button key={m} onClick={() => setMethod(m as PaymentMethod)} className={`px-3 py-2 rounded-xl border ${method === m ? "bg-black text-white" : "bg-white"}`}>{m}</button>
            ))}
          </div>
          {method === "Online" ? (
            <div className="space-y-3">
              <input value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} placeholder="Card number" className="w-full border rounded-xl px-3 py-2" />
              <div className="grid grid-cols-2 gap-3">
                <input value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} placeholder="MM/YY" className="w-full border rounded-xl px-3 py-2" />
                <input value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="CVV" className="w-full border rounded-xl px-3 py-2" />
              </div>
              <button onClick={() => onPlace("Online")} className="w-full px-4 py-3 rounded-xl bg-black text-white flex items-center justify-center gap-2">
                <CreditCard size={18} /> Pay {currencyFormatter.format(grand)}
              </button>
              <p className="text-xs text-gray-500">* Demo only. No real payment is processed.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-gray-50 text-sm">Pay cash when your order arrives.</div>
              <button onClick={() => onPlace("Cash on Delivery")} className="w-full px-4 py-3 rounded-xl bg-black text-white flex items-center justify-center gap-2">
                <Truck size={18} /> Place COD Order ({currencyFormatter.format(grand)})
              </button>
            </div>
          )}
        </div>
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <h3 className="font-semibold text-lg mb-3">Summary</h3>
          <div className="space-y-2 max-h-64 overflow-auto pr-1">
            {state.cart.map((c) => {
              const p = state.products.find((x) => x.id === c.productId)!;
              return (
                <div key={c.productId} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <img src={p.image} alt={p.title} className="w-10 h-10 rounded-lg object-cover" />
                    <div>
                      <div className="font-medium line-clamp-1">{p.title}</div>
                      <div className="text-gray-500">x{c.qty}</div>
                    </div>
                  </div>
                  <div className="font-semibold">{currencyFormatter.format(p.price * c.qty)}</div>
                </div>
              );
            })}
          </div>
          <div className="border-t my-2"></div>
          <div className="flex justify-between text-sm mb-1"><span>Subtotal</span><span>{currencyFormatter.format(total)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>Shipping</span><span>{currencyFormatter.format(total > 3000 ? 0 : 80)}</span></div>
          <div className="flex justify-between text-sm mb-1"><span>VAT (5%)</span><span>{currencyFormatter.format(Math.round(total * 0.05))}</span></div>
          <div className="border-t my-2"></div>
          <div className="flex justify-between font-bold"><span>Total</span><span>{currencyFormatter.format(grand)}</span></div>
        </div>
      </div>
    </div>
  );
}

function AuthView({ mode, setMode, form, setForm, onSubmit, onCancel }:
  { mode: "login" | "register"; setMode: (m: "login" | "register") => void; form: { name: string; email: string; password: string }; setForm: (f: { name: string; email: string; password: string }) => void; onSubmit: (e: React.FormEvent) => void; onCancel: () => void; }) {
  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl border shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">{mode === "login" ? "Login" : "Register"}</h3>
        <button onClick={onCancel} className="text-sm underline">Cancel</button>
      </div>
      <div className="flex gap-2 mb-4">
        <button onClick={() => setMode("login")} className={`px-3 py-2 rounded-xl border ${mode === "login" ? "bg-black text-white" : "bg-white"}`}>Login</button>
        <button onClick={() => setMode("register")} className={`px-3 py-2 rounded-xl border ${mode === "register" ? "bg-black text-white" : "bg-white"}`}>Register</button>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "register" && (<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="w-full border rounded-xl px-3 py-2" />)}
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="w-full border rounded-xl px-3 py-2" />
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" className="w-full border rounded-xl px-3 py-2" />
        <button className="w-full px-4 py-3 rounded-xl bg-black text-white">{mode === "login" ? "Login" : "Create account"}</button>
        <p className="text-xs text-gray-500">Demo auth only. Do not use real credentials.</p>
      </form>
    </div>
  );
}

function ProfileView({ state, goHome }: { state: AppState; goHome: () => void }) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">My Profile</h3>
        <button onClick={goHome} className="text-sm underline">← Home</button>
      </div>
      {state.user ? (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border shadow-sm p-4">
            <h4 className="font-semibold mb-2">Account</h4>
            <div className="text-sm">Name: {state.user.name}</div>
            <div className="text-sm">Email: {state.user.email}</div>
          </div>
          <div className="bg-white rounded-2xl border shadow-sm p-4">
            <h4 className="font-semibold mb-2">Orders</h4>
            <div className="space-y-3 max-h-64 overflow-auto pr-1">
              {state.orders.length === 0 && <div className="text-sm text-gray-500">No orders yet.</div>}
              <AnimatePresence>
                {state.orders.map((o) => (
                  <motion.div key={o.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="p-3 rounded-xl border">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">Order #{o.id.slice(-6).toUpperCase()}</div>
                      <div className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="text-sm text-gray-600">{o.items.reduce((a, b) => a + b.qty, 0)} items • {o.paymentMethod} • {o.status}</div>
                    <div className="font-semibold mt-1">{currencyFormatter.format(o.total)}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm p-6 text-center">
          <p className="text-gray-600">Please log in to view your profile.</p>
        </div>
      )}
    </div>
  );
}
