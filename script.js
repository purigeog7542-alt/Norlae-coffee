// --- CONFIGURATION SUPABASE ---
const SUPABASE_URL = 'https://zivpmqhqumaowgiumlza.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_M7Szt8SPQ9ga5IliJp39Xw_QHaWAr4-';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let PRODUCTS = [];
let customerType = 'soldier'; // 'soldier' or 'tourist'
let currentCategory = 'all';
let cart = [];
let activeBills = [];
let checkingBillIndex = null;
let selectedPayMethod = 'เงินสด';

// Fallback menu list matching Nor Lae Bunker Coffee menu (40 ml extraction)
const DEFAULT_PRODUCTS = [
    { id: 101, name: 'เอสเพรสโซ่ร้อน', category: 'hot-coffee', icon: '☕', imageUrl: '', cogs: 15.80, priceSoldier: 25, priceTourist: 40, beanGram: 18, cupType: 'แก้วร้อน', lidType: 'ฝาร้อน' },
    { id: 102, name: 'เอสเพรสโซ่เย็น', category: 'iced-coffee', icon: '🧊', imageUrl: '', cogs: 25.88, priceSoldier: 35, priceTourist: 55, beanGram: 20, cupType: 'แก้วเย็น', lidType: 'ฝาเย็น' },
    { id: 103, name: 'อเมริกาโน่ร้อน', category: 'hot-coffee', icon: '☕', imageUrl: '', cogs: 15.80, priceSoldier: 30, priceTourist: 45, beanGram: 18, cupType: 'แก้วร้อน', lidType: 'ฝาร้อน' },
    { id: 104, name: 'อเมริกาโน่เย็น', category: 'iced-coffee', icon: '🧊', imageUrl: '', cogs: 19.48, priceSoldier: 30, priceTourist: 50, beanGram: 20, cupType: 'แก้วเย็น', lidType: 'ฝาเย็น' },
    { id: 105, name: 'ลาเต้ร้อน', category: 'hot-coffee', icon: '☕', imageUrl: '', cogs: 30.80, priceSoldier: 35, priceTourist: 50, beanGram: 18, cupType: 'แก้วร้อน', lidType: 'ฝาร้อน' },
    { id: 106, name: 'ลาเต้เย็น', category: 'iced-coffee', icon: '🧊', imageUrl: '', cogs: 33.88, priceSoldier: 40, priceTourist: 55, beanGram: 20, cupType: 'แก้วเย็น', lidType: 'ฝาเย็น' },
    { id: 107, name: 'อเมริกาโน่ช่อดอกมะพร้าว', category: 'iced-coffee', icon: '🥥', imageUrl: '', cogs: 37.66, priceSoldier: 55, priceTourist: 65, beanGram: 20, cupType: 'แก้วเย็น', lidType: 'ฝาเย็น' },
    { id: 108, name: 'กาแฟดริปร้อน', category: 'hot-coffee', icon: '🫖', imageUrl: '', cogs: 15.80, priceSoldier: 50, priceTourist: 60, beanGram: 18, cupType: 'แก้วร้อน', lidType: 'ฝาร้อน' },
    { id: 109, name: 'กาแฟดริปเย็น', category: 'iced-coffee', icon: '🧊', imageUrl: '', cogs: 19.48, priceSoldier: 55, priceTourist: 65, beanGram: 20, cupType: 'แก้วเย็น', lidType: 'ฝาเย็น' }
];

window.onload = async function() {
    await loadProductsFromSupabase();
    if (document.getElementById('pos-products-grid')) renderProducts();
    if (document.getElementById('sales-history-body')) await loadSalesHistory();
    if (document.getElementById('cost-bean-medium')) await calculateCosts();
};

