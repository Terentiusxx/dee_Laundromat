// UI demo fixtures. Replace with your authenticated bookings API.
export type OrderStatus = "In Progress" | "Ready for Pickup" | "Completed" | "Delivered" | "Cancelled";
export type LaundryOrder = {
  id: string;
  status: OrderStatus;
  method: "Pickup & Delivery" | "In-Store Drop-off";
  service: string;
  image: string;
  itemCount: number;
  pickupDate: string;
  pickupTime: string;
  deliveryDate?: string;
  deliveryTime?: string;
  total: number;
  placedDate: string;
  pickupAddress: string;
  deliveryAddress?: string;
  paymentMethod: string;
  paymentStatus: "Paid" | "Awaiting payment" | "Refunded";
  turnaround: "Standard" | "Express";
  items: { name: string; detail: string; amount: number }[];
};

export const orders: LaundryOrder[] = [];

export {money} from '../lib/business';
export function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {month:"short",day:"numeric",year:"numeric"});
}
export function statusGroup(status: OrderStatus): "Active" | "Completed" | "Cancelled" {
  if (status === "Cancelled") return "Cancelled";
  if (status === "Completed" || status === "Delivered") return "Completed";
  return "Active";
}
