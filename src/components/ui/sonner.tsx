import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      toastOptions={{
        style: {
          background: "#FFFFFF",
          color: "#1D1D1F",
          border: "1px solid #E5E5EA",
          borderRadius: "14px",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.08)",
          fontFamily: "var(--font-sans)",
          fontSize: "13px",
        },
      }}
      {...props}
    />
  );
}
