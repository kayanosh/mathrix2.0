/** A drawing's label, for inside an SVG <text>: "R_A" and "T_A, at 30°" print the letter after "_" as a small subscript. */
export default function SvgLabel({ text }: { text: string }) {
  return (
    <>
      {text.split(/(_[A-Za-z0-9])/).map((part, i) =>
        i % 2 ? (
          <tspan key={i} dy="0.25em" fontSize="0.75em">
            {part.slice(1)}
          </tspan>
        ) : i && part ? (
          <tspan key={i} dy="-0.19em">
            {part}
          </tspan>
        ) : (
          part
        ),
      )}
    </>
  );
}
