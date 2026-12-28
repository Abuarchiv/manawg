/**
 * Browser translators replace text nodes with `<font>` wrappers. React keeps its references to the
 * replaced nodes, so its next update throws `NotFoundError` and the error screen takes over the
 * page. These two guards only change what would otherwise throw: the node to remove or to insert
 * before is not a child.
 */
export function guardTranslatedDom(): void {
	if (typeof Node === 'undefined') return;
	const { insertBefore, removeChild } = Node.prototype;
	Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
		return child.parentNode === this ? (removeChild.call(this, child) as T) : child;
	};
	Node.prototype.insertBefore = function <T extends Node>(
		this: Node,
		node: T,
		reference: Node | null,
	): T {
		// Appending keeps the new content on screen.
		const before = reference && reference.parentNode !== this ? null : reference;
		return insertBefore.call(this, node, before) as T;
	};
}
