// Translation dictionaries for ID and EN

export type Locale = "id" | "en";

export const translations = {
  // Admin sidebar & nav
  "nav.dashboard": { id: "Dashboard", en: "Dashboard" },
  "nav.products": { id: "Produk", en: "Products" },
  "nav.orders": { id: "Pesanan", en: "Orders" },
  "nav.storefront": { id: "Storefront", en: "Storefront" },
  "nav.analytics": { id: "Analitik", en: "Analytics" },
  "nav.billing": { id: "Tagihan", en: "Billing" },
  "nav.settings": { id: "Pengaturan", en: "Settings" },
  "nav.help": { id: "Bantuan", en: "Help Center" },
  "nav.logout": { id: "Keluar", en: "Logout" },
  "nav.addProduct": { id: "Tambah Produk Baru", en: "Add New Product" },

  // Dashboard
  "dashboard.overview": { id: "Ikhtisar", en: "Overview" },
  "dashboard.subtitle": { id: "Berikut yang terjadi di toko Anda hari ini.", en: "Here's what's happening with your store today." },
  "dashboard.totalSales": { id: "Total Penjualan", en: "Total Sales" },
  "dashboard.totalOrders": { id: "Total Pesanan", en: "Total Orders" },
  "dashboard.paidOrders": { id: "Pesanan Terbayar", en: "Paid Orders" },
  "dashboard.pendingOrders": { id: "Pesanan Pending", en: "Pending Orders" },
  "dashboard.recentOrders": { id: "Pesanan Terbaru", en: "Recent Orders" },
  "dashboard.topProducts": { id: "Produk Terlaris", en: "Top Products" },
  "dashboard.viewAll": { id: "Lihat Semua", en: "View All" },
  "dashboard.viewInventory": { id: "Lihat Inventori", en: "View Inventory" },
  "dashboard.export": { id: "Ekspor", en: "Export" },
  "dashboard.last7days": { id: "7 Hari Terakhir", en: "Last 7 Days" },
  "dashboard.openStore": { id: "Buka Toko", en: "Open Store" },

  // Orders
  "orders.orderId": { id: "ID Pesanan", en: "Order ID" },
  "orders.customer": { id: "Pelanggan", en: "Customer" },
  "orders.date": { id: "Tanggal", en: "Date" },
  "orders.amount": { id: "Jumlah", en: "Amount" },
  "orders.status": { id: "Status", en: "Status" },

  // Products
  "products.title": { id: "Produk", en: "Products" },
  "products.search": { id: "Cari produk...", en: "Search products..." },
  "products.addNew": { id: "Tambah Produk", en: "Add Product" },

  // Storefront
  "storefront.shopNow": { id: "Belanja Sekarang", en: "Shop Now" },
  "storefront.bestSellers": { id: "Terlaris", en: "Best Sellers" },
  "storefront.viewAll": { id: "Lihat Semua", en: "View All" },
  "storefront.addToCart": { id: "Tambah ke Keranjang", en: "Add to Cart" },
  "storefront.cart": { id: "Keranjang", en: "Cart" },
  "storefront.checkout": { id: "Checkout", en: "Checkout" },
  "storefront.payNow": { id: "Bayar Sekarang", en: "Pay Now" },
  "storefront.continueShopping": { id: "Lanjut Belanja", en: "Continue Shopping" },
  "storefront.emptyCart": { id: "Keranjang masih kosong.", en: "Your cart is empty." },
  "storefront.orderSummary": { id: "Ringkasan Pesanan", en: "Order Summary" },
  "storefront.subtotal": { id: "Subtotal", en: "Subtotal" },
  "storefront.shipping": { id: "Ongkir", en: "Shipping" },
  "storefront.total": { id: "Total", en: "Total" },
  "storefront.faq": { id: "Pertanyaan Umum", en: "FAQ" },
  "storefront.account": { id: "Akun Saya", en: "My Account" },
  "storefront.myOrders": { id: "Pesanan Saya", en: "My Orders" },

  // General
  "general.search": { id: "Cari...", en: "Search..." },
  "general.save": { id: "Simpan", en: "Save" },
  "general.cancel": { id: "Batal", en: "Cancel" },
  "general.delete": { id: "Hapus", en: "Delete" },
  "general.edit": { id: "Edit", en: "Edit" },
  "general.back": { id: "Kembali", en: "Back" },
  "general.next": { id: "Lanjut", en: "Next" },
  "general.loading": { id: "Memuat...", en: "Loading..." },
  "general.noData": { id: "Belum ada data.", en: "No data yet." },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, locale: Locale): string {
  return translations[key]?.[locale] ?? key;
}
