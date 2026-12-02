import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// إعدادات مشروع Firebase الخاص بك
const firebaseConfig = {
  apiKey: "AIzaSyDe1sSO2i5UagRD2Zlgvyv9gwMpR9U82nU",
  authDomain: "burger-house-f06d9.firebaseapp.com",
  projectId: "burger-house-f06d9",
  storageBucket: "burger-house-f06d9.firebasestorage.app",
  messagingSenderId: "561837659062",
  appId: "1:561837659062:web:3bbcadb4c0b814ab45e717"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const DELIVERY_FEE = 30;
let cart = [];

function addToCart(name, price) {
  const item = cart.find(product => product.name === name);
  if (item) item.quantity++;
  else cart.push({ name, price, quantity: 1 });
  renderCart();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
}

function renderCart() {
  const cartItems = document.getElementById("cart-items");
  const subtotalElement = document.getElementById("subtotal");
  const finalTotalElement = document.getElementById("final-total");
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartItems.innerHTML = "";
  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="muted">السلة فارغة حاليًا.</p>';
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "cart-row";
      const details = document.createElement("span");
      details.textContent = `${item.name} × ${item.quantity} — ${item.price * item.quantity} جنيه`;
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = "حذف";
      removeButton.addEventListener("click", () => removeFromCart(index));
      row.append(details, removeButton);
      cartItems.appendChild(row);
    });
  }

  subtotalElement.textContent = subtotal;
  finalTotalElement.textContent = subtotal === 0 ? 0 : subtotal + DELIVERY_FEE;
}

document.getElementById("order-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = document.getElementById("order-message");
  const name = document.getElementById("customer-name").value.trim();
  const phone = document.getElementById("customer-phone").value.trim();
  const address = document.getElementById("customer-address").value.trim();

  if (!name || !phone || !address) {
    message.textContent = "من فضلك اكتب الاسم ورقم الهاتف والعنوان.";
    return;
  }
  if (cart.length === 0) {
    message.textContent = "أضف منتجًا واحدًا على الأقل إلى السلة.";
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + DELIVERY_FEE;
  const orderButton = event.submitter;
  if (orderButton) orderButton.disabled = true;
  message.textContent = "جارٍ إرسال الطلب...";

  try {
    await addDoc(collection(db, "orders"), {
      customerName: name,
      customerPhone: phone,
      customerAddress: address,
      items: cart.map(item => ({ ...item })),
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total,
      status: "new",
      createdAt: new Date()
    });

    alert(`تم إرسال طلبك بنجاح!\nسعر المنتجات: ${subtotal} جنيه\nالتوصيل: ${DELIVERY_FEE} جنيه\nالإجمالي: ${total} جنيه`);
    cart = [];
    renderCart();
    document.getElementById("order-form").reset();
    message.textContent = "تم إرسال الطلب بنجاح.";
  } catch (error) {
    console.error("Firestore order error:", error);
    message.textContent = "لم يتم إرسال الطلب. راجع اتصال Firebase وقواعد Firestore.";
    alert("حصل خطأ أثناء إرسال الطلب: " + error.message);
  } finally {
    if (orderButton) orderButton.disabled = false;
  }
});

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
renderCart();
