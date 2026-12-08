// Extract browser selection offsets from *source text* only.
// Ruby annotations live in <rt> and are never counted as publication characters.
function sourceNodes(paragraph) {
  const nodes = [];
  const doc = paragraph.ownerDocument;
  const walk = doc.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement?.closest('rt')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    }
  });
  for (let node=walk.nextNode(); node; node=walk.nextNode()) nodes.push(node);
  return nodes;
}
function boundary(nodes, offset) {
  if (!Number.isSafeInteger(offset) || offset<0) return null;
  let cursor=0;
  for (const node of nodes) {
    const end=cursor+node.textContent.length;
    if (offset<=end) return {node,offset:offset-cursor};
    cursor=end;
  }
  return null;
}
export function readSourceSelection(range, paragraph) {
  if (!range || range.collapsed || !paragraph ||
      !paragraph.contains(range.startContainer) || !paragraph.contains(range.endContainer)) return null;
  if (range.startContainer.nodeType!==Node.TEXT_NODE || range.endContainer.nodeType!==Node.TEXT_NODE) return null;
  if (range.startContainer.parentElement?.closest('rt') || range.endContainer.parentElement?.closest('rt')) return null;
  const nodes=sourceNodes(paragraph);
  const startIndex=nodes.indexOf(range.startContainer), endIndex=nodes.indexOf(range.endContainer);
  if (startIndex<0 || endIndex<0 || startIndex>endIndex) return null;
  const before=index=>nodes.slice(0,index).reduce((n,node)=>n+node.textContent.length,0);
  const start=before(startIndex)+range.startOffset;
  const end=before(endIndex)+range.endOffset;
  const source=nodes.map(n=>n.textContent).join('');
  if (start<0 || end>source.length || end<=start || end-start>80) return null;
  const quote=source.slice(start,end);
  if (!quote.trim()) return null;
  return {charOffset:start,selectionQuote:quote};
}
export function focusSourceSelection(paragraph, charOffset, selectionQuote) {
  if (!paragraph || !selectionQuote || selectionQuote.length>80) return false;
  const nodes=sourceNodes(paragraph);
  const source=nodes.map(n=>n.textContent).join('');
  if (source.slice(charOffset,charOffset+selectionQuote.length)!==selectionQuote) return false;
  const start=boundary(nodes,charOffset),end=boundary(nodes,charOffset+selectionQuote.length);
  if (!start || !end) return false;
  const range=paragraph.ownerDocument.createRange();
  range.setStart(start.node,start.offset);
  range.setEnd(end.node,end.offset);
  const selection=paragraph.ownerDocument.getSelection();
  if (!selection) return false;
  selection.removeAllRanges();selection.addRange(range);
  const rect=range.getBoundingClientRect();
  if (rect.height) paragraph.ownerDocument.defaultView.scrollBy({top:rect.top-160,behavior:'instant'});
  return true;
}