// --- LOAD PRODUCTS FROM coffee_products TABLE ---
async function loadProductsFromSupabase() {
    try {
        const { data, error } = await supabaseClient.from('coffee_products').select('*').order('id', { ascending: true });
        if (error) throw error;

        if (data && data.length > 0) {
            PRODUCTS = data.map(p => ({
                id: p.id,
                name: p.name || p.title || 'ไม่มีชื่อเมนู',
                category: p.category || 'hot-coffee',
                icon: p.icon || (p.category === 'iced-coffee' ? '🧊' : '☕'),
                imageUrl: p.image_url || p.imageUrl || p.image || '',
                cogs: Number(p.cogs || p.cost || 0),
                priceSoldier: Number(p.price_soldier || p.soldier_price || p.price || 0),
                priceTourist: Number(p.price_tourist || p.tourist_price || p.normal_price || p.price || 0),
                beanGram: Number(p.bean_gram || (p.category === 'iced-coffee' ? 20 : 18)),
                cupType: p.cup_type || (p.category === 'iced-coffee' ? 'แก้วเย็น' : 'แก้วร้อน'),
                lidType: p.lid_type || (p.category === 'iced-coffee' ? 'ฝาเย็น' : 'ฝาร้อน')
            }));
        } else {
            PRODUCTS = [...DEFAULT_PRODUCTS];
        }
    } catch (err) {
        console.error('Error loading coffee_products:', err);
        PRODUCTS = [...DEFAULT_PRODUCTS];
    }
}

// --- POS UI & FUNCTIONS ---
function setCustomerType(type) {
    customerType = type;
    const btnSoldier = document.getElementById('btn-soldier');
    const btnTourist = document.getElementById('btn-tourist');
    if (!btnSoldier || !btnTourist) return;

    if (type === 'soldier') {
        btnSoldier.className = "flex-1 py-2 rounded-lg text-white bg-zinc-800 font-bold text-xs transition flex items-center justify-center gap-1.5";
        btnTourist.className = "flex-1 py-2 rounded-lg text-zinc-400 hover:text-white font-bold text-xs transition flex items-center justify-center gap-1.5";
    } else {
        btnTourist.className = "flex-1 py-2 rounded-lg text-white bg-zinc-800 font-bold text-xs transition flex items-center justify-center gap-1.5";
        btnSoldier.className = "flex-1 py-2 rounded-lg text-zinc-400 hover:text-white font-bold text-xs transition flex items-center justify-center gap-1.5";
    }
    renderProducts();
}

function filterCategory(cat, event) {
    currentCategory = cat;
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.className = "cat-btn flex-1 sm:flex-none px-3 py-2 rounded-xl font-bold bg-darkbg text-zinc-400 border border-bordercol text-xs whitespace-nowrap";
    });
    if (event && event.currentTarget) {
        event.currentTarget.className = "cat-btn flex-1 sm:flex-none px-3 py-2 rounded-xl font-bold bg-zinc-800 text-white text-xs whitespace-nowrap shadow";
    }
    renderProducts();
}

