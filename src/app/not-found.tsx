import { ComingSoonState } from "@/components/ComingSoonState";

export default function NotFound() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <ComingSoonState
        tone="dark"
        eyebrow="Legacy MUN Society"
        title="This page is not available yet"
        message="The page you are looking for has not been published yet or may have been moved. Please check back later or explore our active conferences."
      />
    </main>
  );
}
