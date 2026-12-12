"use client";

export default function OpenChatButton({
  label = "Preguntar al Asesor Air Fryer IA",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("open-fs-chat"))}
      className={
        className ||
        "inline-flex items-center gap-2 rounded-xl bg-[#2f6b4f] hover:bg-[#23533c] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer"
      }
    >
      <span aria-hidden="true">💬</span>
      <span>{label}</span>
    </button>
  );
}
