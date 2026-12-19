// Winter decoration for a dark panel: ice crystals creeping in from its corners and a
// cold rim of light round its edge. It sits behind the panel's content, so the panel
// needs `relative isolate`. Drawn by the .frost styles in globals.css, so it costs no
// JavaScript; the four corners are one crystal drawing, mirrored and sized differently.
export default function Frost() {
  return (
    <span aria-hidden="true" className="frost">
      <span />
      <span />
      <span />
      <span />
    </span>
  )
}
