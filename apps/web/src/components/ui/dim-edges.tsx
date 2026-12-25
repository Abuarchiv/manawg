/** Goes with every overlay: colours Safari's two bars like the dimmed page, see globals.css. */
export function DimEdges() {
	return (
		<>
			<span aria-hidden className="dim-edge top-0" />
			<span aria-hidden className="dim-edge bottom-0" />
		</>
	);
}
