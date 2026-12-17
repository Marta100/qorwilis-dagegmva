import { Brush, Camera, Flame, Flower2, Gem, PartyPopper, Sparkles, Wine, type LucideProps } from "lucide-react";

const ICONS: Record<string, React.ComponentType<LucideProps>> = {
  venues: Wine, kids: PartyPopper, flowers: Flower2, handmade: Flame, bridal: Gem, beauty: Brush, photo: Camera,
};

/** Line icon for a vendor category; categories an admin adds later fall back to a sparkle. */
export function CategoryIcon({ slug, ...props }: { slug?: string } & LucideProps) {
  const Icon = (slug && ICONS[slug]) || Sparkles;
  return <Icon aria-hidden {...props} />;
}
