import { ComingSoonState } from "@/components/ComingSoonState";

export default function NotFound() {
  return (
    <main className="flex-1">
      <ComingSoonState
        eyebrow="Legacy MUN Society"
        title="This page is not available yet"
        message="The page you are looking for has not been published yet or may have been moved. Please check back later or explore our active conferences."
      />
    </main>
  );
}