function renderProducts() {
    const container = document.getElementById('pos-products-grid');
    const searchInput = document.getElementById('search-product');
    if (!container) return;

    if (PRODUCTS.length === 0) {
        container.innerHTML = `<div class="col-span-full py-8 text-center text-zinc-500 text-xs">ยังไม่มีเมนูในระบบ กดปุ่ม "จัดการเมนู" ด้านบนเพื่อเพิ่มเมนูใหม่ได้เลย</div>`;
        return;
    }

    const keyword = searchInput ? searchInput.value.toLowerCase() : '';
    const items = PRODUCTS.filter(p => {
        const matchCat = (currentCategory === 'all' || p.category === currentCategory);
        const matchName = p.name.toLowerCase().includes(keyword);
        return matchCat && matchName;
    });

    container.innerHTML = items.map(p => {
        const price = customerType === 'soldier' ? p.priceSoldier : p.priceTourist;
        const profit = price - p.cogs;
        const imageContent = p.imageUrl
            ? `<img src="${p.imageUrl}" class="w-full h-full object-cover rounded-lg">`
            : `<span class="text-3xl">${p.icon}</span>`;

        return `
            <div onclick="addToCart(${p.id})" class="bg-darkbg border border-bordercol rounded-xl p-2.5 sm:p-3 flex flex-col justify-between hover:border-zinc-500 transition cursor-pointer select-none shadow-sm active:scale-95">
                <div class="bg-cardbg border border-bordercol rounded-lg h-16 flex items-center justify-center overflow-hidden mb-2 relative">
                    ${imageContent}
                    <span class="absolute top-1 right-1 text-[9px] font-bold bg-zinc-900/90 text-zinc-300 px-1.5 py-0.5 rounded-full font-mono border border-bordercol">ทุน ฿${p.cogs.toFixed(2)}</span>
                </div>
                <div>
                    <h4 class="font-extrabold text-xs text-zinc-100 truncate">${p.name}</h4>
                    <div class="flex items-center justify-between mt-1.5 pt-1 border-t border-bordercol">
                        <span class="text-zinc-100 font-black text-sm font-mono">฿${price}</span>
                        <span class="text-[9px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 rounded">+฿${profit.toFixed(1)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function addToCart(productId) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    const price = customerType === 'soldier' ? product.priceSoldier : product.priceTourist;
    const typeLabel = customerType === 'soldier' ? 'กำลังพล' : 'ราคาปกติ';

    const existing = cart.find(item => item.id === productId && item.typeLabel === typeLabel);
    if (existing) {
        existing.qty++;
    } else {
        cart.push({
            id: product.id,
            rawName: product.name,
            name: `${product.name} (${typeLabel})`,
            price: price,
            qty: 1,
            typeLabel: typeLabel,
            beanGram: product.beanGram,
            cupType: product.cupType,
            lidType: product.lidType
        });
    }
    updateCartUI();
}

function updateQty(index, change) {
    cart[index].qty += change;
    if (cart[index].qty <= 0) cart.splice(index, 1);
    updateCartUI();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function updateCartUI() {
    const list = document.getElementById('cart-items-list');
    const countTag = document.getElementById('cart-item-count');
    const btnSaveBill = document.getElementById('btn-save-bill');
    const btnCheckoutDirect = document.getElementById('btn-checkout-direct');
    if (!list) return;

    if (cart.length === 0) {
        list.innerHTML = `<div class="h-24 flex flex-col items-center justify-center text-zinc-500 space-y-1"><i class="fa-solid fa-basket-shopping text-xl"></i><p class="text-xs font-medium">ยังไม่มีรายการในตะกร้า</p></div>`;
        if (countTag) countTag.innerText = '0 ชิ้น';
        document.getElementById('cart-subtotal').innerText = '฿0.00';
        if (btnSaveBill) btnSaveBill.disabled = true;
        if (btnCheckoutDirect) btnCheckoutDirect.disabled = true;
        return;
    }

    let subtotal = 0, totalItems = 0;
    list.innerHTML = cart.map((item, idx) => {
        const itemTotal = item.price * item.qty;
        subtotal += itemTotal;
        totalItems += item.qty;
        return `
            <div class="flex items-center justify-between bg-darkbg p-2 rounded-xl border border-bordercol text-xs shadow-sm">
                <div class="flex-1 pr-1">
                    <h5 class="font-bold text-zinc-100 text-xs">${item.name}</h5>
                    <p class="font-mono text-zinc-400 font-bold mt-0.5">฿${itemTotal} (${item.price}x${item.qty})</p>
                </div>
                <div class="flex items-center gap-1">
                    <div class="flex items-center gap-0.5 bg-cardbg border border-bordercol rounded-lg p-0.5">
                        <button onclick="updateQty(${idx}, -1)" class="w-5 h-5 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 font-black">-</button>
                        <span class="w-4 text-center font-black text-xs text-zinc-100">${item.qty}</span>
                        <button onclick="updateQty(${idx}, 1)" class="w-5 h-5 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 font-black">+</button>
                    </div>
                    <button onclick="removeFromCart(${idx})" class="w-6 h-6 flex items-center justify-center bg-red-950/40 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 rounded-lg font-bold" title="ลบ"><i class="fa-solid fa-trash-can text-[10px]"></i></button>
                </div>
            </div>
        `;
    }).join('');

    if (countTag) countTag.innerText = `${totalItems} ชิ้น`;
    document.getElementById('cart-subtotal').innerText = `฿${subtotal.toFixed(2)}`;
    if (btnSaveBill) btnSaveBill.disabled = false;
    if (btnCheckoutDirect) btnCheckoutDirect.disabled = false;
}

// --- ACTIVE BILLS & QUEUE ---
function saveAsBill() {
    if (cart.length === 0) return;
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    activeBills.push({
        id: Date.now().toString().slice(-4),
        items: [...cart],
        subtotal: subtotal,
        time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    });
    cart = [];
    updateCartUI();
    updateActiveBillsUI();
}

function updateActiveBillsUI() {
    const container = document.getElementById('active-bills-list');
    const badge = document.getElementById('bill-count-badge');
    if (!container) return;

    badge.innerText = `${activeBills.length} บิล`;
    if (activeBills.length === 0) {
        container.innerHTML = `<p class="text-xs text-zinc-500 text-center py-3">ยังไม่มีบิลค้างในระบบ</p>`;
        return;
    }

    container.innerHTML = activeBills.map((bill, index) => `
        <div class="bg-darkbg p-2.5 rounded-xl border border-bordercol space-y-2 text-xs">
            <div class="flex justify-between items-center border-b border-bordercol pb-1.5">
                <span class="font-black text-amber-400">บิล #${bill.id} (${bill.time})</span>
                <span class="font-mono font-bold text-zinc-100">฿${bill.subtotal.toFixed(2)}</span>
            </div>
            <div class="text-[11px] text-zinc-300 space-y-0.5">${bill.items.map(i => `<div>• ${i.name} x${i.qty}</div>`).join('')}</div>
            <div class="flex gap-1.5 pt-1">
                <button onclick="openCheckoutForBill(${index})" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded-lg transition text-[11px]"><i class="fa-solid fa-cash-register"></i> ชำระเงินบิลนี้</button>
                <button onclick="cancelBill(${index})" class="px-2.5 bg-zinc-800 hover:bg-red-950 text-zinc-400 hover:text-red-400 rounded-lg transition text-[11px]"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>
    `).join('');
}

function cancelBill(index) {
    if (confirm('ต้องการยกเลิกบิลนี้ใช่หรือไม่?')) {
        activeBills.splice(index, 1);
        updateActiveBillsUI();
    }
}

function setPayMethod(method) {
    selectedPayMethod = method;
    document.querySelectorAll('.pm-btn').forEach(btn => {
        btn.className = "pm-btn py-2 rounded-xl font-bold bg-darkbg text-zinc-400 border border-bordercol hover:text-white transition";
    });
    const cashSec = document.getElementById('cash-section');
    if (method === 'เงินสด') {
        document.getElementById('pm-cash').className = "pm-btn py-2 rounded-xl font-bold bg-emerald-600 text-white border border-emerald-500 transition";
        if (cashSec) cashSec.classList.remove('hidden');
    } else if (method === 'โอนเงิน') {
        document.getElementById('pm-transfer').className = "pm-btn py-2 rounded-xl font-bold bg-blue-600 text-white border border-blue-500 transition";
        if (cashSec) cashSec.classList.add('hidden');
    } else {
        document.getElementById('pm-debt').className = "pm-btn py-2 rounded-xl font-bold bg-amber-600 text-white border border-amber-500 transition";
        if (cashSec) cashSec.classList.add('hidden');
    }
}

function openCheckoutModalDirect() {
    if (cart.length === 0) return;
    checkingBillIndex = null;
    showModalWithTotal(cart.reduce((sum, item) => sum + (item.price * item.qty), 0));
}

function openCheckoutForBill(index) {
    checkingBillIndex = index;
    showModalWithTotal(activeBills[index].subtotal);
}

function showModalWithTotal(total) {
    document.getElementById('checkout-total-price').innerText = `฿${total.toFixed(2)}`;
    document.getElementById('cash-received').value = '';
    document.getElementById('cash-change').innerText = '฿0.00';
    document.getElementById('order-note').value = '';
    setPayMethod('เงินสด');
    document.getElementById('modal-checkout').classList.remove('hidden');
}

function closeCheckoutModal() {
    document.getElementById('modal-checkout').classList.add('hidden');
}

function calculateChange() {
    const total = parseFloat(document.getElementById('checkout-total-price').innerText.replace('฿', '')) || 0;
    const received = parseFloat(document.getElementById('cash-received').value) || 0;
    document.getElementById('cash-change').innerText = `฿${Math.max(0, received - total).toFixed(2)}`;
}

async function confirmPayment() {
    const btnConfirm = document.getElementById('btn-confirm-pay');
    const rawNote = document.getElementById('order-note').value.trim();
    const noteText = rawNote ? `[${selectedPayMethod}] ${rawNote}` : `[${selectedPayMethod}]`;
    const itemsToProcess = checkingBillIndex !== null ? activeBills[checkingBillIndex].items : [...cart];
    if (itemsToProcess.length === 0) return;

    if (btnConfirm) {
        btnConfirm.disabled = true;
        btnConfirm.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> บันทึก...`;
    }

    try {
        const paymentMethodDb =
            selectedPayMethod === 'เงินสด' ? 'cash' :
            selectedPayMethod === 'โอนเงิน' ? 'transfer' : 'debt';
        const transferSettledDb = paymentMethodDb !== 'debt';

        const rowsToInsert = itemsToProcess.map(item => ({
            customer_type: item.typeLabel,
            product_name: item.rawName,
            quantity: item.qty,
            total_price: item.price * item.qty,
            payment_method: paymentMethodDb,
            transfer_settled: transferSettledDb,
            note: noteText
        }));

        const { error } = await supabaseClient.from('coffee_sales').insert(rowsToInsert);
        if (error) throw error;

        if (checkingBillIndex !== null) {
            activeBills.splice(checkingBillIndex, 1);
            updateActiveBillsUI();
            checkingBillIndex = null;
        } else {
            cart = [];
            updateCartUI();
        }

        if (document.getElementById('sales-history-body')) await loadSalesHistory();
        if (document.getElementById('cost-bean-medium')) await calculateCosts();

        closeCheckoutModal();
        window.location.href = 'dashboard.html';
    } catch (err) {
        console.error(err);
        alert('เกิดข้อผิดพลาด: ' + err.message);
    } finally {
        if (btnConfirm) {
            btnConfirm.disabled = false;
            btnConfirm.innerHTML = `<i class="fa-solid fa-check"></i> ยืนยัน & บันทึก`;
        }
    }
}

// --- MENU MANAGER FUNCTIONS ---
function openMenuManagerModal() {
    document.getElementById('modal-menu-manager').classList.remove('hidden');
    renderMenuManagerTable();
    resetMenuForm();
}

function closeMenuManagerModal() {
    document.getElementById('modal-menu-manager').classList.add('hidden');
    renderProducts();
}

function resetMenuForm() {
    document.getElementById('edit-product-id').value = '';
    document.getElementById('p-name').value = '';
    document.getElementById('p-category').value = 'hot-coffee';
    document.getElementById('p-soldier').value = '';
    document.getElementById('p-tourist').value = '';
    document.getElementById('p-cogs').value = '';
    document.getElementById('p-bean-gram').value = '20';
    document.getElementById('p-image').value = '';
    document.getElementById('form-title').innerText = '+ เพิ่มเมนูใหม่';
}

function renderMenuManagerTable() {
    const tbody = document.getElementById('manage-products-tbody');
    if (!tbody) return;
    if (PRODUCTS.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-zinc-500">ยังไม่มีเมนูในระบบ</td></tr>`;
        return;
    }

    tbody.innerHTML = PRODUCTS.map(p => `
        <tr class="border-b border-bordercol hover:bg-zinc-800/50">
            <td class="p-2.5 font-bold text-zinc-100 flex items-center gap-2">
                <span class="w-7 h-7 bg-cardbg border border-bordercol rounded flex items-center justify-center overflow-hidden shrink-0">
                    ${p.imageUrl ? `<img src="${p.imageUrl}" class="w-full h-full object-cover">` : p.icon}
                </span>
                <span class="truncate">${p.name}</span>
            </td>
            <td class="p-2.5 font-mono">฿${p.priceSoldier}</td>
            <td class="p-2.5 font-mono">฿${p.priceTourist}</td>
            <td class="p-2.5 font-mono text-zinc-400">฿${p.cogs.toFixed(2)}</td>
            <td class="p-2.5 text-right space-x-1 whitespace-nowrap">
                <button onclick="editProduct(${p.id})" class="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded font-bold text-[10px] border border-bordercol">แก้ไข</button>
                <button onclick="deleteProduct(${p.id})" class="px-2 py-1 bg-red-950/40 hover:bg-red-600 text-red-400 hover:text-white rounded font-bold text-[10px] border border-red-500/30">ลบ</button>
            </td>
        </tr>
    `).join('');
}

async function saveProduct(event) {
    event.preventDefault();
    const id = document.getElementById('edit-product-id').value;
    const category = document.getElementById('p-category').value;
    const payload = {
        name: document.getElementById('p-name').value.trim(),
        category: category,
        price_soldier: parseFloat(document.getElementById('p-soldier').value) || 0,
        price_tourist: parseFloat(document.getElementById('p-tourist').value) || 0,
        cogs: parseFloat(document.getElementById('p-cogs').value) || 0,
        bean_gram: parseFloat(document.getElementById('p-bean-gram').value) || 20,
        image_url: document.getElementById('p-image').value.trim(),
        icon: category === 'hot-coffee' ? '☕' : '🧊'
    };

    try {
        if (id) {
            const { error } = await supabaseClient.from('coffee_products').update(payload).eq('id', id);
            if (error) throw error;
            alert('แก้ไขเมนูสำเร็จ!');
        } else {
            const { error } = await supabaseClient.from('coffee_products').insert([payload]);
            if (error) throw error;
            alert('เพิ่มเมนูใหม่สำเร็จ!');
        }
        resetMenuForm();
        await loadProductsFromSupabase();
        renderMenuManagerTable();
    } catch (err) {
        console.error(err);
        alert('เกิดข้อผิดพลาด: ' + err.message);
    }
}

function editProduct(id) {
    const p = PRODUCTS.find(item => item.id === id);
    if (!p) return;
    document.getElementById('edit-product-id').value = p.id;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-category').value = p.category;
    document.getElementById('p-soldier').value = p.priceSoldier;
    document.getElementById('p-tourist').value = p.priceTourist;
    document.getElementById('p-cogs').value = p.cogs;
    document.getElementById('p-bean-gram').value = p.beanGram;
    document.getElementById('p-image').value = p.imageUrl;
    document.getElementById('form-title').innerText = `✏️ แก้ไขเมนู: ${p.name}`;
}

async function deleteProduct(id) {
    if (!confirm('ต้องการลบเมนูนี้ออกจากระบบใช่หรือไม่?')) return;
    try {
        const { error } = await supabaseClient.from('coffee_products').delete().eq('id', id);
        if (error) throw error;
        await loadProductsFromSupabase();
        renderMenuManagerTable();
    } catch (err) {
        console.error(err);
        alert('ลบไม่สำเร็จ: ' + err.message);
    }
}

// --- DASHBOARD & COST FUNCTIONS ---
async function loadSalesHistory() {
    const tbody = document.getElementById('sales-history-body');
    const statusEl = document.getElementById('stats-sync-status');
    const filterDate = document.getElementById('filter-date')?.value || '';
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-zinc-500 font-medium">กำลังโหลด...</td></tr>`;
    if (statusEl) statusEl.innerText = 'กำลังโหลด...';

    try {
        const { data, error } = await supabaseClient
            .from('coffee_sales')
            .select('*')
            .order('created_at', { ascending: false })
            .order('id', { ascending: false });
        if (error) throw error;

        const rows = data || [];
        const filteredData = filterDate
            ? rows.filter(row => {
                const d = new Date(row.created_at);
                if (Number.isNaN(d.getTime())) return String(row.created_at).startsWith(filterDate);
                const localDate = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
                return localDate === filterDate;
            })
            : rows;

        let totalRev = 0, soldierCups = 0, touristCups = 0, settledAmt = 0, debtAmt = 0;

        if (filteredData.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-zinc-500 font-medium">ยังไม่มีประวัติการขาย</td></tr>`;
        } else {
            tbody.innerHTML = filteredData.map(row => {
                const qty = Number(row.quantity) || 0;
                const price = Number(row.total_price) || 0;
                const isDebt = row.payment_method === 'debt' || row.transfer_settled === false;

                totalRev += price;
                if (isDebt) debtAmt += price; else settledAmt += price;
                if (row.customer_type === 'กำลังพล') soldierCups += qty;
                else touristCups += qty;

                const formattedDate = new Date(row.created_at).toLocaleString('th-TH-u-ca-gregory', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                    timeZone: 'Asia/Bangkok'
                });
                const pmBadge = row.payment_method === 'transfer'
                    ? (row.transfer_settled ? 'โอนแล้ว' : 'โอนรอตรวจ')
                    : (row.payment_method === 'debt' ? 'ค้างจ่าย' : 'เงินสด');

                return `
                    <tr class="hover:bg-zinc-800/50 transition border-b border-bordercol">
                        <td class="px-3 py-2.5 font-medium text-zinc-400 whitespace-nowrap">${formattedDate}</td>
                        <td class="px-3 py-2.5"><span class="px-2 py-0.5 bg-zinc-800 text-zinc-200 font-bold rounded text-[10px] border border-bordercol">${row.customer_type}</span></td>
                        <td class="px-3 py-2.5 font-bold text-zinc-100">${row.product_name}</td>
                        <td class="px-3 py-2.5 text-zinc-400"><span class="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 border border-bordercol mr-1">${pmBadge}</span>${row.note || '-'}</td>
                        <td class="px-3 py-2.5 text-right font-mono font-bold text-zinc-200">${qty}</td>
                        <td class="px-3 py-2.5 text-right font-mono font-black text-emerald-400">฿${price.toLocaleString()}</td>
                    </tr>
                `;
            }).join('');
        }

        const elRev = document.getElementById('stats-total-revenue');
        const elSoldier = document.getElementById('stats-soldier-cups');
        const elTourist = document.getElementById('stats-tourist-cups');
        const elOrders = document.getElementById('stats-total-orders');
        const elSettled = document.getElementById('stats-settled-amount');
        const elDebt = document.getElementById('stats-debt-amount');

        if (elRev) elRev.innerText = `฿${totalRev.toLocaleString()}`;
        if (elSoldier) elSoldier.innerText = `${soldierCups.toLocaleString()} แก้ว`;
        if (elTourist) elTourist.innerText = `${touristCups.toLocaleString()} แก้ว`;
        if (elOrders) elOrders.innerText = `${filteredData.length} รายการ`;
        if (elSettled) elSettled.innerText = `฿${settledAmt.toLocaleString()}`;
        if (elDebt) elDebt.innerText = `฿${debtAmt.toLocaleString()}`;
        if (statusEl) statusEl.innerText = `อัปเดตแล้ว (${filteredData.length} แถว)`;
    } catch (err) {
        console.error(err);
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-red-400 font-bold">โหลดข้อมูลไม่สำเร็จ</td></tr>`;
        if (statusEl) statusEl.innerText = 'โหลดไม่สำเร็จ';
    }
}

