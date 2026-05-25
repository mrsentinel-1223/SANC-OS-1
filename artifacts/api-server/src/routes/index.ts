import { Router, type IRouter } from "express";
import healthRouter from "./health";
import salesRouter from "./sales";
import customersRouter from "./customers";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import transactionsRouter from "./transactions";
import analyticsRouter from "./analytics";
import invoicesRouter from "./invoices";

const router: IRouter = Router();

router.use(healthRouter);
router.use(salesRouter);
router.use(customersRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(transactionsRouter);
router.use(analyticsRouter);
router.use(invoicesRouter);

export default router;
