import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, updateDoc, doc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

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
const auth = getAuth(app);

const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const ordersList = document.getElementById("orders-list");
const ordersCount = document.getElementById("orders-count");

const statusNames = {
  new: "طلب جديد",
  preparing: "جاري التجهيز",
  ready: "جاهز للاستلام",
  delivered: "تم التسليم"
};

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.textContent = "جارٍ تسجيل الدخول...";
  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("email").value.trim(),
      document.getElementById("password").value
    );
    loginMessage.textContent = "";
  } catch (error) {
    console.error(error);
    loginMessage.textContent = "تعذر تسجيل الدخول. راجع البريد وكلمة المرور.";
  }
});

document.getElementById("logout-button").addEventListener("click", async () => {
  await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  if (user) {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    await loadOrders();
  } else {
    dashboardSection.hidden = true;
    loginSection.hidden = false;
  }
});

async function loadOrders() {
  ordersList.innerHTML = '<p class="muted">جاري تحميل الطلبات...</p>';
  try {
    const ordersQuery = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(ordersQuery);
    ordersCount.textContent = snapshot.size;
    ordersList.innerHTML = "";

    if (snapshot.empty) {
      ordersList.innerHTML = '<div class="panel"><p>لا توجد طلبات حتى الآن.</p></div>';
      return;
    }

    snapshot.forEach((orderDoc) => {
      const order = orderDoc.data();
      const card = document.createElement("article");
      card.className = "order-card";

      const created = order.createdAt?.toDate
        ? order.createdAt.toDate().toLocaleString("ar-EG")
        : "غير متاح";

      const products = Array.isArray(order.items)
        ? order.items.map(item => `${item.name} × ${item.quantity}`).join("، ")
        : "غير متاح";

      card.innerHTML = `
        <h3>طلب من: ${escapeHTML(order.customerName || "غير معروف")}</h3>
        <p><strong>الهاتف:</strong> ${escapeHTML(order.customerPhone || "غير متاح")}</p>
        <p><strong>العنوان:</strong> ${escapeHTML(order.customerAddress || "غير متاح")}</p>
        <p><strong>المنتجات:</strong> ${escapeHTML(products)}</p>
        <p><strong>سعر المنتجات:</strong> ${Number(order.subtotal ?? order.total ?? 0)} جنيه</p>
        <p><strong>التوصيل:</strong> ${Number(order.deliveryFee ?? 0)} جنيه</p>
        <p><strong>الإجمالي:</strong> ${Number(order.total ?? 0)} جنيه</p>
        <p><strong>التاريخ:</strong> ${created}</p>
        <p><strong>الحالة:</strong> ${statusNames[order.status] || "غير محددة"}</p>
        <div class="order-actions">
          <label for="status-${orderDoc.id}">تغيير الحالة:</label>
          <select id="status-${orderDoc.id}">
            <option value="new" ${order.status === "new" ? "selected" : ""}>طلب جديد</option>
            <option value="preparing" ${order.status === "preparing" ? "selected" : ""}>جاري التجهيز</option>
            <option value="ready" ${order.status === "ready" ? "selected" : ""}>جاهز للاستلام</option>
            <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>تم التسليم</option>
          </select>
          <button type="button" data-order-id="${orderDoc.id}">حفظ الحالة</button>
        </div>
      `;

      card.querySelector("button").addEventListener("click", async (event) => {
        const id = event.currentTarget.dataset.orderId;
        const newStatus = card.querySelector("select").value;
        try {
          await updateDoc(doc(db, "orders", id), { status: newStatus });
          await loadOrders();
        } catch (error) {
          console.error(error);
          alert("تعذر تحديث حالة الطلب. راجع قواعد Firestore.");
        }
      });

      ordersList.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    ordersList.innerHTML = '<div class="panel"><p>تعذر تحميل الطلبات. تأكد من صلاحيات Firestore.</p></div>';
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
