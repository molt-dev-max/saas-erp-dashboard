import { Router } from 'express';
import authRoutes from './auth.js';
import dashboardRoutes from './dashboard.js';
import ordersRoutes from './orders.js';
import productsRoutes from './products.js';
import categoriesRoutes from './categories.js';
import invoicesRoutes from './invoices.js';
import customersRoutes from './customers.js';
import reportsRoutes from './reports.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/orders', ordersRoutes);
router.use('/products', productsRoutes);
router.use('/categories', categoriesRoutes);
router.use('/invoices', invoicesRoutes);
router.use('/customers', customersRoutes);
router.use('/reports', reportsRoutes);

export default router;