async function calculateCosts() {
    const beanMedPerGram = (parseFloat(document.getElementById('cost-bean-medium')?.value) || 750) / 1000;
    const hotCup = parseFloat(document.getElementById('cost-hot-cup')?.value) || 1.5;
    const hotLid = parseFloat(document.getElementById('cost-hot-lid')?.value) || 0.8;
    const icedCup = parseFloat(document.getElementById('cost-iced-cup')?.value) || 2.0;
    const icedLid = parseFloat(document.getElementById('cost-iced-lid')?.value) || 0.8;
    const straw = parseFloat(document.getElementById('cost-straw')?.value) || 0.25;
    const iceBag = parseFloat(document.getElementById('cost-ice-bag')?.value) || 50;
    const totalCapex = parseFloat(document.getElementById('total-capex')?.value) || 13846;

    const hotCogs = (beanMedPerGram * 18) + hotCup + hotLid;
    const icedCogs = (beanMedPerGram * 20) + icedCup + icedLid + straw + (iceBag / 35);

    const elHot = document.getElementById('result-hot-cogs');
    const elIced = document.getElementById('result-iced-cogs');
    const elAvgProfit = document.getElementById('result-avg-profit');
    const elBreakEven = document.getElementById('result-break-even-cups');
    if (elHot) elHot.innerText = `฿${hotCogs.toFixed(2)}`;
    if (elIced) elIced.innerText = `฿${icedCogs.toFixed(2)}`;

    const avgProfit = 22.83;
    if (elAvgProfit) elAvgProfit.innerText = `฿${avgProfit.toFixed(2)}`;

    const breakEvenTotal = avgProfit > 0 ? Math.ceil(totalCapex / avgProfit) : 0;

    let soldCups = 0;
    let soldRevenue = 0;
    try {
        const { data, error } = await supabaseClient.from('coffee_sales').select('quantity, total_price');
        if (!error && Array.isArray(data)) {
            soldCups = data.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
            soldRevenue = data.reduce((sum, r) => sum + (Number(r.total_price) || 0), 0);
        }
    } catch (err) {
        console.warn('Could not load coffee_sales for break-even calculation:', err);
    }

    const remainingCups = Math.max(0, breakEvenTotal - soldCups);
    if (elBreakEven) {
        elBreakEven.innerText = `${remainingCups.toLocaleString()} แก้ว`;
        elBreakEven.title = `เป้าหมายรวม ${breakEvenTotal.toLocaleString()} แก้ว • ขายแล้ว ${soldCups.toLocaleString()} แก้ว (฿${soldRevenue.toLocaleString()})`;
    }
}
