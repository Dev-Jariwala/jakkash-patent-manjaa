import express from 'express';
import * as ordersValidators from '../validators/orders.js';
import * as ordersControllers from '../controllers/orders.js';

const router = express.Router();

router.post("/:collection_id/orders", ordersValidators.validateCreateOrder, ordersControllers.createOrder);
router.get("/:collection_id/orders", ordersControllers.getOrders);
router.get('/:collection_id/orders-all', ordersControllers.getAllOrders);
router.get('/:collection_id/orders/next-order-no', ordersControllers.getNextOrderNo);
router.get('/:collection_id/orders/:order_id', ordersControllers.getOrderById);
router.get('/:collection_id/orders/:order_type/report', ordersControllers.getOrderReport);
router.patch(
  '/:collection_id/orders/:order_type/report/ready-for-pickup',
  ordersValidators.validateOrderReportMarkReadyForPickup,
  ordersControllers.markOrderReportReadyForPickupHandler
);
router.get('/:collection_id/orders/wholesale-orders/csv-report', ordersControllers.getWholesaleOrdersCsvReport);
router.get('/:collection_id/orders/wholesale-orders/pdf-report/:mobile', ordersControllers.getWholeSaleOrdersByMobile);
router.put('/:collection_id/orders/:order_id', ordersValidators.validateUpdateOrderById, ordersControllers.updateOrderById);
router.patch('/:collection_id/orders/:order_id/delivered', ordersValidators.validateUpdateOrderDeliveryStatus, ordersControllers.updateOrderDeliveryStatus);
router.patch('/:collection_id/orders/ready-for-pickup', ordersValidators.validateMarkOrdersReadyForPickup, ordersControllers.markOrdersReadyForPickupHandler);
router.patch('/:collection_id/orders/:order_id/ready-for-pickup', ordersValidators.validateMarkOrderReadyForPickup, ordersControllers.markOrderReadyForPickupHandler);
router.delete('/:collection_id/orders/:order_id/ready-for-pickup', ordersValidators.validateMarkOrderReadyForPickup, ordersControllers.clearOrderReadyForPickupHandler);
router.patch('/:collection_id/orders/:order_id/payment', ordersValidators.validateUpdateOrderPaymentStatus, ordersControllers.updateOrderPaymentStatus);
router.post('/:collection_id/orders/:order_id/whatsapp/resend', ordersValidators.validateResendOrderWhatsAppDelivery, ordersControllers.resendOrderWhatsAppDelivery);
router.post('/:collection_id/orders/:order_id/whatsapp/cancel', ordersValidators.validateForceCancelOrderWhatsAppDelivery, ordersControllers.forceCancelOrderWhatsAppDelivery);
router.post('/:collection_id/orders/:order_id/pickup-whatsapp/resend', ordersValidators.validateResendOrderWhatsAppDelivery, ordersControllers.resendPickupWhatsAppDelivery);
router.post('/:collection_id/orders/:order_id/pickup-whatsapp/cancel', ordersValidators.validateForceCancelOrderWhatsAppDelivery, ordersControllers.forceCancelPickupWhatsAppDelivery);
export default router;
