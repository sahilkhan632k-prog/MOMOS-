import type { Metadata } from "next";
import { cartConfig } from "@/config/cartConfig";
import { AdminOrdersClient } from "@/components/AdminOrdersClient";

export const metadata: Metadata = {
  title: `Live Orders Admin | ${cartConfig.brandName}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminOrdersPage() {
  return <AdminOrdersClient />;
}
