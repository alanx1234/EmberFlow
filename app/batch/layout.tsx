import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Batch estimates",
  description: "Upload a CSV of M dwarfs and get an age posterior for every star.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
