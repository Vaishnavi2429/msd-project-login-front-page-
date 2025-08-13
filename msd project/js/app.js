/* app.js — Shared frontend logic: simple localStorage-backed "backend" */
const appAPI = (() => {
  // keys
  const K_USERS = 'se_users_v1';
  const K_PRODUCTS = 'se_products_v1';
  const K_PENDING = 'se_pending_sellers_v1';
  const K_CURRENT = 'se_current_v1';
  const K_CART = 'se_cart_v1';
  // seed default data if not present
  function seed() {
    if (!localStorage.getItem(K_USERS)) {
      const admin = { name:'Admin', email:'admin@shop.com', password:'admin123', role:'admin', isApproved:true };
      const user = { name:'Demo User', email:'user@shop.com', password:'user123', role:'user', isApproved:true };
      localStorage.setItem(K_USERS, JSON.stringify([admin, user]));
    }
    if (!localStorage.getItem(K_PRODUCTS)) {
      const sample = [
        { id: 1, title:'Classic Headphones', price:1299, image:'https://via.placeholder.com/400x300?text=Headphones', sellerEmail:null, sellerName: null },
        { id: 2, title:'Sleek Laptop', price:45999, image:'https://via.placeholder.com/400x300?text=Laptop', sellerEmail:null, sellerName: null }
      ];
      localStorage.setItem(K_PRODUCTS, JSON.stringify(sample));
    }
    if (!localStorage.getItem(K_PENDING)) localStorage.setItem(K_PENDING, JSON.stringify([]));
    if (!localStorage.getItem(K_CART)) localStorage.setItem(K_CART, JSON.stringify([]));
  }

  // helper get/set
  function getUsers(){ return JSON.parse(localStorage.getItem(K_USERS) || '[]'); }
  function saveUsers(u){ localStorage.setItem(K_USERS, JSON.stringify(u)); }
  function getProducts(){ return JSON.parse(localStorage.getItem(K_PRODUCTS) || '[]'); }
  function saveProducts(p){ localStorage.setItem(K_PRODUCTS, JSON.stringify(p)); }
  function getPending(){ return JSON.parse(localStorage.getItem(K_PENDING) || '[]'); }
  function savePending(s){ localStorage.setItem(K_PENDING, JSON.stringify(s)); }
  function getCurrent(){ return JSON.parse(localStorage.getItem(K_CURRENT) || 'null'); }
  function setCurrent(u){ localStorage.setItem(K_CURRENT, JSON.stringify(u)); }
  function clearCurrent(){ localStorage.removeItem(K_CURRENT); }
  function getCart(){ return JSON.parse(localStorage.getItem(K_CART) || '[]'); }
  function saveCart(c){ localStorage.setItem(K_CART, JSON.stringify(c)); }

  // auth
  function registerUser({ name, email, password, role='user' }){
    const users = getUsers();
    if (users.find(x=>x.email===email)) return false;
    const user = { name, email, password, role, isApproved: role==='seller'?false:true };
    users.push(user); saveUsers(users);
    if (role !== 'seller') { setCurrent(user); } // optional auto-login for users
    return true;
  }
  function applySeller({ name, email, password, shop }){
    // add pending seller request (unique email)
    const users = getUsers();
    if (users.find(x=>x.email===email)) return false;
    const pending = getPending();
    pending.push({ name, email, password, shop });
    savePending(pending);
    // also store in users but marked as seller & not approved
    users.push({ name, email, password, role:'seller', shop, isApproved:false });
    saveUsers(users);
    return true;
  }
  function login(email, password){
    const users = getUsers();
    const u = users.find(x=>x.email===email && x.password===password);
    if (!u) return false;
    // if seller not approved, still allow login but block seller pages elsewhere
    setCurrent(u);
    return true;
  }
  function logout(){ clearCurrent(); }
  function getCurrentUser(){ return getCurrent(); }

  // product functions
  function addProduct({ title, price, image, sellerEmail=null, sellerName=null }){
    const p = getProducts();
    const id = p.length ? (Math.max(...p.map(x=>x.id)) + 1) : 1;
    const item = { id, title, price, image, sellerEmail, sellerName };
    p.push(item); saveProducts(p);
    return item;
  }
  function addProductBySeller({ title, price, image, sellerEmail }) {
    const users = getUsers();
    const s = users.find(u=>u.email===sellerEmail);
    const sellerName = s ? s.shop || s.name : null;
    return addProduct({ title, price, image, sellerEmail, sellerName });
  }
  function removeProduct(id){
    let p = getProducts();
    p = p.filter(x=>x.id!==id);
    saveProducts(p);
  }
  function getProductsPublic(){ return getProducts(); }
  function getProductsBySeller(email){ return getProducts().filter(p=>p.sellerEmail===email); }
  function getAllProducts(){ return getProducts(); }

  // sellers
  function getPendingSellers(){ return getPending(); }
  function approveSeller(email){
    // mark in users list
    const users = getUsers();
    const u = users.find(x=>x.email===email && x.role==='seller');
    if (u){ u.isApproved = true; saveUsers(users); }
    // remove from pending
    let pending = getPending(); pending = pending.filter(p=>p.email!==email); savePending(pending);
  }
  function rejectSeller(email){
    // remove user and remove pending
    let users = getUsers();
    users = users.filter(u=>u.email!==email);
    saveUsers(users);
    let pending = getPending(); pending = pending.filter(p=>p.email!==email); savePending(pending);
  }

  // cart & orders (very simple)
  function addToCart(productId){
    const p = getProducts().find(x=>x.id===productId);
    if (!p) return false;
    const cart = getCart();
    const found = cart.find(i=>i.id===productId);
    if (found) found.qty += 1; else cart.push({ id: p.id, title: p.title, price: p.price, image: p.image, qty:1 });
    saveCart(cart); return true;
  }
  function removeFromCart(productId){
    let cart = getCart(); cart = cart.filter(i=>i.id!==productId); saveCart(cart);
  }
  function updateCartQty(productId, qty){
    const cart = getCart(); const item = cart.find(i=>i.id===productId);
    if (item) { item.qty = qty; if (item.qty <=0) { removeFromCart(productId);} saveCart(cart); }
  }
  function getCartItems(){ return getCart(); }
  function clearCart(){ saveCart([]); }
  function checkout(){
    const cart = getCart(); if (!cart || cart.length===0) return false;
    // Simulate order placement: for this mock we just clear cart
    clearCart(); return true;
  }

  // helpers used by UI
  function initPublicSeedProducts(){ // just ensure product list preserved
    seed();
  }

  // initialize
  seed();

  return {
    registerUser,
    applySeller,
    login,
    logout,
    getCurrentUser,
    addProduct,
    addProductBySeller,
    removeProduct,
    getPublicProducts: getProductsPublic,
    getProductsBySeller,
    getAllProducts,
    getPendingSellers,
    approveSeller,
    rejectSeller,
    addToCart,
    removeFromCart,
    updateCartQty,
    getCartItems,
    checkout
  };
})();

/* ui helpers */
const appUI = (() => {
  function addToCart(id){ appAPI.addToCart(id); alert('Added to cart'); if (window.renderCart) window.renderCart(); }
  function renderCart(){
    const items = appAPI.getCartItems();
    if (!items || items.length===0) return '<p class="muted">Cart is empty.</p>';
    let html = '<table style="width:100%"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th></th></tr></thead><tbody>';
    items.forEach(it=>{
      html += `<tr>
        <td style="display:flex;gap:8px;align-items:center"><img src="${it.image}" style="width:50px;height:40px;object-fit:cover;border-radius:4px"/> ${it.title}</td>
        <td><input type="number" value="${it.qty}" min="0" style="width:60px" onchange="appAPI.updateCartQty(${it.id},this.value); window.renderCart && window.renderCart();" /></td>
        <td>₹ ${it.price * it.qty}</td>
        <td><button onclick="appAPI.removeFromCart(${it.id}); window.renderCart && window.renderCart();">Remove</button></td>
      </tr>`;
    });
    const total = items.reduce((s,i)=>s + i.price * i.qty, 0);
    html += `</tbody></table><p class="price">Total: ₹ ${total}</p>`;
    return html;
  }
  return { addToCart, renderCart };
})();
