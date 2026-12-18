/** Fondo ambiental: rejilla sutil + auroras teal/cyan hechas solo con CSS. */
export function Backdrop() {
  return (
    <div className="site-backdrop print:hidden" aria-hidden="true">
      <div className="aurora aurora-1" />
      <div className="aurora aurora-2" />
      <div className="aurora aurora-3" />
    </div>
  );
}
