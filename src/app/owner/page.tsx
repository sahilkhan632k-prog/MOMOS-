import type { Metadata } from "next";
import { cartConfig } from "@/config/cartConfig";
import { OwnerPanelClient } from "@/components/OwnerPanelClient";

export const metadata: Metadata = {
  title: `Owner Panel | ${cartConfig.brandName}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function OwnerPage() {
  return <OwnerPanelClient />;
}
