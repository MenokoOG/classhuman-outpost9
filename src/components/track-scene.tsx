import { sceneMarkup } from "@/design/scene-markup";

/** The decorative illustration at the foot of a hero. Hidden from assistive technology. */
export function TrackScene({ trackId, variant = 0 }: { trackId: string; variant?: number }) {
  return (
    <svg
      className="hero-scene"
      viewBox="0 0 1200 300"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: sceneMarkup(trackId, variant) }}
    />
  );
}
