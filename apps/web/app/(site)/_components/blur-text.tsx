/** Words come into focus one after another, after React Bits' Blur Text. */
export function BlurText({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <span key={index}>
      <span className="blur-word" style={{ animationDelay: index * 90 + "ms" }}>
        {word}
      </span>{" "}
    </span>
  ))
}
