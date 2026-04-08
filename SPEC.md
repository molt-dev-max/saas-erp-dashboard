# SaaS ERP Dashboard - SPEC.md

## 1. Concept & Vision

A modern SaaS ERP dashboard for small-to-medium businesses to manage orders, inventory, invoices, and financial reporting. The app showcases data-heavy UI expertise with tables, charts, and complex reporting flows. Clean, professional, performance-focused.

**Tech Stack**: React + Vite, Node.js/Express, PostgreSQL, ECharts, JWT auth

---

## 2. Features

### 2.1 Authentication & User Management
- **Login/Register** with email/password
- **Role-based access**: Admin, Manager, Staff
- **JWT tokens** with refresh mechanism
- **User profile** management

### 2.2 Dashboard (Home)
- **KPI Cards**: Total Revenue, Orders Today, Pending Invoices, Low Stock Items
- **Revenue Chart**: Line chart (last 30 days)
- **Recent Orders Table**: Latest 10 orders with status
- **Quick Actions**: Create Order, Add Product, View Reports

### 2.3 Orders Management
- **Orders Table**: Paginated, sortable, filterable by status/date/customer
- **Order Details**: Line items, totals, status history
- **Create Order**: Select customer, add products, calculate totals
- **Update Status**: Pending → Processing → Shipped → Delivered → Cancelled
- **Export**: CSV/PDF

### 2.4 Products & Inventory
- **Products Table**: Name, SKU, price, stock quantity, category
- **Stock Management**: Update stock, low stock alerts (< 10 units)
- **Categories**: Assign products to categories
- **Search & Filter**: By name, SKU, category

### 2.5 Invoices
- **Invoices Table**: Invoice #, customer, amount, status, due date
- **Invoice Details**: Line items, tax, discount, total
- **Create Invoice**: From order or standalone
- **Payment Status**: Unpaid, Partial, Paid, Overdue
- **Export**: PDF

### 2.6 Customers
- **Customers Table**: Name, email, phone, total orders, lifetime value
- **Customer Details**: Order history, invoice history
- **Add/Edit Customer**

### 2.7 Reports & Analytics
- **Revenue Report**: Bar chart by month, filter by date range
- **Sales Report**: Top products, top customers
- **Inventory Report**: Stock levels, low stock items
- **Profit & Loss Summary**
- **Export**: CSV/Excel

### 2.8 Settings (Admin only)
- **Company Profile**: Name, address, logo
- **User Management**: Add/edit/deactivate users
- **System Preferences**: Currency, tax rate, timezone

---

## 3. Data Model

### Users
```
id, email, password_hash, name, role, created_at, updated_at
```

### Customers
```
id, name, email, phone, address, created_at, updated_at
```

### Categories
```
id, name, description, created_at
```

### Products
```
id, name, sku, description, price, cost, stock_quantity, category_id, created_at, updated_at
```

### Orders
```
id, order_number, customer_id, status, total_amount, notes, created_at, updated_at
```

### Order_Items
```
id, order_id, product_id, quantity, unit_price, subtotal
```

### Invoices
```
id, invoice_number, customer_id, order_id, status, subtotal, tax, discount, total, due_date, created_at, updated_at
```

---

## 4. API Design

### Auth
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login → returns JWT
- `GET /api/auth/me` - Get current user

### Dashboard
- `GET /api/dashboard/stats` - KPI data
- `GET /api/dashboard/revenue-chart?days=30`
- `GET /api/dashboard/recent-orders`

### Orders
- `GET /api/orders?page=1&limit=20&status=&date_from=&date_to=` - List with pagination
- `GET /api/orders/:id` - Details
- `POST /api/orders` - Create
- `PUT /api/orders/:id` - Update
- `PUT /api/orders/:id/status` - Update status
- `DELETE /api/orders/:id` - Soft delete

### Products
- `GET /api/products?page=1&limit=20&search=&category_id=` - List
- `GET /api/products/:id` - Details
- `POST /api/products` - Create
- `PUT /api/products/:id` - Update
- `DELETE /api/products/:id`

### Categories
- `GET /api/categories`
- `POST /api/categories`
- `PUT /api/categories/:id`
- `DELETE /api/categories/:id`

### Invoices
- `GET /api/invoices?page=1&limit=20&status=&customer_id=` - List
- `GET /api/invoices/:id`
- `POST /api/invoices`
- `PUT /api/invoices/:id`
- `PUT /api/invoices/:id/status`

### Customers
- `GET /api/customers?page=1&limit=20&search=`
- `GET /api/customers/:id`
- `POST /api/customers`
- `PUT /api/customers/:id`
- `DELETE /api/customers/:id`

### Reports
- `GET /api/reports/revenue?date_from=&date_to=`
- `GET /api/reports/sales?date_from=&date_to=`
- `GET /api/reports/inventory`
- `GET /api/reports/profit-loss?date_from=&date_to=`

---

## 5. UI/UX

### Layout
- **Sidebar**: Navigation (Dashboard, Orders, Products, Invoices, Customers, Reports, Settings)
- **Header**: Search, notifications, user profile dropdown
- **Content Area**: Cards, tables, charts

### Color Scheme
- Primary: #3B82F6 (Blue)
- Secondary: #10B981 (Green)
- Danger: #EF4444 (Red)
- Background: #F3F4F6 (Light gray)
- Card: #FFFFFF (White)
- Text: #1F2937 (Dark gray)

### Tables
- Sticky header
- Row hover highlight
- Pagination controls
- Sort by column click
- Action buttons per row (View, Edit, Delete)

### Charts (ECharts)
- Responsive, clean design
- Tooltips on hover
- Legend when multiple series

### Forms
- Input validation (inline errors)
- Submit/Reset buttons
- Modal for create/edit

---

## 6. Performance Optimizations

- **Virtual scrolling** for large tables (react-window)
- **Pagination** on all list endpoints
- **Debounced search** inputs
- **Lazy loading** for reports/charts
- **Indexed database columns** for fast queries
- **React Query** for server state caching

---

## 7. Project Structure

```
/data-reporting-app
├── /backend
│   ├── /src
│   │   ├── /controllers
│   │   ├── /middleware
│   │   ├── /models
│   │   ├── /routes
│   │   ├── /services
│   │   └── index.js
│   ├── package.json
│   └── .env.example
├── /frontend
│   ├── /src
│   │   ├── /components
│   │   ├── /pages
│   │   ├── /hooks
│   │   ├── /services
│   │   ├── /utils
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── SPEC.md
└── README.md
```

---

## 8. Success Criteria

- All CRUD operations work end-to-end
- Tables handle 1000+ rows smoothly
- Charts render correctly with real data
- JWT auth protects all API endpoints
- Responsive design (desktop-first)
- Clean, professional UI
- Export functions work (CSV/PDF)